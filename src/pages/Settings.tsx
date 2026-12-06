import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Vibrate, 
  Volume2, 
  MessageSquare, 
  ShieldAlert, 
  Database, 
  Trash2, 
  Download, 
  Check, 
  Info,
  Server,
  Radio,
  Shield
} from 'lucide-react';
import { UserPreferences, EmergencyContact } from '../types';
import { Badge } from '../components/Badge';
import { storageService } from '../services/storage';
import { getTranslator } from '../i18n/translations';

interface SettingsProps {
  preferences: UserPreferences;
  contacts: EmergencyContact[];
  onUpdatePreferences: (updated: Partial<UserPreferences>) => void;
  onRefreshAll: () => void;
  onOpenOnboarding?: () => void;
}

export const Settings: React.FC<SettingsProps> = ({
  preferences,
  contacts,
  onUpdatePreferences,
  onRefreshAll,
  onOpenOnboarding,
}) => {
  const [template, setTemplate] = useState<string>(preferences.messageTemplate);
  const [backendUrl, setBackendUrl] = useState<string>(preferences.backendRelayUrl || '');
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  useEffect(() => {
    setTemplate(preferences.messageTemplate);
    setBackendUrl(preferences.backendRelayUrl || '');
  }, [preferences.messageTemplate, preferences.backendRelayUrl]);

  const handleSaveTextTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePreferences({
      messageTemplate: template,
      backendRelayUrl: backendUrl.trim() || undefined,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleClearAllData = () => {
    if (window.confirm('CRITICAL ACTION: This will completely erase all stored emergency contacts, customized message templates, and alert logs from this browser. Proceed?')) {
      storageService.wipeAllData();
      onRefreshAll();
      alert('All local SafeHer data has been wiped.');
    }
  };

  const handleExportAll = () => {
    const json = storageService.exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safeher-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Capabilities detection
  const hasMotion = typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  const hasGeo = typeof navigator !== 'undefined' && 'geolocation' in navigator;
  const hasVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;
  const hasAudio = typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window);

  const t = getTranslator(preferences.language || 'en');

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Badge icon={<SettingsIcon className="w-3.5 h-3.5" />}>
            SYSTEM PREFERENCES
          </Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#18181b]">
          {t.pages.settingsTitle}
        </h1>
        <p className="text-sm text-[#71717a] mt-0.5">
          {t.pages.settingsSubtitle}
        </p>
      </div>

      {/* Form: Message Template */}
      <div className="cream-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="cream-icon-container">
            <MessageSquare className="w-5 h-5 text-[#cb4b39]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#18181b]">Emergency Alert Template</h2>
            <p className="text-xs text-[#71717a]">
              The default text injected into SMS and share sheets when SOS is triggered.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveTextTemplate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#18181b] mb-1">
              Message Body (Include <code className="font-mono text-[#cb4b39]">{'{LOCATION}'}</code> where live GPS link should appear)
            </label>
            <textarea
              rows={3}
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="cream-input font-mono text-xs leading-relaxed"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181b] mb-1">
              Optional Cloud Relay / Webhook URL (For custom Twilio / SMS Server)
            </label>
            <div className="relative">
              <input
                type="url"
                placeholder="https://api.yourdomain.com/emergency-relay"
                value={backendUrl}
                onChange={(e) => setBackendUrl(e.target.value)}
                className="cream-input text-xs pl-8"
              />
              <Server className="w-3.5 h-3.5 text-[#71717a] absolute left-3 top-3.5" />
            </div>
            <span className="text-[11px] text-[#71717a] block mt-1">
              Leave blank if using direct device SMS &amp; call links (Local Mode).
            </span>
          </div>

          <div className="flex items-center justify-between pt-2">
            {saveSuccess ? (
              <span className="text-xs font-semibold text-[#cb4b39] flex items-center gap-1.5 font-mono">
                <Check className="w-4 h-4" />
                SETTINGS SAVED
              </span>
            ) : <span />}

            <button type="submit" className="cream-btn-primary text-xs py-2 px-5">
              Save Message Template
            </button>
          </div>
        </form>
      </div>

      {/* Hardware Haptics & Audio */}
      <div className="cream-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="cream-icon-container">
            <Vibrate className="w-5 h-5 text-[#cb4b39]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#18181b]">Hardware Feedback &amp; Alerts</h2>
            <p className="text-xs text-[#71717a]">
              Toggle physical device motors and acoustic sirens.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Haptic Motor Vibration</div>
              <div className="text-[11px] text-[#71717a]">Vibrate on shake detection and countdown timer</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.vibrationEnabled}
              onChange={(e) => onUpdatePreferences({ vibrationEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Acoustic Siren Synthesizer</div>
              <div className="text-[11px] text-[#71717a]">Synthesize high-frequency audible beacon during SOS alert</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.audioBeaconEnabled}
              onChange={(e) => onUpdatePreferences({ audioBeaconEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Accelerometer Shake Gesture</div>
              <div className="text-[11px] text-[#71717a]">Detect rapid physical shake to trigger 5s SOS countdown</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.shakeEnabled}
              onChange={(e) => onUpdatePreferences({ shakeEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Silent / Discreet SOS Mode</div>
              <div className="text-[11px] text-[#71717a]">Suppress siren and vibration when dispatching SOS quietly</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences.silentSosMode)}
              onChange={(e) => onUpdatePreferences({ silentSosMode: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Ambient Audio Evidence Capture</div>
              <div className="text-[11px] text-[#71717a]">Record a 10-second microphone clip automatically on real SOS</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.evidenceCaptureEnabled !== false}
              onChange={(e) => onUpdatePreferences({ evidenceCaptureEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">App Language / भाषा</div>
              <div className="text-[11px] text-[#71717a]">Switch interface labels between English and Hindi</div>
            </div>
            <select
              value={preferences.language || 'en'}
              onChange={(e) => onUpdatePreferences({ language: e.target.value as 'en' | 'hi' })}
              className="cream-input text-xs w-32 py-1.5"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>

          <div className="p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6] space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#18181b]">Duress PIN &amp; Fake Cancel Protection</div>
                <div className="text-[11px] text-[#71717a]">
                  Require PIN to cancel SOS; Panic PIN fakes cancel while dispatching silent SOS
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(preferences.duressPinEnabled)}
                onChange={(e) => onUpdatePreferences({ duressPinEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
              />
            </div>
            {preferences.duressPinEnabled && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[10px] font-mono text-[#71717a] block">REAL CANCEL PIN</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={preferences.realCancelPin || '1234'}
                    onChange={(e) => onUpdatePreferences({ realCancelPin: e.target.value })}
                    className="cream-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-[#cb4b39] block">PANIC / DURESS PIN</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={preferences.duressPanicPin || '9999'}
                    onChange={(e) => onUpdatePreferences({ duressPanicPin: e.target.value })}
                    className="cream-input text-xs font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6] space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#18181b]">Voice Safe-Word Trigger (&quot;Bachao&quot;)</div>
                <div className="text-[11px] text-[#71717a]">
                  Listen for secret spoken safe-word to trigger SOS hands-free
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(preferences.voiceTriggerEnabled)}
                onChange={(e) => onUpdatePreferences({ voiceTriggerEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
              />
            </div>
            {preferences.voiceTriggerEnabled && (
              <div>
                <label className="text-[10px] font-mono text-[#71717a] block">SAFE-WORD PHRASE</label>
                <input
                  type="text"
                  value={preferences.voiceSafeWord || 'bachao'}
                  onChange={(e) => onUpdatePreferences({ voiceSafeWord: e.target.value })}
                  className="cream-input text-xs font-mono"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Low-Battery &quot;Last Gasp&quot; Auto Alert</div>
              <div className="text-[11px] text-[#71717a]">
                Send last GPS coordinate before battery dies ({preferences.lowBatteryThresholdPercent || 10}%)
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.lowBatteryAlertEnabled !== false}
              onChange={(e) => onUpdatePreferences({ lowBatteryAlertEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Stealth Camera Photo Evidence</div>
              <div className="text-[11px] text-[#71717a]">Capture 1 silent photo snapshot when real SOS confirms</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences.photoEvidenceEnabled)}
              onChange={(e) => onUpdatePreferences({ photoEvidenceEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Night Flashlight Strobe &amp; Whistle</div>
              <div className="text-[11px] text-[#71717a]">Flash camera torch / screen strobe and loud whistle on SOS</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences.strobeFlashEnabled || preferences.whistleAlarmEnabled)}
              onChange={(e) =>
                onUpdatePreferences({
                  strobeFlashEnabled: e.target.checked,
                  whistleAlarmEnabled: e.target.checked,
                })
              }
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Automated Emergency Voice Call (Twilio)</div>
              <div className="text-[11px] text-[#71717a]">Place an automated spoken phone call to primary guardians on SOS</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences.voiceCallEnabled)}
              onChange={(e) => onUpdatePreferences({ voiceCallEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Earbuds / Headset Triple-Tap SOS</div>
              <div className="text-[11px] text-[#71717a]">Press play/pause 3 times on Bluetooth/wired earphones to trigger SOS</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences.earbudsTriggerEnabled)}
              onChange={(e) => onUpdatePreferences({ earbudsTriggerEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">AI Distress Scream / Audio Anomaly Detector</div>
              <div className="text-[11px] text-[#71717a]">Detect sustained high-energy vocal distress spikes in background</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences.screamDetectionEnabled)}
              onChange={(e) => onUpdatePreferences({ screamDetectionEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">Keep Screen Awake During SOS / Journey (Wake Lock)</div>
              <div className="text-[11px] text-[#71717a]">Prevent display auto-sleep while protection tracking is active</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.wakeLockEnabled !== false}
              onChange={(e) => onUpdatePreferences({ wakeLockEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Primary Guardian Designation */}
      <div className="cream-card p-6">
        <h2 className="text-base font-bold text-[#18181b] mb-1">Designated Primary Guardian</h2>
        <p className="text-xs text-[#71717a] mb-4">
          The first emergency contact dialed when pressing "Call Guardian".
        </p>

        {contacts.length === 0 ? (
          <p className="text-xs text-[#71717a]">No contacts configured yet.</p>
        ) : (
          <select
            value={contacts.find((c) => c.isPrimary)?.id || ''}
            onChange={(e) => {
              const selectedId = e.target.value;
              const contact = contacts.find((c) => c.id === selectedId);
              if (contact) {
                storageService.updateContact({ ...contact, isPrimary: true });
                onRefreshAll();
              }
            }}
            className="cream-input bg-white cursor-pointer text-xs"
          >
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.relationship}) — {c.phone}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Intelligent Coordination & Safety Journey Preferences */}
      <div className="cream-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-[#cb4b39]" />
          <h2 className="text-base font-bold text-[#18181b]">
            Intelligent Coordination &amp; Safety Journey
          </h2>
        </div>
        <p className="text-xs text-[#71717a]">
          Configure automatic tier escalation wait windows and default check-in intervals for
          personalized safety journeys.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="escalation-interval-select"
              className="text-xs font-semibold text-[#18181b] block mb-1.5"
            >
              Auto-Escalation Timeout Window
            </label>
            <select
              id="escalation-interval-select"
              value={preferences.escalationIntervalSeconds || 60}
              onChange={(e) =>
                onUpdatePreferences({ escalationIntervalSeconds: Number(e.target.value) })
              }
              className="cream-input bg-white cursor-pointer"
            >
              <option value={30}>30 seconds (Rapid Escalation)</option>
              <option value={60}>60 seconds (Recommended)</option>
              <option value={90}>90 seconds</option>
              <option value={120}>120 seconds</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="journey-checkin-select"
              className="text-xs font-semibold text-[#18181b] block mb-1.5"
            >
              Default Safety Journey Check-In Interval
            </label>
            <select
              id="journey-checkin-select"
              value={preferences.journeyCheckInIntervalMinutes || 15}
              onChange={(e) =>
                onUpdatePreferences({ journeyCheckInIntervalMinutes: Number(e.target.value) })
              }
              className="cream-input bg-white cursor-pointer"
            >
              <option value={5}>Every 5 minutes</option>
              <option value={10}>Every 10 minutes</option>
              <option value={15}>Every 15 minutes (Recommended)</option>
              <option value={30}>Every 30 minutes</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#f3e8e6]">
          <div className="flex items-center justify-between p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
            <div>
              <div className="text-xs font-bold text-[#18181b]">
                Auto-Transfer &amp; Re-Alert Backup Family Members
              </div>
              <div className="text-[11px] text-[#71717a]">
                If Tier 1 guardian misses alert, re-send urgent SMS &amp; Telegram to Tier 2/3 family members after timeout
              </div>
            </div>
            <input
              type="checkbox"
              aria-label="Toggle Auto-Transfer Backup Family Members"
              checked={preferences.autoEscalateSmsRetry !== false}
              onChange={(e) => onUpdatePreferences({ autoEscalateSmsRetry: e.target.checked })}
              className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
            />
          </div>

          <div className="p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6] space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#18181b]">
                  Auto-Escalate to Toll-Free Police / Helpline (112 / 1091)
                </div>
                <div className="text-[11px] text-[#71717a]">
                  If NO family member responds by Tier 3 timeout, automatically SMS &amp; dial Toll-Free emergency helpline
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Toggle Auto-Escalate Toll-Free Helpline"
                checked={Boolean(preferences.autoEscalateTollFreeEnabled)}
                onChange={(e) =>
                  onUpdatePreferences({ autoEscalateTollFreeEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#cb4b39] cursor-pointer"
              />
            </div>

            {preferences.autoEscalateTollFreeEnabled && (
              <div>
                <label className="text-[10px] font-mono text-[#71717a] block mb-1">
                  TOLL-FREE FALLBACK NUMBER
                </label>
                <select
                  value={preferences.tollFreeEmergencyNumber || '112'}
                  onChange={(e) =>
                    onUpdatePreferences({ tollFreeEmergencyNumber: e.target.value })
                  }
                  className="cream-input bg-white text-xs py-1.5"
                >
                  <option value="112">112 — National Emergency Police / ERSS</option>
                  <option value="1091">1091 — National Women Helpline</option>
                  <option value="1090">1090 — Women Power Line</option>
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Device Capabilities Diagnostics */}
      <div className="cream-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Info className="w-4 h-4 text-[#cb4b39]" />
          <h2 className="text-base font-bold text-[#18181b]">Device Diagnostics &amp; Capabilities</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 bg-[#faf8f5] rounded-[10px] border border-[#f3e8e6]">
            <span className="text-[10px] text-[#71717a] block uppercase">Accelerometer</span>
            <span className={hasMotion ? 'text-[#cb4b39] font-bold' : 'text-[#71717a]'}>
              {hasMotion ? 'DETECTED' : 'UNSUPPORTED'}
            </span>
          </div>

          <div className="p-3 bg-[#faf8f5] rounded-[10px] border border-[#f3e8e6]">
            <span className="text-[10px] text-[#71717a] block uppercase">Geolocation GPS</span>
            <span className={hasGeo ? 'text-[#cb4b39] font-bold' : 'text-[#71717a]'}>
              {hasGeo ? 'AVAILABLE' : 'UNAVAILABLE'}
            </span>
          </div>

          <div className="p-3 bg-[#faf8f5] rounded-[10px] border border-[#f3e8e6]">
            <span className="text-[10px] text-[#71717a] block uppercase">Haptic Vibration</span>
            <span className={hasVibrate ? 'text-[#cb4b39] font-bold' : 'text-[#71717a]'}>
              {hasVibrate ? 'SUPPORTED' : 'OFF / NO MOTOR'}
            </span>
          </div>

          <div className="p-3 bg-[#faf8f5] rounded-[10px] border border-[#f3e8e6]">
            <span className="text-[10px] text-[#71717a] block uppercase">Web Audio Siren</span>
            <span className={hasAudio ? 'text-[#cb4b39] font-bold' : 'text-[#71717a]'}>
              {hasAudio ? 'ONLINE' : 'UNAVAILABLE'}
            </span>
          </div>
        </div>
      </div>

      {/* Danger Zone / Data Management */}
      <div className="cream-card p-6 border-red-200">
        <div className="flex items-center gap-2 mb-2 text-[#cb4b39]">
          <Database className="w-4 h-4" />
          <h2 className="text-base font-bold text-[#18181b]">Data Storage &amp; Privacy Controls</h2>
        </div>
        <p className="text-xs text-[#71717a] mb-4">
          All data is stored purely client-side on this device. You can download an encrypted offline backup or completely purge your device record.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleExportAll}
            className="cream-btn-secondary text-xs py-2.5 px-4"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Full Data Backup (JSON)</span>
          </button>

          <button
            onClick={handleClearAllData}
            className="cream-btn-secondary text-xs py-2.5 px-4 text-[#cb4b39] hover:bg-[#fcedeb] border-[#f3e8e6]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Purge All Local Data &amp; Reset</span>
          </button>

          <button
            type="button"
            onClick={() => {
              try {
                localStorage.removeItem('safeher_onboarding_seen');
              } catch {
                // ignore storage errors
              }
              onOpenOnboarding?.();
            }}
            className="cream-btn-secondary text-xs py-2.5 px-4"
          >
            <Shield className="w-3.5 h-3.5 text-[#cb4b39]" />
            <span>Review Safety Notice &amp; Instructions</span>
          </button>
        </div>
      </div>
    </div>
  );
};
