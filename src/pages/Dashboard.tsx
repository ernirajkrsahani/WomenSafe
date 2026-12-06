import React from 'react';
import {
  ShieldAlert,
  MapPin,
  PhoneCall,
  Share2,
  Clock,
  Vibrate,
  Users,
  ChevronRight,
  Activity,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  VolumeX,
  HeartPulse,
  Calculator,
  Presentation
} from 'lucide-react';
import { EmergencyContact, LocationData, AlertRecord, SafetyTimerState, MotionSupportStatus } from '../types';
import { Badge } from '../components/Badge';
import { DummyContactWarning } from '../components/DummyContactWarning';
import { AppLanguage, getTranslator } from '../i18n/translations';
import { emergencyService } from '../services/emergency';

interface DashboardProps {
  contacts: EmergencyContact[];
  location: LocationData;
  recentAlerts: AlertRecord[];
  timerState: SafetyTimerState | null;
  motionStatus: MotionSupportStatus;
  currentMagnitude: number;
  sensitivity: number;
  silentSosMode?: boolean;
  language?: AppLanguage;
  onTriggerSos: () => void;
  onRequestLocation: () => void;
  onSimulateShake: () => void;
  onOpenFakeCall?: () => void;
  onToggleSilentMode?: () => void;
  onOpenMedicalId?: () => void;
  onOpenStealthCover?: () => void;
  onNavigate: (tab: 'sos' | 'contacts' | 'location' | 'workflow' | 'timer' | 'history' | 'settings' | 'presentation' | 'showcase') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  contacts,
  location,
  recentAlerts,
  timerState,
  motionStatus,
  currentMagnitude,
  sensitivity,
  silentSosMode = false,
  language = 'en',
  onTriggerSos,
  onRequestLocation,
  onSimulateShake,
  onOpenFakeCall,
  onToggleSilentMode,
  onOpenMedicalId,
  onOpenStealthCover,
  onNavigate,
}) => {
  const t = getTranslator(language);
  const primaryGuardian = contacts.find((c) => c.isPrimary) || contacts[0];
  const activeGuardians = contacts.filter((c) => c.notifyOnSos);

  const handleQuickCall = () => {
    if (primaryGuardian) {
      window.location.href = emergencyService.buildCallUrl(primaryGuardian.phone);
    } else {
      window.location.href = 'tel:112'; // All-India Police/Emergency ERSS
    }
  };

  const handleQuickShare = async () => {
    const text = location.latitude && location.longitude
      ? `SafeHer Live Location: I am sharing my position with you: ${location.mapUrl}`
      : `SafeHer Safety Check: Sharing my status from SafeHer Women Safety.`;
    await emergencyService.shareAlert(text, location.mapUrl || undefined);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Banner / Welcome Card */}
      <div className="cream-card p-6 sm:p-8 bg-gradient-to-br from-white to-[#faf8f5] relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <Badge icon={<Vibrate className="w-3.5 h-3.5" />}>
                WOMEN SAFETY APP WITH SHAKE-TO-TRIGGER FUNCTIONALITY
              </Badge>
              <span className="text-xs text-[#71717a] font-mono">
                v1.0 SECURE
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#18181b]">
              SafeHer — Women Safety with Shake-to-Trigger
            </h1>

            <p className="text-xs sm:text-sm font-semibold text-[#cb4b39] font-mono">
              {t.tagline}
            </p>

            <p className="text-xs sm:text-sm text-[#71717a] leading-relaxed">
              Equipped with hardware accelerometer shake detection, live GPS telemetry, and instant guardian alert dispatch with 112 &amp; 1091 helpline integration.
            </p>
          </div>

          {/* Large SOS CTA Button */}
          <div className="flex flex-col items-center sm:items-end justify-center">
            <button
              onClick={onTriggerSos}
              className="w-full sm:w-auto px-7 py-4 bg-[#cb4b39] hover:bg-[#b33d2c] text-white font-bold text-base sm:text-lg rounded-[14px] shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-3 sos-pulse"
            >
              <ShieldAlert className="w-6 h-6" />
              <span>{t.emergencySos}</span>
            </button>
            <span className="text-[11px] font-mono text-[#71717a] mt-2">
              5-second cancel countdown buffer
            </span>
          </div>
        </div>
      </div>

      {/* Warning if active SOS guardians still use placeholder demo numbers */}
      <DummyContactWarning
        contacts={contacts}
        language={language}
        onManageContacts={() => onNavigate('contacts')}
      />

      {/* Grid Section: System Telemetry & Sensors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Sensor 1: Phone Shake Detection */}
        <div className="cream-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="cream-icon-container">
                <Vibrate className="w-5 h-5 text-[#cb4b39]" />
              </div>
              <Badge variant={motionStatus === 'supported' ? 'terracotta' : 'neutral'}>
                {motionStatus === 'supported' ? 'SHAKE ACTIVE' : motionStatus.toUpperCase()}
              </Badge>
            </div>

            <h2 className="text-base font-bold text-[#18181b] mb-1">Shake Gesture Sensor</h2>
            <p className="text-xs text-[#71717a] leading-relaxed mb-3">
              Detects vigorous physical phone shakes to trigger instant emergency response.
            </p>
          </div>

          <div className="pt-3 border-t border-[#f3e8e6] space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#71717a]">Sensitivity:</span>
              <span className="font-semibold text-[#18181b]">{sensitivity} m/s²</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#71717a]">Live Magnitude:</span>
              <span className="font-semibold text-[#cb4b39]">{currentMagnitude} m/s²</span>
            </div>
          </div>
        </div>

        {/* Sensor 2: Live Geolocation */}
        <div className="cream-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="cream-icon-container">
                <MapPin className="w-5 h-5 text-[#cb4b39]" />
              </div>
              <Badge variant={location.status === 'granted' ? 'terracotta' : 'neutral'}>
                {location.status === 'granted' ? 'GPS LOCKED' : location.status.toUpperCase()}
              </Badge>
            </div>

            <h2 className="text-base font-bold text-[#18181b] mb-1">Live GPS Location</h2>
            <p className="text-xs text-[#71717a] leading-relaxed mb-3">
              {location.latitude && location.longitude
                ? `Lat: ${location.latitude.toFixed(4)}, Lng: ${location.longitude.toFixed(4)}`
                : 'GPS coordinates not acquired yet. Click below to fetch high-accuracy location.'}
            </p>
          </div>

          <div className="pt-3 border-t border-[#f3e8e6] space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#71717a]">Accuracy:</span>
              <span className="font-semibold text-[#18181b]">
                {location.accuracy ? `~${Math.round(location.accuracy)} meters` : 'N/A'}
              </span>
            </div>

            <button
              onClick={onRequestLocation}
              disabled={location.status === 'requesting'}
              className="w-full mt-2 cream-btn-secondary text-xs py-2 flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${location.status === 'requesting' ? 'animate-spin' : ''}`} />
              <span>{location.status === 'granted' ? 'Refresh GPS' : 'Enable Location'}</span>
            </button>
          </div>
        </div>

        {/* Sensor 3: Guardian Network */}
        <div className="cream-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="cream-icon-container">
                <Users className="w-5 h-5 text-[#cb4b39]" />
              </div>
              <Badge>
                {activeGuardians.length} GUARDIAN{activeGuardians.length === 1 ? '' : 'S'}
              </Badge>
            </div>

            <h2 className="text-base font-bold text-[#18181b] mb-1">Primary Guardian</h2>
            <p className="text-xs text-[#71717a] leading-relaxed mb-3">
              {primaryGuardian ? (
                <>
                  <strong className="text-[#18181b]">{primaryGuardian.name}</strong> ({primaryGuardian.relationship})
                  <span className="block font-mono text-[11px] text-[#52525b] mt-0.5">{primaryGuardian.phone}</span>
                </>
              ) : (
                'No emergency contacts configured yet.'
              )}
            </p>
          </div>

          <div className="pt-3 border-t border-[#f3e8e6]">
            <button
              onClick={() => onNavigate('contacts')}
              className="w-full cream-btn-secondary text-xs py-2 flex items-center justify-center gap-1.5"
            >
              <span>Manage Guardians</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#71717a]" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="cream-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#18181b]">Quick Emergency Controls</h2>
          <span className="text-xs text-[#71717a] font-mono">ONE-TAP HOTLINES</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            onClick={handleQuickCall}
            className="cream-btn-secondary py-3 px-4 justify-start text-sm hover:border-[#cb4b39]/30"
          >
            <div className="w-8 h-8 rounded-[10px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="font-semibold text-[#18181b]">Call Primary Contact</div>
              <div className="text-[11px] text-[#71717a]">
                {primaryGuardian ? primaryGuardian.name : 'Emergency 112'}
              </div>
            </div>
          </button>

          <button
            onClick={handleQuickShare}
            className="cream-btn-secondary py-3 px-4 justify-start text-sm hover:border-[#cb4b39]/30"
          >
            <div className="w-8 h-8 rounded-[10px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="font-semibold text-[#18181b]">Share Live GPS</div>
              <div className="text-[11px] text-[#71717a]">WhatsApp / SMS / Share</div>
            </div>
          </button>

          <button
            onClick={() => onNavigate('timer')}
            className="cream-btn-secondary py-3 px-4 justify-start text-sm hover:border-[#cb4b39]/30"
          >
            <div className="w-8 h-8 rounded-[10px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="font-semibold text-[#18181b]">Journey Safety Timer</div>
              <div className="text-[11px] text-[#71717a]">
                {timerState && timerState.isActive ? 'Walk In Progress' : 'Start 15m Timer'}
              </div>
            </div>
          </button>

          {onOpenFakeCall && (
            <button
              onClick={onOpenFakeCall}
              className="cream-btn-secondary py-3 px-4 justify-start text-sm hover:border-[#cb4b39]/30"
            >
              <div className="w-8 h-8 rounded-[10px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center">
                <PhoneCall className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="font-semibold text-[#18181b]">{t.fakeCall}</div>
                <div className="text-[11px] text-[#71717a]">Escape Ringtone</div>
              </div>
            </button>
          )}

          {onToggleSilentMode && (
            <button
              onClick={onToggleSilentMode}
              className={`cream-btn-secondary py-3 px-4 justify-start text-sm ${silentSosMode ? 'border-[#cb4b39] bg-[#fcedeb]/40' : 'hover:border-[#cb4b39]/30'
                }`}
            >
              <div className="w-8 h-8 rounded-[10px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center">
                <VolumeX className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="font-semibold text-[#18181b]">{t.silentMode}</div>
                <div className="text-[11px] text-[#71717a]">
                  {silentSosMode ? 'ON (No Siren)' : 'OFF (Siren Active)'}
                </div>
              </div>
            </button>
          )}
        </div>

        {(onOpenMedicalId || onOpenStealthCover) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            {onOpenMedicalId && (
              <button
                onClick={onOpenMedicalId}
                className="cream-btn-secondary py-2.5 px-4 justify-start text-xs hover:border-[#cb4b39]/30"
              >
                <HeartPulse className="w-4 h-4 text-[#cb4b39]" />
                <span>Emergency Medical &amp; Blood Group ID</span>
              </button>
            )}
            {onOpenStealthCover && (
              <button
                onClick={onOpenStealthCover}
                className="cream-btn-secondary py-2.5 px-4 justify-start text-xs hover:border-[#cb4b39]/30"
              >
                <Calculator className="w-4 h-4 text-[#cb4b39]" />
                <span>Stealth Calculator Cover (911= for SOS)</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Two Column Layout: Recent Alerts + Indian Helplines Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Alerts Card */}
        <div className="cream-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#cb4b39]" />
              <h2 className="text-base font-bold text-[#18181b]">Recent Safety Alerts</h2>
            </div>
            <button
              onClick={() => onNavigate('history')}
              className="text-xs text-[#cb4b39] hover:underline font-mono font-medium"
            >
              VIEW ALL
            </button>
          </div>

          {recentAlerts.length === 0 ? (
            <div className="text-center py-8 text-[#71717a]">
              <div className="w-12 h-12 rounded-full bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center mx-auto mb-2">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-[#18181b]">No Incident History</p>
              <p className="text-xs text-[#71717a] mt-1">No emergency incidents triggered yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentAlerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.id}
                  className="p-3 rounded-[12px] border border-[#f3e8e6] bg-[#faf8f5] flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#18181b]">
                        {alert.type.replace('_', ' ').toUpperCase()}
                      </span>
                      {alert.isTest && (
                        <span className="text-[10px] font-mono text-[#71717a] bg-white px-1.5 py-0.5 rounded border border-[#e4e4e7]">
                          TEST
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-[#71717a] block mt-0.5">
                      {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <Badge variant={alert.status === 'sms_opened' || alert.status === 'shared' ? 'terracotta' : 'neutral'}>
                    {alert.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Indian National Emergency Numbers Card */}
        <div className="cream-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-[#cb4b39]" />
            <h2 className="text-base font-bold text-[#18181b]">Indian Emergency Helplines (24x7)</h2>
          </div>

          <div className="space-y-3 text-xs text-[#52525b]">
            <div className="flex items-center justify-between p-2.5 rounded-[10px] bg-[#faf8f5] border border-[#f3e8e6]">
              <div>
                <strong className="text-[#18181b] block">112 — National Emergency ERSS</strong>
                <span>All-in-one Police, Fire &amp; Medical dispatch</span>
              </div>
              <a href="tel:112" className="cream-btn-secondary text-xs py-1 px-3">
                Dial 112
              </a>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-[10px] bg-[#faf8f5] border border-[#f3e8e6]">
              <div>
                <strong className="text-[#18181b] block">1091 — Women Helpline</strong>
                <span>National Commission &amp; Police Women Distress Line</span>
              </div>
              <a href="tel:1091" className="cream-btn-secondary text-xs py-1 px-3">
                Dial 1091
              </a>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-[10px] bg-[#faf8f5] border border-[#f3e8e6]">
              <div>
                <strong className="text-[#18181b] block">1090 — Women Power Line</strong>
                <span>Specialized anti-harassment helpline</span>
              </div>
              <a href="tel:1090" className="cream-btn-secondary text-xs py-1 px-3">
                Dial 1090
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Presentation & Visual Showcase Launch Banner */}
      <div className="cream-card p-6 bg-gradient-to-r from-[#0f172a] to-[#1e293b] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#cb4b39] text-white flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-mono uppercase text-[#fca5a5] font-bold">
              Presentation &amp; Visual Walkthrough
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Visual Feature Showcase &amp; VGU Report PPT
            </h2>
            <p className="text-xs text-zinc-300 mt-0.5">
              Open Visual Showcase for animated UI previews of all 37+ features, or Report PPT for the 11-slide VGU deck.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('showcase')}
            className="px-4 py-2.5 rounded-[12px] bg-[#cb4b39] hover:bg-[#b33d2c] text-white text-xs font-bold flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Open Visual Showcase</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('presentation')}
            className="px-4 py-2.5 rounded-[12px] bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center gap-2"
          >
            <Presentation className="w-4 h-4" />
            <span>Open Report PPT</span>
          </button>
        </div>
      </div>
    </div>
  );
};
