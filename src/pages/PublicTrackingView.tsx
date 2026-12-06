import React, { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, PhoneCall, Navigation, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { LeafletMap } from '../components/LeafletMap';
import { Badge } from '../components/Badge';
import { emergencyService } from '../services/emergency';

interface PublicTrackingViewProps {
  trackingSessionId?: string | null;
  alertId?: string | null;
  relayBaseUrl?: string;
}

interface RemoteSessionData {
  sessionId?: string;
  senderName?: string;
  active?: boolean;
  updatedAt?: string;
  currentLocation?: {
    latitude: number;
    longitude: number;
    accuracy: number | null;
    timestamp: string;
  } | null;
  breadcrumbs?: Array<{ latitude: number; longitude: number }>;
}

interface RemoteAlertData {
  alertId: string;
  senderName: string;
  message: string;
  createdAt: string;
  responses: Array<{
    id: string;
    guardianName: string;
    action: string;
    note: string;
    respondedAt: string;
  }>;
}

export const PublicTrackingView: React.FC<PublicTrackingViewProps> = ({
  trackingSessionId,
  alertId,
  relayBaseUrl,
}) => {
  const [tracking, setTracking] = useState<RemoteSessionData | null>(null);
  const [alertData, setAlertData] = useState<RemoteAlertData | null>(null);
  const [guardianName, setGuardianName] = useState('');
  const [note, setNote] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apiBase = (relayBaseUrl || '').replace(/\/api\/emergency-relay\/?$/, '').replace(/\/+$/, '');

  const fetchLiveState = useCallback(async () => {
    try {
      if (alertId) {
        const res = await fetch(`${apiBase}/api/respond/${encodeURIComponent(alertId)}`);
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.error || 'SOS session not found.');
          return;
        }
        setAlertData(json.alert);
        if (json.tracking) setTracking(json.tracking);
        setError(null);
        return;
      }

      if (trackingSessionId) {
        const res = await fetch(`${apiBase}/api/tracking/${encodeURIComponent(trackingSessionId)}`);
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.error || 'Tracking session not found.');
          return;
        }
        setTracking(json.session);
        setError(null);
      }
    } catch {
      setError('Unable to reach SafeHer live tracking server.');
    }
  }, [alertId, trackingSessionId, apiBase]);

  useEffect(() => {
    void fetchLiveState();
    const timer = window.setInterval(() => {
      void fetchLiveState();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [fetchLiveState]);

  const submitResponse = async (action: 'coming' | 'call_me' | 'need_more_help') => {
    if (!alertId) return;
    try {
      const res = await fetch(`${apiBase}/api/respond/${encodeURIComponent(alertId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guardianName: guardianName.trim() || 'Guardian',
          action,
          note: note.trim(),
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setStatusMessage(`Response "${action.replace('_', ' ')}" sent to ${alertData?.senderName || 'user'}.`);
        setAlertData(json.alert);
      } else {
        setError(json.error || 'Failed to record response.');
      }
    } catch {
      setError('Network error while sending guardian response.');
    }
  };

  const lat = tracking?.currentLocation?.latitude ?? null;
  const lng = tracking?.currentLocation?.longitude ?? null;
  const acc = tracking?.currentLocation?.accuracy ?? null;

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#18181b] p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="cream-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="cream-icon-container">
              <ShieldAlert className="w-6 h-6 text-[#cb4b39]" />
            </div>
            <div>
              <Badge>LIVE GUARDIAN TRACKING</Badge>
              <h1 className="text-xl font-bold mt-1">
                {alertData?.senderName || tracking?.senderName || 'SafeHer SOS'}
              </h1>
              <p className="text-xs text-[#71717a] font-mono">
                Auto-refreshing every 5 seconds
              </p>
            </div>
          </div>

          <button onClick={fetchLiveState} className="cream-btn-secondary text-xs py-2 px-3">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Now</span>
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-[14px] bg-[#fcedeb] border border-[#cb4b39]/30 text-xs text-[#cb4b39] font-mono">
            {error}
          </div>
        )}

        {alertData?.message && (
          <div className="cream-card p-5 space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase text-[#cb4b39]">
              SOS Message Payload
            </span>
            <p className="text-xs font-mono text-[#18181b] bg-[#faf8f5] p-3 rounded-[10px] border border-[#f3e8e6] whitespace-pre-wrap">
              {alertData.message}
            </p>
          </div>
        )}

        {lat !== null && lng !== null && (
          <div className="cream-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-[#cb4b39]" />
                Live Moving Location
              </span>
              <a
                href={emergencyService.buildGoogleMapsUrl(lat, lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-[#cb4b39] hover:underline"
              >
                Open in Google Maps
              </a>
            </div>
            <LeafletMap
              latitude={lat}
              longitude={lng}
              accuracy={acc}
              breadcrumbs={tracking?.breadcrumbs || []}
              className="h-80 w-full rounded-[14px]"
            />
            {tracking?.updatedAt && (
              <p className="text-[11px] font-mono text-[#71717a] flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Last updated: {new Date(tracking.updatedAt).toLocaleString()}
              </p>
            )}
          </div>
        )}

        {alertId && (
          <div className="cream-card p-6 space-y-4">
            <h2 className="text-base font-bold">Two-Way Guardian Response</h2>
            {statusMessage && (
              <div className="p-3 rounded-[10px] bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{statusMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Your Name (e.g. Mummy / Papa)"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="cream-input text-xs"
              />
              <input
                type="text"
                placeholder="Optional note (e.g. Reaching in 10 mins)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="cream-input text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                onClick={() => submitResponse('coming')}
                className="cream-btn-primary text-xs py-2.5 justify-center"
              >
                I Am On My Way
              </button>
              <button
                onClick={() => submitResponse('call_me')}
                className="cream-btn-secondary text-xs py-2.5 justify-center"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>I Am Calling</span>
              </button>
              <button
                onClick={() => submitResponse('need_more_help')}
                className="cream-btn-secondary text-xs py-2.5 justify-center text-[#cb4b39]"
              >
                Need Police / Backup
              </button>
            </div>

            {alertData && alertData.responses.length > 0 && (
              <div className="pt-3 border-t border-[#f3e8e6] space-y-2">
                <span className="text-[11px] font-mono uppercase text-[#71717a]">
                  Recorded Guardian Responses
                </span>
                {alertData.responses.map((resp) => (
                  <div
                    key={resp.id}
                    className="p-2.5 rounded-[10px] bg-[#faf8f5] border border-[#f3e8e6] text-xs flex items-center justify-between"
                  >
                    <div>
                      <strong>{resp.guardianName}</strong> — {resp.action.replace('_', ' ')}
                      {resp.note ? ` (${resp.note})` : ''}
                    </div>
                    <span className="text-[10px] font-mono text-[#71717a]">
                      {new Date(resp.respondedAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
