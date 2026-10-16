// SafeHer Emergency Actions, URL Builders & Hardware Integrations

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

  // Hardware Vibration Pattern
  triggerVibration(pattern: number[] = [400, 150, 400, 150, 800]): boolean {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        return navigator.vibrate(pattern);
      } catch {
        return false;
      }
    }
    return false;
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
};
