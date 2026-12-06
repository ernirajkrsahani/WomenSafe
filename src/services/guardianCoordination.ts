// SafeHer Intelligent Guardian Coordination, Escalation & Safety Journey Service
import {
  AlertRecord,
  EmergencyContact,
  EscalationStepLog,
  EscalationTier,
  GuardianAssignmentRecord,
  GuardianAssignmentStatus,
  GuardianResponseAction,
  GuardianResponseRecord,
  GuardianResponsibility,
  IncidentTimelineEvent,
  LocationData,
  SafetyJourneyState,
} from '../types';

export const DUTY_LABELS: Record<GuardianResponsibility, string> = {
  call_user: 'Call User Immediately',
  track_location: 'Track Live Location',
  contact_police: 'Contact Emergency Services (112/1091)',
  come_to_location: 'Come to User Location',
  backup_coordinator: 'Backup Escalation Coordinator',
};

const DEFAULT_DUTY_ROTATION: GuardianResponsibility[] = [
  'call_user',
  'track_location',
  'come_to_location',
  'contact_police',
];

function makeEventId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const guardianCoordinationService = {
  /**
   * Assigns an escalation tier (1 = Primary/First contact, 2 = Secondary, 3 = Backup)
   */
  getContactTier(contact: EmergencyContact, index: number): EscalationTier {
    if (contact.priorityTier) return contact.priorityTier;
    if (contact.isPrimary || index === 0) return 1;
    if (index === 1) return 2;
    return 3;
  },

  /**
   * Initializes guardian responses, default responsibilities, initial tier-1 escalation,
   * and incident timeline events if they are not yet populated on an AlertRecord.
   */
  initializeAlertCoordination(
    alert: AlertRecord,
    contacts: EmergencyContact[],
    escalationIntervalSeconds = 60
  ): AlertRecord {
    const sosGuardians = contacts.filter((c) => c.notifyOnSos);
    const ordered = [...sosGuardians].sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return (a.priorityTier || 2) - (b.priorityTier || 2);
    });

    const now = alert.timestamp || new Date().toISOString();

    const existingResponses: GuardianResponseRecord[] = alert.guardianResponses
      ? [...alert.guardianResponses]
      : ordered.map((c, idx) => {
          const tier = this.getContactTier(c, idx);
          return {
            guardianId: c.id,
            guardianName: c.name,
            guardianPhone: c.phone,
            priorityTier: tier,
            deliveryStatus: tier === 1 ? 'delivered' : 'queued',
            deliveredAt: tier === 1 ? now : undefined,
          };
        });

    const existingAssignments: GuardianAssignmentRecord[] = alert.assignedResponsibilities
      ? [...alert.assignedResponsibilities]
      : ordered.map((c, idx) => ({
          id: makeEventId(`duty-${idx}`),
          guardianId: c.id,
          guardianName: c.name,
          responsibility: c.defaultDuty || DEFAULT_DUTY_ROTATION[idx % DEFAULT_DUTY_ROTATION.length],
          status: 'assigned',
          assignedAt: now,
        }));

    const tier1Names = existingResponses
      .filter((r) => r.priorityTier === 1)
      .map((r) => r.guardianName);

    const existingEscalations: EscalationStepLog[] = alert.escalationHistory
      ? [...alert.escalationHistory]
      : [
          {
            id: makeEventId('esc-1'),
            tier: 1,
            triggeredAt: now,
            reason: 'initial_dispatch',
            notifiedGuardians: tier1Names.length > 0 ? tier1Names : alert.recipients.map((r) => r.name),
            status: 'active',
          },
        ];

    const timelineEvents: IncidentTimelineEvent[] = alert.timelineEvents
      ? [...alert.timelineEvents]
      : [
          {
            id: makeEventId('evt-trig'),
            timestamp: now,
            type: 'sos_triggered',
            title: alert.isTest ? 'Test SOS Drill Triggered' : 'Emergency SOS Triggered',
            detail: `Type: ${alert.type.replace('_', ' ')}${
              alert.latitude != null && alert.longitude != null
                ? ` • GPS ${alert.latitude.toFixed(4)}, ${alert.longitude.toFixed(4)}`
                : ' • Location pending'
            }`,
            actor: 'User',
          },
          {
            id: makeEventId('evt-notified'),
            timestamp: now,
            type: 'guardian_notified',
            title: 'Tier 1 Guardians Dispatched',
            detail:
              tier1Names.length > 0
                ? `Delivered alert to ${tier1Names.join(', ')}`
                : 'Alert prepared for dispatch',
            actor: 'SafeHer Dispatch',
          },
        ];

    return {
      ...alert,
      guardianResponses: existingResponses,
      assignedResponsibilities: existingAssignments,
      escalationHistory: existingEscalations,
      timelineEvents,
      resolutionStatus: alert.resolutionStatus || (alert.isTest ? 'resolved' : 'active'),
      escalationTimeoutSeconds: alert.escalationTimeoutSeconds ?? escalationIntervalSeconds,
      activeEscalationTier: alert.activeEscalationTier || 1,
      lastKnownLocation:
        alert.lastKnownLocation ||
        (alert.latitude != null && alert.longitude != null
          ? {
              latitude: alert.latitude,
              longitude: alert.longitude,
              accuracy: alert.accuracy,
              mapUrl: alert.mapUrl,
              updatedAt: now,
            }
          : undefined),
    };
  },

  /**
   * Checks whether timeout-based escalation should stop automatically.
   * Stops only when a guardian responds "coming" / "call_me" OR accepts a responsibility.
   * Note: Resolving an incident never happens automatically on acknowledgement.
   */
  shouldStopTimeoutEscalation(alert: AlertRecord): boolean {
    const responses = alert.guardianResponses || [];
    const assignments = alert.assignedResponsibilities || [];

    const hasStrongResponse = responses.some(
      (r) =>
        Boolean(r.acknowledgedAt) &&
        (r.responseAction === 'coming' || r.responseAction === 'call_me')
    );
    const hasAcceptedDuty = assignments.some(
      (a) => a.status === 'accepted' || a.status === 'completed'
    );

    return hasStrongResponse || hasAcceptedDuty;
  },

  /**
   * Records a guardian quick response ("I Am Coming", "Call Me", "Need More Help").
   * If "need_more_help", triggers immediate escalation to the next un-notified tier.
   */
  recordGuardianResponse(
    alert: AlertRecord,
    guardianId: string,
    action: GuardianResponseAction,
    note?: string
  ): AlertRecord {
    const now = new Date().toISOString();
    const responses: GuardianResponseRecord[] = (alert.guardianResponses || []).map((r) =>
      r.guardianId === guardianId
        ? {
            ...r,
            deliveryStatus: 'delivered' as const,
            deliveredAt: r.deliveredAt || now,
            acknowledgedAt: now,
            responseAction: action,
            note: note ?? r.note,
          }
        : r
    );

    const responder = responses.find((r) => r.guardianId === guardianId);
    const responderName = responder?.guardianName || 'Guardian';

    const actionLabels: Record<GuardianResponseAction, string> = {
      coming: 'I Am Coming',
      call_me: 'Call Me',
      need_more_help: 'Need More Help',
    };

    const events: IncidentTimelineEvent[] = [
      ...(alert.timelineEvents || []),
      {
        id: makeEventId('evt-resp'),
        timestamp: now,
        type: 'guardian_responded',
        title: `${responderName}: "${actionLabels[action]}"`,
        detail: note ? `${actionLabels[action]} — ${note}` : `Acknowledged at ${new Date(now).toLocaleTimeString()}`,
        actor: responderName,
      },
    ];

    let escalations: EscalationStepLog[] = (alert.escalationHistory || []).map((e) => ({ ...e }));

    let updated: AlertRecord = {
      ...alert,
      guardianResponses: responses,
      escalationHistory: escalations,
      timelineEvents: events,
    };

    if (action === 'need_more_help') {
      updated = this.escalateToNextTier(updated, 'guardian_need_more_help');
    } else if (this.shouldStopTimeoutEscalation(updated)) {
      updated = {
        ...updated,
        resolutionStatus: updated.resolutionStatus === 'resolved' ? 'resolved' : 'monitoring',
        escalationHistory: (updated.escalationHistory || []).map((e) =>
          e.status === 'active' ? { ...e, status: 'halted_by_acceptance' } : e
        ),
        timelineEvents: [
          ...(updated.timelineEvents || []),
          {
            id: makeEventId('evt-halt'),
            timestamp: now,
            type: 'escalation_halted',
            title: 'Auto-Escalation Paused',
            detail: `${responderName} acknowledged ("${actionLabels[action]}"). Incident stays open until manually resolved.`,
            actor: 'Escalation Engine',
          },
        ],
      };
    }

    return updated;
  },

  /**
   * Reassigns a duty for a guardian or updates duty status (assigned -> accepted -> completed).
   */
  updateGuardianDuty(
    alert: AlertRecord,
    assignmentId: string,
    updates: { responsibility?: GuardianResponsibility; status?: GuardianAssignmentStatus }
  ): AlertRecord {
    const now = new Date().toISOString();
    const existingList = alert.assignedResponsibilities || [];
    const target = existingList.find((a) => a.id === assignmentId);
    if (!target) return alert;

    const nextResponsibility = updates.responsibility || target.responsibility;
    const nextStatus = updates.status || target.status;

    const updatedAssignments: GuardianAssignmentRecord[] = existingList.map((a) => {
      if (a.id !== assignmentId) return a;
      return {
        ...a,
        responsibility: nextResponsibility,
        status: nextStatus,
        acceptedAt: nextStatus === 'accepted' ? a.acceptedAt || now : a.acceptedAt,
        completedAt: nextStatus === 'completed' ? now : a.completedAt,
      };
    });

    const events: IncidentTimelineEvent[] = [...(alert.timelineEvents || [])];

    if (updates.responsibility && updates.responsibility !== target.responsibility) {
      events.push({
        id: makeEventId('evt-duty-re'),
        timestamp: now,
        type: 'duty_assigned',
        title: `Duty Updated for ${target.guardianName}`,
        detail: `Assigned: ${DUTY_LABELS[nextResponsibility]}`,
        actor: 'Coordinator',
      });
    }

    if (updates.status && updates.status !== target.status) {
      events.push({
        id: makeEventId('evt-duty-st'),
        timestamp: now,
        type: 'duty_status_changed',
        title: `${target.guardianName} ${updates.status} duty`,
        detail: `${DUTY_LABELS[nextResponsibility]} marked as ${updates.status.toUpperCase()}`,
        actor: target.guardianName,
      });
    }

    let updated: AlertRecord = {
      ...alert,
      assignedResponsibilities: updatedAssignments,
      timelineEvents: events,
    };

    if ((nextStatus === 'accepted' || nextStatus === 'completed') && this.shouldStopTimeoutEscalation(updated)) {
      updated = {
        ...updated,
        resolutionStatus: updated.resolutionStatus === 'resolved' ? 'resolved' : 'monitoring',
        escalationHistory: (updated.escalationHistory || []).map((e) =>
          e.status === 'active' ? { ...e, status: 'halted_by_acceptance' } : e
        ),
      };
    }

    return updated;
  },

  /**
   * Escalates alert to the next un-notified guardian tier (Tier 1 -> Tier 2 -> Tier 3)
   * or notifies all backup contacts.
   */
  escalateToNextTier(
    alert: AlertRecord,
    reason: EscalationStepLog['reason']
  ): AlertRecord {
    const now = new Date().toISOString();
    const currentTier = alert.activeEscalationTier || 1;
    const nextTier = (Math.min(3, currentTier + 1) as EscalationTier);

    const responses: GuardianResponseRecord[] = (alert.guardianResponses || []).map((r) => {
      if (r.priorityTier <= nextTier && r.deliveryStatus === 'queued') {
        return {
          ...r,
          deliveryStatus: 'delivered' as const,
          deliveredAt: now,
        };
      }
      return r;
    });

    const newlyNotified = responses
      .filter((r) => r.priorityTier === nextTier || (nextTier === 3 && r.deliveryStatus === 'delivered'))
      .map((r) => r.guardianName);

    const reasonLabel: Record<EscalationStepLog['reason'], string> = {
      initial_dispatch: 'Initial Dispatch',
      timeout_unacknowledged: 'No Guardian Acknowledgement Before Timeout',
      guardian_need_more_help: 'Guardian Requested Backup ("Need More Help")',
      manual_escalation: 'Manual Immediate Escalation by User',
    };

    const escalationEntry: EscalationStepLog = {
      id: makeEventId('esc'),
      tier: nextTier,
      triggeredAt: now,
      reason,
      notifiedGuardians: newlyNotified,
      status: 'active',
    };

    const events: IncidentTimelineEvent[] = [
      ...(alert.timelineEvents || []),
      {
        id: makeEventId('evt-esc'),
        timestamp: now,
        type: 'escalated',
        title: `Escalated to Tier ${nextTier}`,
        detail: `${reasonLabel[reason]}${
          newlyNotified.length > 0 ? ` • Dispatched to: ${newlyNotified.join(', ')}` : ''
        }`,
        actor: reason === 'manual_escalation' ? 'User' : 'Escalation Engine',
      },
    ];

    return {
      ...alert,
      activeEscalationTier: nextTier,
      guardianResponses: responses,
      escalationHistory: [...(alert.escalationHistory || []), escalationEntry],
      timelineEvents: events,
    };
  },

  /**
   * Updates last known GPS coordinates on an active alert timeline.
   */
  recordLocationUpdate(alert: AlertRecord, location: LocationData): AlertRecord {
    if (location.latitude == null || location.longitude == null) return alert;
    const now = new Date().toISOString();
    const prev = alert.lastKnownLocation;
    const unchanged =
      prev &&
      Math.abs(prev.latitude - location.latitude) < 0.0002 &&
      Math.abs(prev.longitude - location.longitude) < 0.0002;
    if (unchanged) return alert;

    return {
      ...alert,
      lastKnownLocation: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        mapUrl: location.mapUrl,
        updatedAt: now,
      },
      timelineEvents: [
        ...(alert.timelineEvents || []),
        {
          id: makeEventId('evt-loc'),
          timestamp: now,
          type: 'location_updated',
          title: 'Live Location Updated',
          detail: `GPS ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)} (±${
            location.accuracy ? Math.round(location.accuracy) : '?'
          }m)`,
          actor: 'GPS Sensor',
        },
      ],
    };
  },

  /**
   * Explicitly resolves an emergency incident (only by user confirmation, never automatic).
   */
  resolveIncident(alert: AlertRecord, resolutionNote = 'User confirmed they are safe.'): AlertRecord {
    const now = new Date().toISOString();
    return {
      ...alert,
      resolutionStatus: 'resolved',
      resolvedAt: now,
      resolutionNote,
      escalationHistory: (alert.escalationHistory || []).map((e) =>
        e.status === 'active' ? { ...e, status: 'acknowledged' } : e
      ),
      timelineEvents: [
        ...(alert.timelineEvents || []),
        {
          id: makeEventId('evt-res'),
          timestamp: now,
          type: 'resolved',
          title: 'Incident Marked Resolved',
          detail: resolutionNote,
          actor: 'User',
        },
      ],
    };
  },

  /**
   * Creates a Personalized Safety Journey object (non-emergency trip tracking).
   */
  createSafetyJourney(params: {
    startLocation: string;
    destination: string;
    durationMinutes: number;
    checkInIntervalMinutes: number;
    selectedGuardianIds: string[];
    currentLocation?: LocationData;
  }): SafetyJourneyState {
    const nowMs = Date.now();
    const etaMs = nowMs + params.durationMinutes * 60 * 1000;
    const nextCheckInMs = Math.min(etaMs, nowMs + params.checkInIntervalMinutes * 60 * 1000);

    return {
      id: makeEventId('journey'),
      startLocation: params.startLocation.trim() || 'Current GPS Location',
      startCoords:
        params.currentLocation?.latitude != null && params.currentLocation?.longitude != null
          ? {
              latitude: params.currentLocation.latitude,
              longitude: params.currentLocation.longitude,
            }
          : null,
      destination: params.destination.trim(),
      startedAt: new Date(nowMs).toISOString(),
      expectedArrivalTime: new Date(etaMs).toISOString(),
      durationMinutes: params.durationMinutes,
      checkInIntervalMinutes: params.checkInIntervalMinutes,
      nextCheckInTime: new Date(nextCheckInMs).toISOString(),
      selectedGuardianIds: params.selectedGuardianIds,
      status: 'in_progress',
      checkInCount: 0,
      missedCheckInGraceSecondsRemaining: 120,
      nonEmergencyAlertSent: false,
    };
  },
};
