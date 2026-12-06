import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { matchesSafeWord } from '../src/hooks/useVoiceTrigger';
import { isBatteryCritical } from '../src/hooks/useBatteryGuard';
import { evaluateCalculatorExpression } from '../src/components/StealthDisguiseOverlay';
import { evaluateJourneySafety } from '../src/services/journeyMonitor';
import { storageService } from '../src/services/storage';
import { SosModal } from '../src/components/SosModal';

describe('SafeHer Advanced Women Safety Features', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('matches spoken Hindi/English safe-words accurately', () => {
    expect(matchesSafeWord('Please bachao mujhe', 'bachao')).toBe(true);
    expect(matchesSafeWord('Somebody help me!', 'bachao')).toBe(true);
    expect(matchesSafeWord('Just walking home', 'bachao')).toBe(false);
  });

  it('evaluates stealth calculator arithmetic safely', () => {
    expect(evaluateCalculatorExpression('12+8')).toBe('20');
    expect(evaluateCalculatorExpression('50/2')).toBe('25');
    expect(evaluateCalculatorExpression('9*3')).toBe('27');
  });

  it('detects critical low battery only when discharging', () => {
    expect(isBatteryCritical(0.08, false, 10)).toBe(true);
    expect(isBatteryCritical(0.08, true, 10)).toBe(false);
    expect(isBatteryCritical(0.45, false, 10)).toBe(false);
  });

  it('detects unusual cab stop and route deviation anomalies', () => {
    const startMs = Date.now() - 8 * 60_000;
    const stopResult = evaluateJourneySafety({
      journey: {
        id: 'j-1',
        startLocation: 'Metro',
        startCoords: { latitude: 28.6139, longitude: 77.209 },
        destination: 'Home',
        destinationCoords: { latitude: 28.63, longitude: 77.22 },
        startedAt: new Date(startMs).toISOString(),
        expectedArrivalTime: new Date(Date.now() + 20 * 60_000).toISOString(),
        durationMinutes: 30,
        checkInIntervalMinutes: 15,
        nextCheckInTime: new Date(Date.now() + 10 * 60_000).toISOString(),
        selectedGuardianIds: ['contact-1'],
        status: 'in_progress',
        checkInCount: 0,
        rideType: 'cab',
        vehicleNumber: 'DL01AB1234',
        lastKnownPoint: { latitude: 28.614, longitude: 77.2091 },
        lastMovedAt: startMs,
      },
      currentLatitude: 28.614,
      currentLongitude: 77.2091,
      nowMs: Date.now(),
      maxStopMinutes: 5,
    });
    expect(stopResult.isUnusualStop).toBe(true);

    const deviationResult = evaluateJourneySafety({
      journey: {
        id: 'j-2',
        startLocation: 'Metro',
        startCoords: { latitude: 28.6139, longitude: 77.209 },
        destination: 'Home',
        destinationCoords: { latitude: 28.63, longitude: 77.22 },
        startedAt: new Date().toISOString(),
        expectedArrivalTime: new Date(Date.now() + 20 * 60_000).toISOString(),
        durationMinutes: 30,
        checkInIntervalMinutes: 15,
        nextCheckInTime: new Date(Date.now() + 10 * 60_000).toISOString(),
        selectedGuardianIds: ['contact-1'],
        status: 'in_progress',
        checkInCount: 0,
        rideType: 'auto',
      },
      currentLatitude: 28.67, // far off corridor
      currentLongitude: 77.15,
      maxDeviationMeters: 1500,
    });
    expect(deviationResult.isRouteDeviation).toBe(true);
  });

  it('stores and removes community danger zone pins and medical ID', () => {
    const zone = storageService.addDangerZone({
      label: 'Unlit Flyover',
      category: 'dark_spot',
      latitude: 28.614,
      longitude: 77.21,
      note: 'No streetlights after 8pm',
    });
    expect(storageService.getDangerZones()).toHaveLength(1);
    expect(storageService.getDangerZones()[0].id).toBe(zone.id);

    storageService.deleteDangerZone(zone.id);
    expect(storageService.getDangerZones()).toHaveLength(0);

    const profile = storageService.getUserProfile();
    storageService.saveUserProfile({
      ...profile,
      bloodGroup: 'B+',
      allergies: 'Penicillin',
      medicalNotes: 'Asthma inhaler',
    });
    const reloaded = storageService.getUserProfile();
    expect(reloaded.bloodGroup).toBe('B+');
    expect(reloaded.allergies).toBe('Penicillin');
  });

  it('fakes cancellation and triggers duress SOS when panic PIN is entered', () => {
    vi.useFakeTimers();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const onDuressConfirm = vi.fn();

    render(
      <SosModal
        isOpen={true}
        isTestMode={false}
        countdownSeconds={5}
        vibrationEnabled={false}
        audioBeaconEnabled={false}
        duressPinEnabled={true}
        realCancelPin="1234"
        duressPanicPin="9999"
        onCancel={onCancel}
        onConfirm={onConfirm}
        onDuressConfirm={onDuressConfirm}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Cancel Alert/i }));
    const pinInput = screen.getByPlaceholderText('Enter PIN');
    fireEvent.change(pinInput, { target: { value: '9999' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Cancel/i }));

    expect(screen.getByText('Alert Cancelled')).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(onDuressConfirm).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
