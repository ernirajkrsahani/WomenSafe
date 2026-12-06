import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { SafeHerLogo } from '../SafeHerLogo';

interface PhoneFrameProps {
  title?: string;
  subtitle?: string;
  batteryPercent?: number;
  online?: boolean;
  dark?: boolean;
  variant?: 'default' | 'call' | 'android' | 'map';
  featureBadge?: string;
  children: React.ReactNode;
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  title = 'SafeHer',
  subtitle,
  batteryPercent = 84,
  online = true,
  dark = false,
  variant = 'default',
  featureBadge,
  children,
}) => {
  const isDarkScreen = dark || variant === 'call' || variant === 'android';

  const screenBg =
    variant === 'call'
      ? 'bg-gradient-to-b from-[#0f172a] via-[#1e1b2e] to-[#09090b] text-white'
      : variant === 'android'
      ? 'bg-gradient-to-b from-[#1e293b] via-[#0f172a] to-[#020617] text-white'
      : variant === 'map'
      ? 'bg-[#e8eee3] text-[#18181b]'
      : dark
      ? 'bg-gradient-to-b from-[#111827] to-[#09090b] text-white'
      : 'bg-[#faf8f5] text-[#18181b]';

  return (
    <div className="relative mx-auto w-[264px] select-none">
      {/* Left Hardware Buttons (Silent switch + Volume Up/Down) */}
      <div
        aria-hidden="true"
        className="absolute -left-[4px] top-[76px] w-[4px] h-[20px] rounded-l-sm bg-gradient-to-b from-zinc-400 to-zinc-600 shadow"
      />
      <div
        aria-hidden="true"
        className="absolute -left-[4px] top-[110px] w-[4px] h-[38px] rounded-l-sm bg-gradient-to-b from-zinc-400 to-zinc-600 shadow"
      />
      <div
        aria-hidden="true"
        className="absolute -left-[4px] top-[156px] w-[4px] h-[38px] rounded-l-sm bg-gradient-to-b from-zinc-400 to-zinc-600 shadow"
      />

      {/* Right Hardware Button (Power / Lock Side Key) */}
      <div
        aria-hidden="true"
        className="absolute -right-[4px] top-[128px] w-[4px] h-[54px] rounded-r-sm bg-gradient-to-b from-zinc-400 to-zinc-600 shadow"
      />

      {/* Titanium / Aluminum Metallic Chassis */}
      <div className="rounded-[44px] p-[3px] bg-gradient-to-br from-zinc-400 via-zinc-700 to-zinc-900 shadow-[0_22px_45px_-12px_rgba(15,23,42,0.45)]">
        {/* Inner Deep Black Glass Bezel */}
        <div className="relative rounded-[41px] bg-black p-[8px] overflow-hidden">
          {/* Subtle Top-Left Glass Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-56 h-56 rounded-full bg-white/[0.04] blur-xl z-20"
          />

          {/* Authentic Vertical 9:17 Smartphone Display */}
          <div
            className={`relative rounded-[33px] overflow-hidden flex flex-col min-h-[435px] ${screenBg}`}
          >
            {/* OS Status Bar with Dynamic Island Notch */}
            <div
              className={`relative px-4 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-mono z-10 ${
                isDarkScreen ? 'text-zinc-200' : 'text-[#18181b]'
              }`}
            >
              {/* Left Time */}
              <span className="font-bold tracking-tight w-10">20:22</span>

              {/* Dynamic Island Camera & Earpiece Pill */}
              <div className="w-[82px] h-[20px] rounded-full bg-black border border-zinc-800/80 flex items-center justify-between px-2 shadow-inner">
                <span className="w-6 h-1 rounded-full bg-zinc-800" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#090d16] ring-1 ring-indigo-500/40 flex items-center justify-center">
                  <span className="w-1 h-1 rounded-full bg-sky-400/70" />
                </span>
              </div>

              {/* Right Signal, Wi-Fi & Graphical Battery */}
              <div className="flex items-center justify-end gap-1.5 w-16">
                {/* 4-bar cellular signal */}
                <div className="flex items-end gap-[1.5px] h-2.5">
                  <span className="w-[2px] h-1 rounded-sm bg-current" />
                  <span className="w-[2px] h-1.5 rounded-sm bg-current" />
                  <span className="w-[2px] h-2 rounded-sm bg-current" />
                  <span className="w-[2px] h-2.5 rounded-sm bg-current opacity-80" />
                </div>

                {online ? (
                  <Wifi className="w-3 h-3 text-emerald-500 shrink-0" />
                ) : (
                  <WifiOff className="w-3 h-3 text-[#cb4b39] shrink-0" />
                )}

                {/* Battery Outline Graphic */}
                <div className="flex items-center gap-0.5">
                  <div
                    className={`w-[16px] h-[9px] rounded-[2px] border p-[1px] flex items-center ${
                      isDarkScreen ? 'border-zinc-400' : 'border-zinc-700'
                    }`}
                  >
                    <div
                      className={`h-full rounded-[1px] ${
                        batteryPercent <= 15
                          ? 'bg-[#cb4b39]'
                          : isDarkScreen
                          ? 'bg-emerald-400'
                          : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.max(12, Math.min(100, batteryPercent))}%` }}
                    />
                  </div>
                  <span
                    className={`text-[8px] font-bold ${
                      batteryPercent <= 15 ? 'text-[#cb4b39]' : ''
                    }`}
                  >
                    {batteryPercent}%
                  </span>
                </div>
              </div>
            </div>

            {/* App Top Bar inside Smartphone Screen */}
            {variant !== 'call' && variant !== 'android' && (
              <div
                className={`px-3.5 py-2 flex items-center justify-between border-b ${
                  isDarkScreen
                    ? 'bg-white/[0.04] border-white/10'
                    : 'bg-white/90 border-[#f3e8e6]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <SafeHerLogo className="w-6 h-6 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold truncate leading-tight">{title}</div>
                    {subtitle && (
                      <div
                        className={`text-[8px] font-mono truncate leading-tight ${
                          isDarkScreen ? 'text-zinc-400' : 'text-[#71717a]'
                        }`}
                      >
                        {subtitle}
                      </div>
                    )}
                  </div>
                </div>
                {featureBadge && (
                  <span className="px-1.5 py-0.5 rounded bg-[#cb4b39]/15 text-[#cb4b39] font-mono text-[9px] font-bold shrink-0">
                    {featureBadge}
                  </span>
                )}
              </div>
            )}

            {/* Main App / OS Screen Content */}
            <div className="p-3.5 flex-1 flex flex-col justify-between">{children}</div>

            {/* Bottom Mobile App Dock / OS Home Gesture Bar */}
            <div className="px-4 pt-1 pb-2 flex flex-col items-center gap-1.5">
              {variant === 'default' && (
                <div
                  className={`w-full flex items-center justify-around pt-1.5 border-t text-[8px] font-mono ${
                    isDarkScreen
                      ? 'border-white/10 text-zinc-400'
                      : 'border-[#f3e8e6] text-[#71717a]'
                  }`}
                >
                  <span className="text-[#cb4b39] font-bold">● SOS</span>
                  <span>Map</span>
                  <span>Timer</span>
                  <span>Vault</span>
                </div>
              )}
              <div
                className={`w-24 h-[4px] rounded-full ${
                  isDarkScreen ? 'bg-white/35' : 'bg-zinc-400/70'
                }`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
