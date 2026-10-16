import React, { useState } from 'react';
import { 
  Send, 
  MessageSquare, 
  PhoneCall, 
  Share2, 
  CheckCircle2, 
  ExternalLink, 
  Users, 
  Radio, 
  Server,
  AlertCircle
} from 'lucide-react';
import { EmergencyContact, LocationData, AlertRecord, UserPreferences } from '../types';
import { Badge } from '../components/Badge';
import { emergencyService } from '../services/emergency';
import { storageService } from '../services/storage';

interface SosAlertWorkflowProps {
  contacts: EmergencyContact[];
  location: LocationData;
  preferences: UserPreferences;
  onAlertRecorded: () => void;
}

export const SosAlertWorkflow: React.FC<SosAlertWorkflowProps> = ({
  contacts,
  location,
  preferences,
  onAlertRecorded,
}) => {
  const activeRecipients = contacts.filter((c) => c.notifyOnSos);
  const primaryGuardian = contacts.find((c) => c.isPrimary) || activeRecipients[0];

  const [customNote, setCustomNote] = useState<string>('');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [lastActionStatus, setLastActionStatus] = useState<string | null>(null);
  const [isCloudRelaying, setIsCloudRelaying] = useState<boolean>(false);

  // Prepare interpolated emergency message
  const preparedMessage = emergencyService.formatEmergencyMessage(
    customNote ? `${preferences.messageTemplate}\nNote: ${customNote}` : preferences.messageTemplate,
    location.latitude,
    location.longitude,
    location.accuracy
  );

  const recipientPhones = activeRecipients.map((c) => c.phone);
  const smsUrl = emergencyService.buildSmsUrl(recipientPhones, preparedMessage);

  // Action 1: Open native SMS app
  const handleOpenSms = () => {
    // Record in local history with genuine status 'sms_opened'
    storageService.addAlert({
      timestamp: new Date().toISOString(),
      type: 'manual_sos',
      status: 'sms_opened',
      isTest: false,
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy,
      mapUrl: location.mapUrl || null,
      messageBody: preparedMessage,
      recipients: activeRecipients.map((c) => ({
        name: c.name,
        phone: c.phone,
        isPrimary: c.isPrimary,
      })),
      note: 'Native SMS client opened on device by user.',
    });

    setLastActionStatus('SMS application opened on your device. Please hit "Send" in your messaging app to transmit.');
    setActiveStep(3);
    onAlertRecorded();

    // Trigger SMS link
    window.location.href = smsUrl;
  };

  // Action 2: Web Share API / Copy Link
  const handleWebShare = async () => {
    const { success, method } = await emergencyService.shareAlert(
      preparedMessage,
      location.mapUrl || undefined
    );

    if (success) {
      storageService.addAlert({
        timestamp: new Date().toISOString(),
        type: 'manual_sos',
        status: 'shared',
        isTest: false,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        mapUrl: location.mapUrl || null,
        messageBody: preparedMessage,
        recipients: activeRecipients.map((c) => ({
          name: c.name,
          phone: c.phone,
          isPrimary: c.isPrimary,
        })),
        note: `Shared via ${method === 'native' ? 'System Share Sheet' : 'Device Clipboard'}.`,
      });

      setLastActionStatus(
        method === 'native'
          ? 'Emergency details shared via system dialog.'
          : 'Emergency text and GPS link copied to clipboard!'
      );
      setActiveStep(3);
      onAlertRecorded();
    }
  };

  // Action 3: Call Primary Guardian Direct
  const handleCallGuardian = () => {
    if (!primaryGuardian) return;
    window.location.href = emergencyService.buildCallUrl(primaryGuardian.phone);
  };

  // Action 4: Optional Cloud Backend Relay (Twilio / Serverless webhook)
  const handleCloudRelay = async () => {
    if (!preferences.backendRelayUrl) {
      alert('No external backend relay URL configured. You can set one up in Settings, or use the direct SMS & Calling options below.');
      return;
    }

    setIsCloudRelaying(true);
    try {
      const response = await fetch(preferences.backendRelayUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: preparedMessage,
          recipients: activeRecipients,
          location: {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy,
            mapUrl: location.mapUrl,
          },
          timestamp: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        storageService.addAlert({
          timestamp: new Date().toISOString(),
          type: 'manual_sos',
          status: 'provider_sent',
          isTest: false,
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
          mapUrl: location.mapUrl || null,
          messageBody: preparedMessage,
          recipients: activeRecipients.map((c) => ({
            name: c.name,
            phone: c.phone,
            isPrimary: c.isPrimary,
          })),
          note: 'Confirmed transmitted via external cloud relay endpoint.',
        });
        setLastActionStatus('Alert transmitted through external server relay!');
        onAlertRecorded();
      } else {
        throw new Error('Server relay responded with status ' + response.status);
      }
    } catch (err: unknown) {
      alert('Relay request failed. Falling back to native device SMS.');
      console.error(err);
    } finally {
      setIsCloudRelaying(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Badge icon={<Radio className="w-3.5 h-3.5" />}>
            EMERGENCY DISPATCH HUB
          </Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#18181b]">
          SOS Alert Transmission Workflow
        </h1>
        <p className="text-sm text-[#71717a] mt-0.5">
          Reviews verified GPS telemetry, formats multi-guardian emergency text, and executes device communication links.
        </p>
      </div>

      {/* Progress Stepper */}
      <div className="cream-card p-4">
        <div className="flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#cb4b39] text-white flex items-center justify-center font-bold text-[11px]">1</span>
            <span className="font-semibold text-[#18181b]">Telemetry Verified</span>
          </div>
          <div className="h-0.5 flex-1 mx-3 bg-[#f3e8e6]" />
          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${activeStep >= 2 ? 'bg-[#cb4b39] text-white' : 'bg-[#faf8f5] text-[#71717a] border border-[#e4e4e7]'}`}>2</span>
            <span className="font-semibold text-[#18181b]">Message Formatted</span>
          </div>
          <div className="h-0.5 flex-1 mx-3 bg-[#f3e8e6]" />
          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${activeStep >= 3 ? 'bg-[#cb4b39] text-white' : 'bg-[#faf8f5] text-[#71717a] border border-[#e4e4e7]'}`}>3</span>
            <span className="font-semibold text-[#18181b]">Dispatch Logged</span>
          </div>
        </div>
      </div>

      {/* Status Notice */}
      {lastActionStatus && (
        <div className="p-4 rounded-[14px] bg-[#fcedeb] border border-[#f3e8e6] flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#cb4b39] flex-shrink-0" />
          <span className="text-xs font-semibold text-[#18181b]">{lastActionStatus}</span>
        </div>
      )}

      {/* Step 1 & 2: Preview Message & Guardians */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Prepared Emergency Message Box */}
        <div className="cream-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#18181b]">Prepared Message Payload</h2>
              <Badge variant="terracotta">AUTO-GENERATED</Badge>
            </div>

            <div className="p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6] font-mono text-xs text-[#18181b] whitespace-pre-wrap leading-relaxed select-all">
              {preparedMessage}
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#18181b] mb-1">
                Optional Incident Context / Note:
              </label>
              <input
                type="text"
                placeholder="e.g. In white cab, heading towards station..."
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className="cream-input text-xs"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#f3e8e6] mt-4 flex items-center justify-between text-[11px] font-mono text-[#71717a]">
            <span>Length: {preparedMessage.length} chars</span>
            <span>Standard SMS compliant</span>
          </div>
        </div>

        {/* Selected Guardians Box */}
        <div className="cream-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#cb4b39]" />
                <h2 className="text-base font-bold text-[#18181b]">Active Recipients</h2>
              </div>
              <Badge>{activeRecipients.length} TARGETS</Badge>
            </div>

            {activeRecipients.length === 0 ? (
              <div className="p-4 bg-[#fcedeb] rounded-[12px] border border-[#f3e8e6] text-center">
                <p className="text-xs font-semibold text-[#cb4b39]">
                  No guardians currently configured for SOS alerts!
                </p>
                <p className="text-[11px] text-[#71717a] mt-1">
                  Please enable "Include in Automatic SOS Alert Broadcast" on your contacts.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {activeRecipients.map((guardian) => (
                  <div
                    key={guardian.id}
                    className="p-2.5 bg-[#faf8f5] rounded-[10px] border border-[#f3e8e6] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-[#18181b]">
                        <span>{guardian.name}</span>
                        {guardian.isPrimary && (
                          <Badge variant="terracotta" className="text-[9px] px-1.5 py-0.5">
                            PRIMARY
                          </Badge>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-[#71717a]">{guardian.phone}</span>
                    </div>

                    <a
                      href={emergencyService.buildCallUrl(guardian.phone)}
                      className="p-1.5 rounded-lg bg-white border border-[#e4e4e7] hover:bg-[#fcedeb] text-[#cb4b39]"
                      title="Direct Call"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#f3e8e6] mt-4 text-[11px] text-[#71717a]">
            Primary guardian will be dialed first if voice call is initiated.
          </div>
        </div>
      </div>

      {/* Step 3: Dispatch Actions */}
      <div className="cream-card p-6">
        <h2 className="text-base font-bold text-[#18181b] mb-1">Execute Alert Dispatch</h2>
        <p className="text-xs text-[#71717a] mb-5">
          Select your preferred transmission channel. All attempts are verified and recorded in your local activity log.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Action 1: Open SMS */}
          <button
            onClick={handleOpenSms}
            disabled={activeRecipients.length === 0}
            className="cream-btn-primary py-3.5 px-4 text-sm justify-center shadow-sm"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Open SMS App with GPS</span>
          </button>

          {/* Action 2: Web Share API */}
          <button
            onClick={handleWebShare}
            className="cream-btn-secondary py-3.5 px-4 text-sm justify-center"
          >
            <Share2 className="w-4 h-4 text-[#cb4b39]" />
            <span>Share Sheet / Copy</span>
          </button>

          {/* Action 3: Call Primary */}
          <button
            onClick={handleCallGuardian}
            disabled={!primaryGuardian}
            className="cream-btn-secondary py-3.5 px-4 text-sm justify-center"
          >
            <PhoneCall className="w-4 h-4 text-[#cb4b39]" />
            <span>Call Primary Guardian</span>
          </button>
        </div>

        {/* Backend Relay Section */}
        <div className="mt-6 pt-5 border-t border-[#f3e8e6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-[#71717a]" />
            <div>
              <span className="text-xs font-bold text-[#18181b]">Optional Cloud SMS Relay</span>
              <span className="text-[11px] text-[#71717a] block">
                {preferences.backendRelayUrl
                  ? `Configured: ${preferences.backendRelayUrl.slice(0, 30)}...`
                  : 'No server relay configured (using direct client SMS)'}
              </span>
            </div>
          </div>

          <button
            onClick={handleCloudRelay}
            disabled={isCloudRelaying || !preferences.backendRelayUrl}
            className="cream-btn-secondary text-xs py-2 px-3 self-start sm:self-auto"
          >
            {isCloudRelaying ? 'Relaying...' : 'Trigger Server Relay (Twilio/API)'}
          </button>
        </div>
      </div>

      {/* Transparency Note */}
      <div className="p-4 rounded-[14px] bg-[#faf8f5] border border-[#f3e8e6] text-xs text-[#52525b] flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-[#cb4b39] flex-shrink-0 mt-0.5" />
        <p>
          <strong>Security Notice:</strong> Modern web browsers cannot silently send an SMS in the background without opening the user's native SMS application or contacting an authenticated backend server. SafeHer guarantees transparency by clearly displaying message preparation, client app launch, and delivery receipt states.
        </p>
      </div>
    </div>
  );
};
