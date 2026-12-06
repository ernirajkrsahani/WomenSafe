import { describe, it, expect } from 'vitest';
import { guardianCoordinationService } from '../src/services/guardianCoordination';
import { AlertRecord, EmergencyContact } from '../src/types';

const SAMPLE_CONTACTS: EmergencyContact[] = [
  {
    id: 'c1',
    name: 'Mummy',
    phone: '+91 98765 00001',
    relationship: 'Mother',
    isPrimary: true,
    notifyOnSos: true,
    priorityTier: 1,
    defaultDuty: 'call_user',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'c2',
    name: 'Papa',
    phone: '+91 98765 00002',
    relationship: 'Father',
    isPrimary: false,
    notifyOnSos: true,
    priorityTier: 2,
    defaultDuty: 'track_location',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'c3',
    name: 'Sister',
    phone: '+91 98765 00003',
    relationship: 'Sister',
    isPrimary: false,
    notifyOnSos: true,
    priorityTier: 3,
    defaultDuty: 'come_to_location',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const BASE_ALERT: AlertRecord = {
  id: 'alert-test-1',
  timestamp: '2026-11-20T10:00:00.000Z',
  type: 'manual_sos',
  status: 'prepared',
  isTest: false,
  latitude: 28.6139,
  longitude: 77.209,
  accuracy: 15,
  mapUrl: 'https://maps.google.com/?q=28.6139,77.2090',
  messageBody: 'EMERGENCY SOS TEST',
  recipients: SAMPLE_CONTACTS.map((c) => ({
    contactId: c.id,
    name: c.name,
    phone: c.phone,
    isPrimary: c.isPrimary,
  })),
};

describe('guardianCoordinationService', () => {
  it('initializes Tier 1 delivery separately from acknowledgement and assigns duties', () => {
    const initialized = guardianCoordinationService.initializeAlertCoordination(
      BASE_ALERT,
      SAMPLE_CONTACTS,
      45
    );

    expect(initialized.activeEscalationTier).toBe(1);
    expect(initialized.escalationTimeoutSeconds).toBe(45);
    expect(initialized.resolutionStatus).toBe('active');
    expect(initialized.guardianResponses?.[0].deliveryStatus).toBe('delivered');
    expect(initialized.guardianResponses?.[0].acknowledgedAt).toBeUndefined();
    expect(initialized.guardianResponses?.[1].deliveryStatus).toBe('queued');
    expect(initialized.assignedResponsibilities?.[0].responsibility).toBe('call_user');
    expect(initialized.timelineEvents?.length).toBeGreaterThanOrEqual(2);
  });

  it('halts timeout escalation on "coming" or "call_me" but never auto-resolves', () => {
    const initialized = guardianCoordinationService.initializeAlertCoordination(
      BASE_ALERT,
      SAMPLE_CONTACTS,
      60
    );

    const updated = guardianCoordinationService.recordGuardianResponse(
      initialized,
      'c1',
      'coming'
    );

    expect(updated.guardianResponses?.[0].responseAction).toBe('coming');
    expect(updated.guardianResponses?.[0].acknowledgedAt).toBeDefined();
    expect(guardianCoordinationService.shouldStopTimeoutEscalation(updated)).toBe(true);
    expect(updated.resolutionStatus).toBe('monitoring');
  });

  it('immediately escalates to next tier when a guardian triggers "need_more_help"', () => {
    const initialized = guardianCoordinationService.initializeAlertCoordination(
      BASE_ALERT,
      SAMPLE_CONTACTS,
      60
    );

    const escalated = guardianCoordinationService.recordGuardianResponse(
      initialized,
      'c1',
      'need_more_help'
    );

    expect(escalated.activeEscalationTier).toBe(2);
    expect(escalated.guardianResponses?.[1].deliveryStatus).toBe('delivered');
    expect(escalated.escalationHistory?.some((e) => e.reason === 'guardian_need_more_help')).toBe(
      true
    );
  });

  it('updates duty status and only marks resolved on explicit resolveIncident call', () => {
    const initialized = guardianCoordinationService.initializeAlertCoordination(
      BASE_ALERT,
      SAMPLE_CONTACTS,
      60
    );
    const assignmentId = initialized.assignedResponsibilities![0].id;

    const accepted = guardianCoordinationService.updateGuardianDuty(initialized, assignmentId, {
      status: 'accepted',
    });

    expect(accepted.assignedResponsibilities?.[0].status).toBe('accepted');
    expect(guardianCoordinationService.shouldStopTimeoutEscalation(accepted)).toBe(true);
    expect(accepted.resolutionStatus).toBe('monitoring');

    const resolved = guardianCoordinationService.resolveIncident(accepted, 'Confirmed safe');
    expect(resolved.resolutionStatus).toBe('resolved');
    expect(resolved.resolvedAt).toBeDefined();
  });
});
