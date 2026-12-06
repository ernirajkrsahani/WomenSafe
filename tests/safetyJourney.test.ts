import { describe, it, expect } from 'vitest';
import { guardianCoordinationService } from '../src/services/guardianCoordination';

describe('Personalized Safety Journey', () => {
  it('creates an active safety journey with ETA, check-in interval, and selected guardians', () => {
    const journey = guardianCoordinationService.createSafetyJourney({
      startLocation: 'Metro Station Gate 2',
      destination: 'Hostel Block B',
      durationMinutes: 30,
      checkInIntervalMinutes: 10,
      selectedGuardianIds: ['c1', 'c2'],
      currentLocation: {
        latitude: 28.6139,
        longitude: 77.209,
        accuracy: 10,
        timestamp: Date.now(),
        mapUrl: 'https://maps.google.com/?q=28.6139,77.209',
        status: 'granted',
        error: null,
      },
    });

    expect(journey.status).toBe('in_progress');
    expect(journey.destination).toBe('Hostel Block B');
    expect(journey.selectedGuardianIds).toEqual(['c1', 'c2']);
    expect(journey.checkInCount).toBe(0);
    expect(journey.nonEmergencyAlertSent).toBe(false);
    expect(new Date(journey.expectedArrivalTime).getTime()).toBeGreaterThan(
      new Date(journey.startedAt).getTime()
    );
    expect(new Date(journey.nextCheckInTime).getTime()).toBeLessThanOrEqual(
      new Date(journey.expectedArrivalTime).getTime()
    );
  });
});
