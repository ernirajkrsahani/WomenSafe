import React, { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Radio,
  Shield,
  ShieldAlert,
  Smartphone,
  Vibrate,
  X,
} from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onClose }) => {
  const [imgError, setImgError] = useState(false);

  if (!isOpen) return null;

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
            {!imgError ? (
              <img
                src="./safeher_app_icon.jpg"
                alt="SafeHer Shield Logo"
                onError={() => setImgError(true)}
                className="w-14 h-14 rounded-2xl object-cover border border-[#f3e8e6] shadow-sm shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#fcedeb] border border-[#f3e8e6] flex items-center justify-center shrink-0">
                <Shield className="w-8 h-8 text-[#cb4b39]" />
              </div>
            )}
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
              <div className="font-bold text-[#18181b]">Hardware Shake & Instant SOS</div>
              <p className="mt-0.5">
                Keep the app open during solo travel for automatic accelerometer shake detection, or
                tap the red <strong>TRIGGER SOS</strong> button anytime for a 5-second cancellable
                dispatch.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-[#f3e8e6] flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#cb4b39] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#18181b]">Offline-First GPS + SMS & Call Fallback</div>
              <p className="mt-0.5">
                Emergency alerts attach live GPS coordinates and work directly via your phone&apos;s
                native SMS and Dialer apps even without internet, alongside optional cloud SMS relay.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-[#f3e8e6] flex items-start gap-3">
            <Radio className="w-4 h-4 text-[#cb4b39] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#18181b]">Smart Guardian Coordination & Journeys</div>
              <p className="mt-0.5">
                Track guardian responses (<em>I Am Coming</em>, <em>Call Me</em>), assign duties,
                escalate unacknowledged tiers automatically, and run safe-arrival check-in journeys.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-3 text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Grant Location & Notification Permissions</div>
              <p className="mt-0.5">
                Always allow GPS Location access so guardians receive accurate map links.
                Developer &amp; Architecture by <strong>Er. Niraj Kumar Sahani</strong>.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full cream-btn-primary py-3 text-sm flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>I Understand — Enter SafeHer</span>
        </button>

        <div className="flex items-center justify-center gap-2 text-[11px] font-mono text-[#71717a]">
          <Smartphone className="w-3.5 h-3.5 text-[#cb4b39]" />
          <span>Built with privacy-first local storage &amp; direct device dispatch</span>
        </div>
      </div>
    </div>
  );
};
