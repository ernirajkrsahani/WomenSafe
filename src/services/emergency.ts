// SafeHer Emergency Actions, URL Builders & Hardware Integrations
import { EmergencyContact, LocationData } from '../types';
import { nativeBridge, isNativePlatform } from './nativeBridge';

export interface RelayDispatchResult {
  ok: boolean;
  provider?: string;
  whatsappSent?: number;
  voiceCallCount?: number;
  sentCount?: number;
  referenceId?: string;
  trackingSessionId?: string;
  alertId?: string;
  error?: string;
}

export const emergencyService = {
  // Generate valid Google Maps URL from coordinates
  buildGoogleMapsUrl(latitude: number | null, longitude: number | null): string {
    if (latitude === null || longitude === null) {
      return '';
    }
    return `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  },

  // Interpolate message template with live location
  formatEmergencyMessage(
    template: string,
    latitude: number | null,
    longitude: number | null,
    accuracy: number | null
  ): string {
    let locationString: string;
    if (latitude !== null && longitude !== null) {
      const mapsUrl = this.buildGoogleMapsUrl(latitude, longitude);
      const accStr = accuracy ? ` (Accuracy: ~${Math.round(accuracy)}m)` : '';
      locationString = `${mapsUrl}${accStr}`;
    } else {
      locationString = '[Live Location Unavailable - Emergency Triggered from SafeHer Web]';
    }

    if (template.includes('{LOCATION}')) {
      return template.replace('{LOCATION}', locationString);
    }
    return `${template}\n\nLocation: ${locationString}`;
  },

  // Build SMS link supporting Android and iOS formats
  buildSmsUrl(phones: string[], message: string): string {
    const cleanNumbers = phones
      .map(p => p.replace(/[^\d+]/g, ''))
      .filter(Boolean);

    const isApple = typeof navigator !== 'undefined' && 
      /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent);

    const encodedMessage = encodeURIComponent(message);
    const separator = isApple ? '&' : '?';

    if (cleanNumbers.length === 0) {
      return `sms:${separator}body=${encodedMessage}`;
    }

    // iOS and Android multi-recipient separator
    const numberList = cleanNumbers.join(isApple ? ',' : ';');
    return `sms:${numberList}${separator}body=${encodedMessage}`;
  },

  // Build direct Phone Call tel: link
  buildCallUrl(phone: string): string {
    const cleanNumber = phone.replace(/[^\d+]/g, '');
    return `tel:${cleanNumber}`;
  },

  // Share via Web Share API
  async shareAlert(message: string, url?: string): Promise<{ success: boolean; method: 'native' | 'clipboard' }> {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'SafeHer SOS Emergency Alert',
          text: message,
          url: url || undefined,
        });
        return { success: true, method: 'native' };
      } catch (err: unknown) {
        // User cancelled or share failed, fallback to clipboard
        if (err instanceof Error && err.name === 'AbortError') {
          return { success: false, method: 'native' };
        }
      }
    }

    // Clipboard fallback
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(message);
        return { success: true, method: 'clipboard' };
      }
    } catch {
      // Ignored
    }

    return { success: false, method: 'clipboard' };
  },

  // Hardware Vibration Pattern (Capacitor Haptics on Android, Web Vibration fallback)
  triggerVibration(pattern: number[] = [400, 150, 400, 150, 800]): boolean {
    void nativeBridge.vibrate(pattern);
    return (
      isNativePlatform() ||
      (typeof navigator !== 'undefined' && 'vibrate' in navigator)
    );
  },

  resolveRelayEndpoint(customUrl?: string): string | null {
    const trimmed = customUrl?.trim();
    if (trimmed) return trimmed;

    const envEndpoint = import.meta.env?.VITE_BACKEND_ALERT_ENDPOINT;
    if (typeof envEndpoint === 'string' && envEndpoint.trim()) {
      return envEndpoint.trim();
    }

    // In web browser dev/same-origin deployment, use /api/emergency-relay
    if (!isNativePlatform() && typeof window !== 'undefined') {
      return '/api/emergency-relay';
    }

    return null;
  },

  async dispatchBackendRelay(params: {
    endpoint?: string | null;
    alertId?: string;
    senderName?: string;
    message: string;
    recipients: Pick<EmergencyContact, 'name' | 'phone' | 'isPrimary'>[];
    location: Pick<LocationData, 'latitude' | 'longitude' | 'accuracy' | 'mapUrl'>;
    isTest?: boolean;
    voiceCall?: boolean;
  }): Promise<RelayDispatchResult> {
    const targetUrl = params.endpoint || this.resolveRelayEndpoint();
    if (!targetUrl) {
      return {
        ok: false,
        error: 'No emergency relay server URL configured. Add one in Settings or .env.',
      };
    }

    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alertId: params.alertId,
          senderName: params.senderName,
          message: params.message,
          recipients: params.recipients,
          location: {
            latitude: params.location.latitude,
            longitude: params.location.longitude,
            accuracy: params.location.accuracy,
            mapUrl: params.location.mapUrl,
          },
          isTest: Boolean(params.isTest),
          voiceCall: Boolean(params.voiceCall),
          timestamp: new Date().toISOString(),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as Partial<RelayDispatchResult>;
      if (response.ok && data.ok !== false) {
        return {
          ok: true,
          provider: data.provider || 'relay',
          whatsappSent: data.whatsappSent || 0,
          voiceCallCount: data.voiceCallCount || 0,
          sentCount: data.sentCount ?? params.recipients.length,
          referenceId: data.referenceId,
          trackingSessionId: data.trackingSessionId,
          alertId: data.alertId,
        };
      }

      return {
        ok: false,
        provider: data.provider,
        trackingSessionId: data.trackingSessionId,
        alertId: data.alertId,
        error: data.error || `Relay server responded with status ${response.status}`,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to reach relay server.',
      };
    }
  },

  async pushTrackingUpdate(
    relayEndpoint: string | null,
    sessionId: string,
    coords: { latitude: number; longitude: number; accuracy: number | null }
  ): Promise<void> {
    if (!relayEndpoint || !sessionId) return;
    const base = relayEndpoint.replace(/\/api\/emergency-relay\/?$/, '').replace(/\/+$/, '');
    try {
      await fetch(`${base}/api/tracking/${encodeURIComponent(sessionId)}/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(coords),
      });
    } catch {
      // Ignore transient network errors during live breadcrumb updates
    }
  },

  async uploadAudioEvidence(
    relayEndpoint: string | null,
    alertId: string,
    evidence: { dataUrl: string; mimeType: string; sizeBytes: number; durationSeconds: number }
  ): Promise<void> {
    if (!relayEndpoint || !alertId) return;
    const base = relayEndpoint.replace(/\/api\/emergency-relay\/?$/, '').replace(/\/+$/, '');
    try {
      await fetch(`${base}/api/evidence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId, ...evidence }),
      });
    } catch {
      // Local alert copy remains saved even if server upload fails
    }
  },

  // Synthesize alarm sound using Web Audio API (no external asset download needed)
  playAudioBeacon(durationSeconds = 2): () => void {
    if (typeof window === 'undefined') return () => {};

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return () => {};

      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
      osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.3); // High pitch siren sweep
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.6);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + durationSeconds);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + durationSeconds);

      return () => {
        try {
          osc.stop();
          ctx.close();
        } catch {
          // Ignore
        }
      };
    } catch {
      return () => {};
    }
  },

  // High-frequency crowd-attention distress whistle (2400Hz <-> 3200Hz sweep)
  playDistressWhistle(durationSeconds = 4): () => void {
    if (typeof window === 'undefined') return () => {};
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return () => {};

      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2600, ctx.currentTime);

      for (let t = 0; t < durationSeconds; t += 0.4) {
        osc.frequency.setValueAtTime(t % 0.8 < 0.4 ? 3200 : 2400, ctx.currentTime + t);
      }

      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.02, ctx.currentTime + durationSeconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationSeconds);

      return () => {
        try {
          osc.stop();
          ctx.close();
        } catch {
          // Ignore
        }
      };
    } catch {
      return () => {};
    }
  },

  // Hardware camera torch strobe (Capacitor Android CameraManager first, Web MediaStream fallback)
  async startTorchStrobe(durationSeconds = 6): Promise<() => void> {
    if (isNativePlatform()) {
      const nativeStarted = await nativeBridge.startTorchStrobe(durationSeconds);
      if (nativeStarted) {
        return () => {
          void nativeBridge.stopTorchStrobe();
        };
      }
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return () => {};
    }

    let stream: MediaStream | null = null;
    let intervalId: number | null = null;
    let timeoutId: number | null = null;
    let active = true;

    const cleanup = () => {
      active = false;
      if (intervalId) window.clearInterval(intervalId);
      if (timeoutId) window.clearTimeout(timeoutId);
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
    };

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      const track = stream.getVideoTracks()[0];
      const capabilities = track?.getCapabilities?.() as MediaTrackCapabilities & {
        torch?: boolean;
      };

      if (!track || !capabilities?.torch) {
        cleanup();
        return () => {};
      }

      let torchOn = true;
      intervalId = window.setInterval(() => {
        if (!active) return;
        torchOn = !torchOn;
        void track
          .applyConstraints({
            advanced: [{ torch: torchOn } as MediaTrackConstraintSet],
          })
          .catch(() => {});
      }, 250);

      timeoutId = window.setTimeout(cleanup, durationSeconds * 1000);
      return cleanup;
    } catch {
      cleanup();
      return () => {};
    }
  },
};
