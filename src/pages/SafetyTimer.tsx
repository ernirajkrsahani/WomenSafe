import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Play, 
  Pause, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  MapPin, 
  Bell
} from 'lucide-react';
import { Badge } from '../components/Badge';
import { SafetyJourneyCard } from '../components/SafetyJourneyCard';
import { EmergencyContact, LocationData, SafetyTimerState, UserPreferences } from '../types';
import { emergencyService } from '../services/emergency';
import { storageService } from '../services/storage';
import { nativeBridge } from '../services/nativeBridge';
import { getTranslator } from '../i18n/translations';

interface SafetyTimerProps {
  onTimerExpired: () => void;
  contacts?: EmergencyContact[];
  location?: LocationData;
  preferences?: UserPreferences;
  onTriggerSos?: () => void;
}

export const SafetyTimer: React.FC<SafetyTimerProps> = ({
  onTimerExpired,
  contacts = [],
  location,
  preferences,
  onTriggerSos,
}) => {
  const [viewMode, setViewMode] = useState<'timer' | 'journey'>('timer');
  const [timerState, setTimerState] = useState<SafetyTimerState>(() => {
    return (
      storageService.getTimer() || {
        durationMinutes: 15,
        remainingSeconds: 15 * 60,
        isActive: false,
        isPaused: false,
        destination: '',
        startedAt: null,
      }
    );
  });

  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );

  // Request browser notification permission
  const requestNotificationAccess = async () => {
    if (typeof Notification !== 'undefined') {
      const res = await Notification.requestPermission();
      setNotificationPermission(res);
    }
  };

  // Sync to storage
  useEffect(() => {
    storageService.saveTimer(timerState.isActive ? timerState : null);
  }, [timerState]);

  // Timer tick interval
  useEffect(() => {
    if (!timerState.isActive || timerState.isPaused) return;

    const interval = setInterval(() => {
      setTimerState((prev) => {
        if (prev.remainingSeconds <= 1) {
          clearInterval(interval);
          // Play acoustic siren beacon
          emergencyService.playAudioBeacon(3);
          emergencyService.triggerVibration([500, 200, 500, 200, 1000]);

          // Trigger native/browser notification
          void nativeBridge.notify(
            'SafeHer: Safety Timer Expired!',
            'Your journey timer has reached zero. Are you safe? Please check in or dispatch emergency SOS.'
          );

          onTimerExpired();

          return {
            ...prev,
            isActive: false,
            remainingSeconds: 0,
          };
        }
        return {
          ...prev,
          remainingSeconds: prev.remainingSeconds - 1,
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerState.isActive, timerState.isPaused, onTimerExpired]);

  const handleStart = (minutes: number) => {
    setTimerState({
      durationMinutes: minutes,
      remainingSeconds: minutes * 60,
      isActive: true,
      isPaused: false,
      destination: timerState.destination,
      startedAt: new Date().toISOString(),
    });
  };

  const handlePauseResume = () => {
    setTimerState((prev) => ({
      ...prev,
      isPaused: !prev.isPaused,
    }));
  };

  const handleCheckInSafe = () => {
    setTimerState({
      durationMinutes: 15,
      remainingSeconds: 15 * 60,
      isActive: false,
      isPaused: false,
      destination: '',
      startedAt: null,
    });
    emergencyService.triggerVibration([100, 100]);
    alert('Journey ended. You are marked as checked-in safely!');
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isExpired = !timerState.isActive && timerState.remainingSeconds === 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge icon={<Clock className="w-3.5 h-3.5" />}>
              JOURNEY COMPANION
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#18181b]">
            {getTranslator(preferences?.language || 'en').pages.timerTitle}
          </h1>
          <p className="text-sm text-[#71717a] mt-0.5">
            {getTranslator(preferences?.language || 'en').pages.timerSubtitle}
          </p>
        </div>

        {/* Browser Notification Status */}
        {typeof Notification !== 'undefined' && notificationPermission !== 'granted' && (
          <button
            onClick={requestNotificationAccess}
            className="cream-btn-secondary text-xs py-2 px-3 self-start sm:self-auto"
          >
            <Bell className="w-3.5 h-3.5 text-[#cb4b39]" />
            <span>Enable Push Notifications</span>
          </button>
        )}
      </div>

      {/* Mode Switcher Tabs: Countdown Timer vs Personalized Safety Journey */}
      <div className="cream-card p-2 inline-flex gap-2">
        <button
          type="button"
          onClick={() => setViewMode('timer')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
            viewMode === 'timer'
              ? 'bg-[#cb4b39] text-white'
              : 'text-[#52525b] hover:bg-[#faf8f5]'
          }`}
        >
          Quick Safety Timer
        </button>
        <button
          type="button"
          onClick={() => setViewMode('journey')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
            viewMode === 'journey'
              ? 'bg-[#cb4b39] text-white'
              : 'text-[#52525b] hover:bg-[#faf8f5]'
          }`}
        >
          Personalized Safety Journey
        </button>
      </div>

      {viewMode === 'journey' ? (
        <SafetyJourneyCard
          contacts={contacts.length > 0 ? contacts : storageService.getContacts()}
          location={
            location || {
              latitude: null,
              longitude: null,
              accuracy: null,
              timestamp: null,
              mapUrl: '',
              status: 'idle',
              error: null,
            }
          }
          preferences={preferences || storageService.getPreferences()}
          onEscalateToSos={onTriggerSos || onTimerExpired}
        />
      ) : (
        <>

      {/* Main Countdown Display Card */}
      <div className="cream-card p-8 sm:p-12 text-center flex flex-col items-center justify-center relative overflow-hidden">
        {/* Large Timer Digits */}
        <div className="p-6 sm:p-8 rounded-full bg-[#faf8f5] border border-[#f3e8e6] mb-6 inline-flex flex-col items-center justify-center min-w-[240px]">
          <span className="font-mono text-5xl sm:text-7xl font-bold text-[#18181b] tracking-tight">
            {formatTime(timerState.remainingSeconds)}
          </span>
          <span className="text-[11px] font-mono text-[#71717a] uppercase mt-2">
            {timerState.isActive
              ? timerState.isPaused
                ? 'TIMER PAUSED'
                : 'COUNTDOWN RUNNING'
              : isExpired
              ? 'TIME EXPIRED — ALARM ACTIVE'
              : 'IDLE — READY TO START'}
          </span>
        </div>

        {/* Destination / Purpose */}
        {timerState.isActive ? (
          <div className="mb-6 flex items-center gap-2 text-xs font-mono text-[#52525b] bg-[#faf8f5] px-4 py-2 rounded-full border border-[#f3e8e6]">
            <MapPin className="w-3.5 h-3.5 text-[#cb4b39]" />
            <span>Destination: {timerState.destination || 'Unspecified Journey'}</span>
          </div>
        ) : (
          <div className="w-full max-w-sm mb-6">
            <input
              type="text"
              placeholder="e.g. Walking home from Metro / Cab ride..."
              value={timerState.destination}
              onChange={(e) => setTimerState((prev) => ({ ...prev, destination: e.target.value }))}
              className="cream-input text-xs text-center"
            />
          </div>
        )}

        {/* Timer Control Buttons */}
        {timerState.isActive ? (
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md">
            <button
              onClick={handleCheckInSafe}
              className="w-full cream-btn-primary py-3.5 text-sm flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#cb4b39]" />
              <span>I Have Arrived Safely (End Timer)</span>
            </button>

            <button
              onClick={handlePauseResume}
              className="w-full sm:w-auto cream-btn-secondary py-3.5 px-5 text-sm flex items-center justify-center gap-2"
            >
              {timerState.isPaused ? (
                <>
                  <Play className="w-4 h-4" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-4 w-full max-w-md">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {[5, 15, 30, 45].map((mins) => (
                <button
                  key={mins}
                  onClick={() => handleStart(mins)}
                  className="cream-btn-secondary py-2.5 text-xs font-semibold hover:border-[#cb4b39]"
                >
                  {mins} Mins
                </button>
              ))}
            </div>

            <button
              onClick={() => handleStart(15)}
              className="w-full cream-btn-primary py-3.5 text-sm flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              <span>Start 15-Minute Safety Timer</span>
            </button>
          </div>
        )}
      </div>

      {/* Safety Notice Card Regarding Browser Lifecycle */}
      <div className="cream-card p-6">
        <div className="flex items-start gap-3">
          <div className="cream-icon-container">
            <ShieldCheck className="w-5 h-5 text-[#cb4b39]" />
          </div>
          <div className="text-xs text-[#52525b] space-y-1.5 leading-relaxed">
            <h3 className="text-sm font-bold text-[#18181b]">Browser Lifecycle &amp; Notification Rules</h3>
            <p>
              When SafeHer is installed as a Progressive Web App (PWA) or running in your active mobile browser, the safety timer continuously counts down and plays an acoustic alarm upon reaching zero.
            </p>
            <p className="text-[11px] font-mono text-[#71717a]">
              Note: Web security standards prevent closed browser tabs from automatically sending outbound phone calls or cellular SMS messages without an active backend service. Keep SafeHer open or on your home screen during your commute.
            </p>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
