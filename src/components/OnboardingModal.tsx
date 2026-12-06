import React, { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Radio,
  ShieldAlert,
  Smartphone,
  Vibrate,
  X,
} from 'lucide-react';
import { SafeHerLogo } from './SafeHerLogo';
import { nativeBridge } from '../services/nativeBridge';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGrantPermissions?: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onClose,
  onGrantPermissions,
}) => {
  const [isRequesting, setIsRequesting] = useState(false);

  if (!isOpen) return null;

  const handleAllowAndEnter = async () => {
    setIsRequesting(true);
    try {
      await nativeBridge.requestAllSafetyPermissions();
      onGrantPermissions?.();
    } finally {
      setIsRequesting(false);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181b]/70 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="w-full max-w-lg cream-card p-6 sm:p-8 shadow-2xl border-2 border-[#f3e8e6] space-y-6 my-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <SafeHerLogo className="w-14 h-14 shrink-0 drop-shadow-sm" />
            <div>
              <h2 id="onboarding-title" className="text-xl font-bold text-[#18181b]">
                SafeHer Safety Protocol
              </h2>
              <p className="text-xs font-mono text-[#cb4b39] font-semibold">
                Your Safety. One Shake Away.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close safety notice"
            className="p-2 rounded-lg text-[#71717a] hover:bg-[#f3e8e6] hover:text-[#18181b] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-[#52525b]">
          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-[#f3e8e6] flex items-start gap-3">
            <Vibrate className="w-4 h-4 text-[#cb4b39] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#18181b]">Lock-Screen Shake & Instant SOS</div>
              <p className="mt-0.5">
                Keep <strong>SafeHer Protection Active</strong> enabled for background shake
                detection even when locked, or tap <strong>TRIGGER SOS</strong> for a 5s alert.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-[#f3e8e6] flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#cb4b39] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#18181b]">Offline-First GPS + SIM SMS & Call</div>
              <p className="mt-0.5">
                Alerts attach live GPS coordinates and send via Android SIM SMS without internet,
                alongside cloud Telegram &amp; 2-way portal tracking.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-[#f3e8e6] flex items-start gap-3">
            <Radio className="w-4 h-4 text-[#cb4b39] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#18181b]">Smart Guardian Coordination & Journeys</div>
              <p className="mt-0.5">
                Track guardian responses, run stealth calculator cover (911=), and monitor cab route
                deviations in real time.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-3 text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Required First-Time Permissions (One-Tap Setup)</div>
              <p className="mt-0.5">
                Tap below to allow <strong>Location (All the time), SMS, Microphone, Camera,
                Notifications, and Unrestricted Background Battery</strong>. Built by{' '}
                <strong>Er. Niraj Kumar Sahani</strong>.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isRequesting}
          onClick={() => {
            void handleAllowAndEnter();
          }}
          className="w-full cream-btn-primary py-3 text-sm flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>
            {isRequesting
              ? 'Requesting Safety Permissions...'
              : 'Allow All Permissions & Enter SafeHer'}
          </span>
        </button>

        <div className="flex items-center justify-center gap-2 text-[11px] font-mono text-[#71717a]">
          <Smartphone className="w-3.5 h-3.5 text-[#cb4b39]" />
          <span>Privacy-first local storage &amp; direct emergency dispatch</span>
        </div>
      </div>
    </div>
  );
};
