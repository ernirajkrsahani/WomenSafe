import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Vibrate, 
  Volume2, 
  AlertTriangle, 
  CheckCircle, 
  RotateCcw,
  Sparkles,
  Smartphone,
  VolumeX,
  PhoneCall,
  Mic,
  Flashlight
} from 'lucide-react';
import { Badge } from '../components/Badge';
import { MotionSupportStatus, UserPreferences } from '../types';
import { emergencyService } from '../services/emergency';
import { getTranslator } from '../i18n/translations';

interface EmergencySosProps {
  preferences: UserPreferences;
  motionStatus: MotionSupportStatus;
  currentMagnitude: number;
  lastShakeTime: number | null;
  voiceStatus?: string;
  earbudsStatus?: string;
  screamStatus?: string;
  isWakeLocked?: boolean;
  onUpdatePreferences: (updated: Partial<UserPreferences>) => void;
  onRequestMotionPermission: () => Promise<boolean>;
  onTriggerSos: (isTest: boolean) => void;
  onSimulateShake: () => void;
  onOpenFakeCall?: () => void;
  onOpenDisguise?: () => void;
}

export const EmergencySos: React.FC<EmergencySosProps> = ({
  preferences,
  motionStatus,
  currentMagnitude,
  lastShakeTime,
  voiceStatus = 'idle',
  earbudsStatus = 'idle',
  screamStatus = 'idle',
  isWakeLocked = false,
  onUpdatePreferences,
  onRequestMotionPermission,
  onTriggerSos,
  onSimulateShake,
  onOpenFakeCall,
  onOpenDisguise,
}) => {
  const t = getTranslator(preferences.language || 'en');
  const [isTestMode, setIsTestMode] = useState<boolean>(true);
  const [isPlayingAudioTest, setIsPlayingAudioTest] = useState<boolean>(false);

  const handleTestAudioBeacon = () => {
    setIsPlayingAudioTest(true);
    const stop = emergencyService.playAudioBeacon(2);
    setTimeout(() => {
      stop();
      setIsPlayingAudioTest(false);
    }, 2000);
  };

  const handleTestVibration = () => {
    emergencyService.triggerVibration([200, 100, 200]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge icon={<ShieldAlert className="w-3.5 h-3.5" />}>
              SOS COMMAND CENTER
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#18181b]">
            {t.pages.sosTitle}
          </h1>
          <p className="text-sm text-[#71717a] mt-0.5">
            {t.pages.sosSubtitle}
          </p>
        </div>

        {/* Safe Mode Switch */}
        <div className="flex items-center gap-3 bg-[#ffffff] border border-[#f3e8e6] px-4 py-2.5 rounded-[14px] shadow-sm">
          <div className="text-right">
            <div className="text-xs font-bold text-[#18181b]">Safe Test Mode</div>
            <div className="text-[10px] font-mono text-[#71717a]">
              {isTestMode ? 'NO GUARDIANS CONTACTED' : 'REAL EMERGENCY READY'}
            </div>
          </div>
          <button
            onClick={() => setIsTestMode(!isTestMode)}
            className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${
              isTestMode ? 'bg-[#cb4b39]' : 'bg-[#e4e4e7]'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                isTestMode ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Main Massive SOS Trigger Card */}
      <div className="cream-card p-8 sm:p-12 text-center flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-b from-white to-[#faf8f5]">
        {/* Visual Pulse Target */}
        <div className="relative mb-6">
          <button
            onClick={() => onTriggerSos(isTestMode)}
            className="w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-[#cb4b39] hover:bg-[#b33d2c] active:scale-95 text-white shadow-xl flex flex-col items-center justify-center gap-2 transition-all sos-pulse"
          >
            <ShieldAlert className="w-16 h-16 sm:w-20 sm:h-20" />
            <span className="font-bold text-xl sm:text-2xl tracking-wider">
              {isTestMode ? 'TEST SOS' : 'HOLD SOS'}
            </span>
            <span className="text-[11px] font-mono opacity-80 uppercase">
              {isTestMode ? 'Safety Sandbox' : '5s Cancel Buffer'}
            </span>
          </button>
        </div>

        <div className="max-w-md mx-auto space-y-2">
          <h2 className="text-lg font-bold text-[#18181b]">
            {isTestMode
              ? 'Safe Sandbox Mode is Active'
              : 'Emergency Response Mode Active'}
          </h2>
          <p className="text-xs sm:text-sm text-[#71717a]">
            {isTestMode
              ? 'Pressing this button activates the full SOS countdown & workflow without opening actual SMS or dialing real numbers.'
              : 'Triggers location capture and prepares multi-guardian emergency alerts.'}
          </p>
        </div>
      </div>

      {/* Shake Gesture Sensor Status Card */}
      <div className="cream-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="cream-icon-container">
              <Vibrate className="w-5 h-5 text-[#cb4b39]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#18181b]">Phone Shake Detection</h2>
              <p className="text-xs text-[#71717a]">
                Uses Web DeviceMotionEvent to detect physical shake patterns.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={motionStatus === 'supported' ? 'terracotta' : 'neutral'}>
              {motionStatus.toUpperCase()}
            </Badge>

            {motionStatus === 'needs_permission' && (
              <button
                onClick={onRequestMotionPermission}
                className="cream-btn-primary text-xs py-1.5 px-3"
              >
                Allow Sensor (iOS)
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="p-4 rounded-[12px] bg-[#faf8f5] border border-[#f3e8e6]">
            <span className="text-[11px] font-mono text-[#71717a] block mb-1">CURRENT ACCELERATION</span>
            <span className="font-mono text-2xl font-bold text-[#18181b]">
              {currentMagnitude} <span className="text-xs font-normal text-[#71717a]">m/s²</span>
            </span>
          </div>

          <div className="p-4 rounded-[12px] bg-[#faf8f5] border border-[#f3e8e6]">
            <span className="text-[11px] font-mono text-[#71717a] block mb-1">TRIGGER THRESHOLD</span>
            <span className="font-mono text-2xl font-bold text-[#cb4b39]">
              {preferences.shakeSensitivity} <span className="text-xs font-normal text-[#71717a]">m/s²</span>
            </span>
          </div>

          <div className="p-4 rounded-[12px] bg-[#faf8f5] border border-[#f3e8e6]">
            <span className="text-[11px] font-mono text-[#71717a] block mb-1">LAST SHAKE TIME</span>
            <span className="font-mono text-xs font-semibold text-[#18181b]">
              {lastShakeTime ? new Date(lastShakeTime).toLocaleTimeString() : 'None detected'}
            </span>
          </div>
        </div>

        {/* Shake Sensitivity Slider */}
        <div className="space-y-4 pt-4 border-t border-[#f3e8e6]">
          <div>
            <div className="flex justify-between text-xs font-mono mb-2">
              <span className="text-[#18181b] font-semibold">Shake Sensitivity Level</span>
              <span className="text-[#cb4b39]">
                {preferences.shakeSensitivity < 16 ? 'High (Easier)' : preferences.shakeSensitivity > 22 ? 'Low (Firm Shake)' : 'Balanced (Default)'}
              </span>
            </div>
            <input
              type="range"
              min="12"
              max="28"
              step="1"
              value={preferences.shakeSensitivity}
              onChange={(e) => onUpdatePreferences({ shakeSensitivity: Number(e.target.value) })}
              className="w-full accent-[#cb4b39] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-[#71717a] mt-1">
              <span>12 (More Sensitive)</span>
              <span>18 (Balanced)</span>
              <span>28 (Vigorous Shake)</span>
            </div>
          </div>

          {/* Test Simulator Button */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={onSimulateShake}
              className="cream-btn-secondary text-xs flex-1 py-2.5"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#cb4b39]" />
              <span>Test Shake Trigger (Preview)</span>
            </button>

            <button
              onClick={() => onUpdatePreferences({ shakeSensitivity: 18, cooldownSeconds: 10 })}
              className="cream-btn-secondary text-xs py-2.5 px-3"
              title="Reset to default sensitivity"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Auxiliary Alarm & Feedback Tests */}
      <div className="cream-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="cream-icon-container">
            <Volume2 className="w-5 h-5 text-[#cb4b39]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#18181b]">Emergency Feedback Sensors</h2>
            <p className="text-xs text-[#71717a]">
              Audio siren and haptic motor triggers during countdown and dispatch.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-[12px] border border-[#f3e8e6] bg-[#faf8f5] flex items-center justify-between">
            <div>
              <div className="font-semibold text-xs text-[#18181b]">Acoustic Siren Beacon</div>
              <div className="text-[11px] text-[#71717a]">Web Audio synthesizer</div>
            </div>
            <button
              onClick={handleTestAudioBeacon}
              disabled={isPlayingAudioTest}
              className="cream-btn-secondary text-xs py-1.5 px-3"
            >
              {isPlayingAudioTest ? 'Playing...' : 'Test Siren'}
            </button>
          </div>

          <div className="p-4 rounded-[12px] border border-[#f3e8e6] bg-[#faf8f5] flex items-center justify-between">
            <div>
              <div className="font-semibold text-xs text-[#18181b]">Haptic Motor Vibration</div>
              <div className="text-[11px] text-[#71717a]">Navigator vibrate pattern</div>
            </div>
            <button
              onClick={handleTestVibration}
              className="cream-btn-secondary text-xs py-1.5 px-3"
            >
              Test Haptics
            </button>
          </div>

          <div className="p-4 rounded-[12px] border border-[#f3e8e6] bg-[#faf8f5] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <VolumeX className="w-4 h-4 text-[#cb4b39]" />
              <div>
                <div className="font-semibold text-xs text-[#18181b]">Silent / Discreet SOS</div>
                <div className="text-[11px] text-[#71717a]">No siren or vibration during alert</div>
              </div>
            </div>
            <input
              type="checkbox"
              aria-label="Toggle Silent Discreet SOS"
              checked={Boolean(preferences.silentSosMode)}
              onChange={(e) => onUpdatePreferences({ silentSosMode: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="p-4 rounded-[12px] border border-[#f3e8e6] bg-[#faf8f5] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Mic className="w-4 h-4 text-[#cb4b39]" />
              <div>
                <div className="font-semibold text-xs text-[#18181b]">Ambient Audio Evidence</div>
                <div className="text-[11px] text-[#71717a]">Record 10s audio on real SOS</div>
              </div>
            </div>
            <input
              type="checkbox"
              aria-label="Toggle Ambient Audio Evidence"
              checked={preferences.evidenceCaptureEnabled !== false}
              onChange={(e) => onUpdatePreferences({ evidenceCaptureEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>
        </div>

        {onOpenFakeCall && (
          <div className="mt-4 pt-4 border-t border-[#f3e8e6] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-xs text-[#18181b]">
                Self-Defense Whistle, Strobe, Voice ({voiceStatus.toUpperCase()}), Earbuds ({earbudsStatus.toUpperCase()}), Scream ({screamStatus.toUpperCase()}) {isWakeLocked ? '• WAKE LOCKED' : ''}
              </div>
              <div className="text-[11px] text-[#71717a]">
                Trigger attention whistle, flashlight strobe, fake call, or calculator cover
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  emergencyService.playDistressWhistle(3);
                }}
                className="cream-btn-secondary text-xs py-2 px-3"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>Whistle</span>
              </button>
              <button
                onClick={() => {
                  void emergencyService.startTorchStrobe(4);
                }}
                className="cream-btn-secondary text-xs py-2 px-3"
              >
                <Flashlight className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>Strobe</span>
              </button>
              <button onClick={onOpenFakeCall} className="cream-btn-secondary text-xs py-2 px-3">
                <PhoneCall className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>Fake Call</span>
              </button>
              {onOpenDisguise && (
                <button onClick={onOpenDisguise} className="cream-btn-secondary text-xs py-2 px-3">
                  <span>Stealth Cover</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
