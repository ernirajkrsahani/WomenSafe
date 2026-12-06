import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, Lock } from 'lucide-react';
import { Badge } from './Badge';
import { emergencyService } from '../services/emergency';

interface SosModalProps {
  isOpen: boolean;
  isTestMode: boolean;
  countdownSeconds?: number;
  vibrationEnabled: boolean;
  audioBeaconEnabled: boolean;
  silentSosMode?: boolean;
  duressPinEnabled?: boolean;
  realCancelPin?: string;
  duressPanicPin?: string;
  onCancel: () => void;
  onConfirm: () => void;
  onDuressConfirm?: () => void;
}

export const SosModal: React.FC<SosModalProps> = ({
  isOpen,
  isTestMode,
  countdownSeconds = 5,
  vibrationEnabled,
  audioBeaconEnabled,
  silentSosMode = false,
  duressPinEnabled = false,
  realCancelPin = '1234',
  duressPanicPin = '9999',
  onCancel,
  onConfirm,
  onDuressConfirm,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(countdownSeconds);
  const [showPinPrompt, setShowPinPrompt] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [fakeCancelledBanner, setFakeCancelledBanner] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setSecondsLeft(countdownSeconds);
      setShowPinPrompt(false);
      setPinInput('');
      setPinError(null);
      setFakeCancelledBanner(false);
      return;
    }

    setSecondsLeft(countdownSeconds);

    if (vibrationEnabled && !silentSosMode) {
      emergencyService.triggerVibration([450, 120, 450, 120, 500, 120, 600]);
    }
    let stopAudio: (() => void) | null = null;
    if (audioBeaconEnabled && !isTestMode && !silentSosMode) {
      stopAudio = emergencyService.playAudioBeacon(countdownSeconds);
    }

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onConfirm();
          return 0;
        }
        if (vibrationEnabled && !silentSosMode) {
          emergencyService.triggerVibration([150]);
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      if (stopAudio) stopAudio();
    };
  }, [isOpen, countdownSeconds, onConfirm, vibrationEnabled, audioBeaconEnabled, isTestMode, silentSosMode]);

  if (!isOpen) return null;

  const handleRequestCancel = () => {
    if (duressPinEnabled && !isTestMode) {
      setShowPinPrompt(true);
      setPinError(null);
      return;
    }
    onCancel();
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pinInput.trim();
    if (trimmed === realCancelPin) {
      onCancel();
      return;
    }
    if (trimmed === duressPanicPin) {
      // Fool coercer with "Alert Cancelled" screen while dispatching silent SOS
      setFakeCancelledBanner(true);
      setShowPinPrompt(false);
      setTimeout(() => {
        if (onDuressConfirm) {
          onDuressConfirm();
        } else {
          onConfirm();
        }
      }, 900);
      return;
    }
    setPinError('Incorrect PIN.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181b]/40 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#ffffff] border border-[#f3e8e6] rounded-[16px] shadow-2xl p-6 sm:p-7 relative overflow-hidden">
        {fakeCancelledBanner ? (
          <div className="py-10 text-center space-y-2">
            <h3 className="text-xl font-bold text-[#18181b]">Alert Cancelled</h3>
            <p className="text-xs text-[#71717a]">No emergency alert was dispatched.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <Badge icon={<AlertTriangle className="w-3.5 h-3.5" />}>
                {isTestMode
                  ? 'SAFE TEST RUN'
                  : silentSosMode
                  ? 'SILENT DISCREET SOS'
                  : 'EMERGENCY PROTOCOL'}
              </Badge>

              <button
                onClick={handleRequestCancel}
                className="text-[#71717a] hover:text-[#18181b] p-1.5 rounded-lg hover:bg-[#faf8f5] transition-colors"
                title="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center text-center my-6">
              <div className="relative flex items-center justify-center w-28 h-28 rounded-full bg-[#fcedeb] border-2 border-[#f3e8e6] mb-4 sos-pulse">
                <span className="font-mono text-5xl font-bold text-[#cb4b39] tabular-nums">
                  {secondsLeft}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#18181b] mb-1">
                {isTestMode ? 'Testing SOS Trigger' : 'Initiating SOS Alert'}
              </h3>

              <p className="text-sm text-[#71717a] max-w-xs">
                {isTestMode
                  ? 'Safe mode is ON. No real guardians or authorities will be contacted.'
                  : 'Dispatching location & emergency alert to your designated guardians in seconds.'}
              </p>
            </div>

            {showPinPrompt ? (
              <form onSubmit={handlePinSubmit} className="space-y-3 mt-4 p-4 rounded-[12px] bg-[#faf8f5] border border-[#f3e8e6]">
                <label className="text-xs font-bold text-[#18181b] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#cb4b39]" />
                  <span>Enter 4-Digit Safety PIN to Cancel</span>
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter PIN"
                  className="cream-input text-center font-mono tracking-widest text-base"
                />
                {pinError && <p className="text-xs text-[#cb4b39] font-mono">{pinError}</p>}
                <button type="submit" className="w-full cream-btn-primary py-2.5 text-xs justify-center">
                  Confirm Cancel
                </button>
              </form>
            ) : (
              <div className="space-y-2.5 mt-6">
                <button
                  onClick={handleRequestCancel}
                  className="w-full bg-[#0f172a] hover:bg-[#18181b] text-white py-3.5 px-4 rounded-[12px] font-semibold text-base transition-all active:scale-[0.99] flex items-center justify-center gap-2"
                >
                  <X className="w-5 h-5" />
                  <span>Cancel Alert ({secondsLeft}s)</span>
                </button>

                <button
                  onClick={onConfirm}
                  className="w-full bg-[#fcedeb] hover:bg-[#f3e8e6] text-[#cb4b39] py-2.5 px-4 rounded-[12px] font-semibold text-xs transition-all flex items-center justify-center gap-1.5"
                >
                  <span>Dispatch Immediately Without Waiting</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
