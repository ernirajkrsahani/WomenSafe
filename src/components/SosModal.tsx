import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge } from './Badge';
import { emergencyService } from '../services/emergency';

interface SosModalProps {
  isOpen: boolean;
  isTestMode: boolean;
  countdownSeconds?: number;
  vibrationEnabled: boolean;
  audioBeaconEnabled: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const SosModal: React.FC<SosModalProps> = ({
  isOpen,
  isTestMode,
  countdownSeconds = 5,
  vibrationEnabled,
  audioBeaconEnabled,
  onCancel,
  onConfirm,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(countdownSeconds);

  useEffect(() => {
    if (!isOpen) {
      setSecondsLeft(countdownSeconds);
      return;
    }

    setSecondsLeft(countdownSeconds);

    // Audio or vibration feedback
    if (vibrationEnabled) {
      emergencyService.triggerVibration([300, 100, 300]);
    }
    let stopAudio: (() => void) | null = null;
    if (audioBeaconEnabled && !isTestMode) {
      stopAudio = emergencyService.playAudioBeacon(countdownSeconds);
    }

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onConfirm();
          return 0;
        }
        if (vibrationEnabled) {
          emergencyService.triggerVibration([150]);
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      if (stopAudio) stopAudio();
    };
  }, [isOpen, countdownSeconds, onConfirm, vibrationEnabled, audioBeaconEnabled, isTestMode]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181b]/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-md bg-[#ffffff] border border-[#f3e8e6] rounded-[16px] shadow-2xl p-6 sm:p-7 relative overflow-hidden"
        >
          {/* Top header & badges */}
          <div className="flex items-center justify-between mb-4">
            <Badge icon={<AlertTriangle className="w-3.5 h-3.5" />}>
              {isTestMode ? 'SAFE TEST RUN' : 'EMERGENCY PROTOCOL'}
            </Badge>

            <button
              onClick={onCancel}
              className="text-[#71717a] hover:text-[#18181b] p-1.5 rounded-lg hover:bg-[#faf8f5] transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center countdown circle */}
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

          {/* Action buttons */}
          <div className="space-y-2.5 mt-6">
            {/* Big cancel button */}
            <button
              onClick={onCancel}
              className="w-full bg-[#0f172a] hover:bg-[#18181b] text-white py-3.5 px-4 rounded-[12px] font-semibold text-base transition-all active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <X className="w-5 h-5" />
              <span>Cancel Alert ({secondsLeft}s)</span>
            </button>

            {/* Instant confirm bypass button */}
            <button
              onClick={onConfirm}
              className="w-full bg-[#ffffff] hover:bg-[#faf8f5] text-[#18181b] border border-[#e4e4e7] py-2.5 px-4 rounded-[12px] font-medium text-sm transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#cb4b39]" />
              <span>Skip Countdown &amp; Open Alert Hub</span>
            </button>
          </div>

          {/* Safety hint */}
          <div className="mt-4 pt-3 border-t border-[#f3e8e6] text-center">
            <span className="text-[11px] font-mono text-[#71717a]">
              Press ESC or tap Cancel to abort anytime
            </span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
