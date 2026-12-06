import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Navigation,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import { EmergencyContact, LocationData, SafetyJourneyState, UserPreferences } from '../types';
import { guardianCoordinationService } from '../services/guardianCoordination';
import { evaluateJourneySafety } from '../services/journeyMonitor';
import { storageService } from '../services/storage';
import { nativeBridge } from '../services/nativeBridge';
import { Badge } from './Badge';

interface SafetyJourneyCardProps {
  contacts: EmergencyContact[];
  location: LocationData;
  preferences: UserPreferences;
  onEscalateToSos: () => void;
}

export const SafetyJourneyCard: React.FC<SafetyJourneyCardProps> = ({
  contacts,
  location,
  preferences,
  onEscalateToSos,
}) => {
  const sosEligibleContacts = contacts.filter((c) => c.notifyOnSos);

  const [journey, setJourney] = useState<SafetyJourneyState | null>(() =>
    storageService.getJourney()
  );
  const [startLocation, setStartLocation] = useState<string>(() =>
    location.latitude != null && location.longitude != null
      ? `GPS ${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
      : ''
  );
  const [destination, setDestination] = useState<string>('');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [checkInIntervalMinutes, setCheckInIntervalMinutes] = useState<number>(
    preferences.journeyCheckInIntervalMinutes || 15
  );
  const [selectedGuardianIds, setSelectedGuardianIds] = useState<string[]>(() =>
    sosEligibleContacts.map((c) => c.id)
  );
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [rideType, setRideType] = useState<'cab' | 'auto' | 'bus' | 'walk' | 'other'>('cab');
  const [vehicleNumber, setVehicleNumber] = useState<string>('');
  const [driverName, setDriverName] = useState<string>('');
  const [driverPhone, setDriverPhone] = useState<string>('');
  const [anomalyWarning, setAnomalyWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!startLocation && location.latitude != null && location.longitude != null) {
      setStartLocation(`GPS ${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`);
    }
  }, [location.latitude, location.longitude, startLocation]);

  useEffect(() => {
    storageService.saveJourney(journey);
  }, [journey]);

  useEffect(() => {
    if (!journey || (journey.status !== 'in_progress' && journey.status !== 'missed_checkin')) {
      return;
    }

    const interval = window.setInterval(() => {
      const tick = Date.now();
      setNowMs(tick);

      setJourney((prev) => {
        if (!prev) return prev;
        if (prev.status === 'in_progress') {
          const nextCheckInMs = new Date(prev.nextCheckInTime).getTime();
          if (tick >= nextCheckInMs) {
            void nativeBridge.notify(
              'SafeHer Journey Check-In Due',
              `Please confirm you are safe en route to ${prev.destination || 'your destination'}.`,
              402
            );
            return {
              ...prev,
              status: 'missed_checkin',
              missedCheckInGraceSecondsRemaining: 120,
              nonEmergencyAlertSent: true,
            };
          }
          return prev;
        }

        if (prev.status === 'missed_checkin') {
          const remaining = (prev.missedCheckInGraceSecondsRemaining ?? 120) - 1;
          if (remaining <= 0) {
            return {
              ...prev,
              status: 'escalated',
              missedCheckInGraceSecondsRemaining: 0,
            };
          }
          return {
            ...prev,
            missedCheckInGraceSecondsRemaining: remaining,
          };
        }

        return prev;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [journey?.id, journey?.status]);

  const toggleGuardian = (id: string) => {
    setSelectedGuardianIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  useEffect(() => {
    if (!journey || journey.status !== 'in_progress') return;
    if (location.latitude === null || location.longitude === null) return;

    const evalResult = evaluateJourneySafety({
      journey,
      currentLatitude: location.latitude,
      currentLongitude: location.longitude,
    });

    if (evalResult.movedDistanceMeters >= 35) {
      setJourney((prev) =>
        prev
          ? {
              ...prev,
              lastKnownPoint: {
                latitude: location.latitude!,
                longitude: location.longitude!,
              },
              lastMovedAt: Date.now(),
            }
          : prev
      );
    }

    if (evalResult.reason && (!journey.inactivityAlertSent || !journey.deviationAlertSent)) {
      setAnomalyWarning(evalResult.reason);
      void nativeBridge.notify('SafeHer Journey Alert', evalResult.reason, 405);
      setJourney((prev) =>
        prev
          ? {
              ...prev,
              inactivityAlertSent: prev.inactivityAlertSent || evalResult.isUnusualStop,
              deviationAlertSent: prev.deviationAlertSent || evalResult.isRouteDeviation,
            }
          : prev
      );
    }
  }, [location.latitude, location.longitude, journey?.id, journey?.status]);

  const handleStartJourney = (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) return;

    const base = guardianCoordinationService.createSafetyJourney({
      startLocation: startLocation.trim() || 'Current GPS Location',
      destination: destination.trim(),
      durationMinutes,
      checkInIntervalMinutes,
      selectedGuardianIds,
      currentLocation: location,
    });

    const created: SafetyJourneyState = {
      ...base,
      rideType,
      vehicleNumber: vehicleNumber.trim() || undefined,
      driverName: driverName.trim() || undefined,
      driverPhone: driverPhone.trim() || undefined,
      lastKnownPoint:
        location.latitude != null && location.longitude != null
          ? { latitude: location.latitude, longitude: location.longitude }
          : null,
      lastMovedAt: Date.now(),
    };
    setJourney(created);
    setAnomalyWarning(null);
    setNoticeMessage(null);
  };

  const handleCheckIn = () => {
    if (!journey) return;
    const tick = Date.now();
    const etaMs = new Date(journey.expectedArrivalTime).getTime();
    const nextCheckInMs = Math.min(etaMs, tick + journey.checkInIntervalMinutes * 60 * 1000);

    setJourney({
      ...journey,
      status: 'in_progress',
      checkInCount: journey.checkInCount + 1,
      lastCheckInAt: new Date(tick).toISOString(),
      nextCheckInTime: new Date(nextCheckInMs).toISOString(),
      missedCheckInGraceSecondsRemaining: 120,
    });
    setNoticeMessage('Check-in recorded! Guardians know your journey is progressing safely.');
  };

  const handleSafeArrival = () => {
    if (!journey) return;
    setJourney({
      ...journey,
      status: 'safe_arrival',
      lastCheckInAt: new Date().toISOString(),
    });
    setNoticeMessage('Safe arrival confirmed! Journey completed without incident.');
  };

  const handleResetJourney = () => {
    setJourney(null);
    setNoticeMessage(null);
  };

  const formatRemaining = (targetIso: string) => {
    const diffSec = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const selectedGuardians = contacts.filter((c) => journey?.selectedGuardianIds.includes(c.id));

  return (
    <div className="space-y-6">
      {noticeMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{noticeMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            className="text-emerald-700 font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {!journey || journey.status === 'safe_arrival' || journey.status === 'cancelled' ? (
        <form onSubmit={handleStartJourney} className="cream-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="cream-icon-container">
                <Compass className="w-5 h-5 text-[#cb4b39]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#18181b]">
                  Start Personalized Safety Journey
                </h2>
                <p className="text-xs text-[#71717a]">
                  Share planned route, ETA, and periodic check-ins with chosen guardians. Missed
                  check-ins send non-emergency alerts before any SOS escalation.
                </p>
              </div>
            </div>
            {journey?.status === 'safe_arrival' && <Badge variant="success">SAFE ARRIVAL LOGGED</Badge>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-[#18181b] block mb-1.5">
                Start Location
              </label>
              <input
                type="text"
                value={startLocation}
                onChange={(e) => setStartLocation(e.target.value)}
                placeholder="e.g., Campus Gate, Metro Station..."
                className="cream-input"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#18181b] block mb-1.5">
                Destination *
              </label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g., Home / Hostel / Office..."
                className="cream-input"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#18181b] block mb-1.5">
                Estimated Journey Duration (ETA)
              </label>
              <div className="flex flex-wrap gap-2">
                {[15, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition ${
                      durationMinutes === mins
                        ? 'bg-[#cb4b39] text-white border-[#cb4b39]'
                        : 'bg-[#faf8f5] text-[#18181b] border-[#f3e8e6] hover:border-[#cb4b39]'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#18181b] block mb-1.5">
                Check-In Reminder Interval
              </label>
              <select
                aria-label="Check-In Reminder Interval"
                value={checkInIntervalMinutes}
                onChange={(e) => setCheckInIntervalMinutes(Number(e.target.value))}
                className="cream-input"
              >
                <option value={5}>Every 5 minutes</option>
                <option value={10}>Every 10 minutes</option>
                <option value={15}>Every 15 minutes</option>
                <option value={30}>Every 30 minutes</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-[#18181b] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#cb4b39]" />
                Select Journey Guardians ({selectedGuardianIds.length} selected)
              </label>
            </div>
            {sosEligibleContacts.length === 0 ? (
              <p className="text-xs text-[#71717a] italic">
                No guardians configured. Add contacts under Trusted Guardians first.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {sosEligibleContacts.map((c) => {
                  const selected = selectedGuardianIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleGuardian(c.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                        selected
                          ? 'bg-[#fcedeb] text-[#cb4b39] border-[#cb4b39] font-semibold'
                          : 'bg-[#faf8f5] text-[#52525b] border-[#f3e8e6]'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cab / Auto / Ride Details Logger */}
          <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#f3e8e6] space-y-3">
            <div className="text-xs font-bold text-[#18181b]">
              Cab / Auto / Transit Details (Optional — Shared on Missed Check-In)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                aria-label="Travel Mode"
                value={rideType}
                onChange={(e) =>
                  setRideType(e.target.value as 'cab' | 'auto' | 'bus' | 'walk' | 'other')
                }
                className="cream-input text-xs"
              >
                <option value="cab">Cab / Taxi</option>
                <option value="auto">Auto Rickshaw</option>
                <option value="bus">Bus / Metro</option>
                <option value="walk">Walking</option>
                <option value="other">Other</option>
              </select>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                placeholder="Vehicle No (e.g. DL01AB1234)"
                className="cream-input text-xs font-mono"
              />
              <input
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Driver Name"
                className="cream-input text-xs"
              />
              <input
                type="tel"
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="Driver Phone"
                className="cream-input text-xs"
              />
            </div>
          </div>

          <button type="submit" className="cream-btn-primary py-3 px-6 text-sm w-full sm:w-auto">
            <Navigation className="w-4 h-4" />
            <span>Start Tracked Safety Journey</span>
          </button>
        </form>
      ) : (
        <div className="cream-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-[#18181b]">Active Safety Journey</h2>
                <Badge
                  variant={
                    journey.status === 'escalated'
                      ? 'danger'
                      : journey.status === 'missed_checkin'
                      ? 'warning'
                      : 'success'
                  }
                >
                  {journey.status === 'escalated'
                    ? 'ESCALATION RECOMMENDED'
                    : journey.status === 'missed_checkin'
                    ? 'MISSED CHECK-IN GRACE PERIOD'
                    : 'JOURNEY IN PROGRESS'}
                </Badge>
              </div>
              <p className="text-xs text-[#71717a] mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>
                  {journey.startLocation} → <strong>{journey.destination}</strong>
                </span>
              </p>
              {(journey.vehicleNumber || journey.driverName) && (
                <p className="text-[11px] font-mono text-[#52525b] mt-1">
                  Ride: {(journey.rideType || 'cab').toUpperCase()}
                  {journey.vehicleNumber ? ` • ${journey.vehicleNumber}` : ''}
                  {journey.driverName ? ` • Driver: ${journey.driverName}` : ''}
                  {journey.driverPhone ? ` (${journey.driverPhone})` : ''}
                </p>
              )}
            </div>

            <div className="text-xs font-mono text-[#71717a]">
              Check-ins completed: <strong>{journey.checkInCount}</strong>
            </div>
          </div>

          {anomalyWarning && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center justify-between gap-3">
              <span>
                <strong>Route / Stop Warning:</strong> {anomalyWarning}
              </span>
              <button
                type="button"
                onClick={onEscalateToSos}
                className="px-3 py-1.5 rounded-lg bg-[#cb4b39] text-white font-semibold"
              >
                Trigger SOS
              </button>
            </div>
          )}

          {/* Live Check-In & ETA Timers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#f3e8e6]">
              <div className="text-[11px] font-mono text-[#71717a] uppercase">
                Next Check-In Due
              </div>
              <div className="text-2xl font-mono font-bold text-[#18181b] mt-1">
                {journey.status === 'in_progress'
                  ? formatRemaining(journey.nextCheckInTime)
                  : '00:00'}
              </div>
              <div className="text-[11px] text-[#71717a] mt-1">
                Reminder every {journey.checkInIntervalMinutes} min
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#f3e8e6]">
              <div className="text-[11px] font-mono text-[#71717a] uppercase">
                Expected Safe Arrival
              </div>
              <div className="text-2xl font-mono font-bold text-[#18181b] mt-1">
                {formatRemaining(journey.expectedArrivalTime)}
              </div>
              <div className="text-[11px] text-[#71717a] mt-1 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                ETA{' '}
                {new Date(journey.expectedArrivalTime).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>

          {/* Non-emergency Missed Check-in Alert & Grace Window */}
          {journey.status === 'missed_checkin' && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <BellRing className="w-4 h-4 text-amber-700" />
                <span>Missed Check-In — Non-Emergency Notice Dispatched</span>
              </div>
              <p className="text-xs text-amber-900">
                Your guardians received a non-emergency check-in reminder. Grace timer:{' '}
                <strong className="font-mono">
                  {journey.missedCheckInGraceSecondsRemaining ?? 120}s
                </strong>{' '}
                before escalating to urgent follow-up.
              </p>
            </div>
          )}

          {journey.status === 'escalated' && (
            <div className="p-4 rounded-xl bg-[#fcedeb] border border-[#cb4b39] space-y-3">
              <div className="flex items-center gap-2 text-[#cb4b39] font-bold text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Grace Period Expired — Urgent Guardian Follow-Up</span>
              </div>
              <p className="text-xs text-[#52525b]">
                Still haven&apos;t checked in after grace window. Confirm you&apos;re okay or
                trigger full Emergency SOS immediately.
              </p>
              <button
                type="button"
                onClick={onEscalateToSos}
                className="cream-btn-primary py-2 px-4 text-xs"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Trigger Emergency SOS Now</span>
              </button>
            </div>
          )}

          {/* Selected Guardians */}
          {selectedGuardians.length > 0 && (
            <div className="text-xs text-[#71717a]">
              Monitoring Guardians:{' '}
              <span className="font-semibold text-[#18181b]">
                {selectedGuardians.map((g) => g.name).join(', ')}
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-2 border-t border-[#f3e8e6]">
            <button
              type="button"
              onClick={handleCheckIn}
              className="cream-btn-secondary py-2.5 px-4 text-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Check In (I&apos;m Safe)</span>
            </button>

            <button
              type="button"
              onClick={handleSafeArrival}
              className="cream-btn-primary py-2.5 px-5 text-xs"
              style={{ backgroundColor: '#15803d', borderColor: '#15803d' }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm Safe Arrival</span>
            </button>

            <button
              type="button"
              onClick={handleResetJourney}
              className="cream-btn-secondary py-2.5 px-4 text-xs"
            >
              <XCircle className="w-3.5 h-3.5 text-[#71717a]" />
              <span>End / Cancel Journey</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
