// SafeHer Cross-Platform Native Bridge (Web + Capacitor Android)
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';

interface SafeHerNativePlugin {
  startProtectionService: () => Promise<{ started: boolean }>;
  stopProtectionService: () => Promise<{ stopped: boolean }>;
  syncBackgroundConfig: (options: {
    shakeEnabled?: boolean;
    shakeSensitivity?: number;
    senderName?: string;
    messageTemplate?: string;
    relayEndpoint?: string;
    contacts?: Array<{ name: string; phone: string }>;
    lastLat?: number;
    lastLng?: number;
    escalationIntervalSeconds?: number;
    autoEscalateSmsRetry?: boolean;
    autoEscalateTollFreeEnabled?: boolean;
    tollFreeEmergencyNumber?: string;
  }) => Promise<{ synced: boolean }>;
  placeDirectCall: (options: { phone: string }) => Promise<{ placed: boolean; directCall?: boolean }>;
  ensureMediaPermissions: () => Promise<{ granted: boolean }>;
  requestCoreSafetyPermissions: () => Promise<{
    granted: boolean;
    smsGranted?: boolean;
    mediaGranted?: boolean;
  }>;
  requestIgnoreBatteryOptimization: () => Promise<{ ignoring?: boolean; prompted?: boolean }>;
  startTorchStrobe: (options: { durationSeconds: number }) => Promise<{ started: boolean }>;
  stopTorchStrobe: () => Promise<{ stopped: boolean }>;
  sendDirectSms: (options: {
    phones: string[];
    message: string;
  }) => Promise<{ ok: boolean; sentCount: number }>;
}

const SafeHerNative = registerPlugin<SafeHerNativePlugin>('SafeHerNative');

export const isNativePlatform = (): boolean => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

export const getPlatformName = (): 'android' | 'ios' | 'web' => {
  try {
    const platform = Capacitor.getPlatform();
    if (platform === 'android' || platform === 'ios') return platform;
    return 'web';
  } catch {
    return 'web';
  }
};

export const nativeBridge = {
  isNative: isNativePlatform,
  getPlatform: getPlatformName,

  async ensureLocationPermission(): Promise<'granted' | 'denied' | 'prompt'> {
    if (isNativePlatform()) {
      try {
        const status = await Geolocation.checkPermissions();
        if (status.location === 'granted' || status.coarseLocation === 'granted') {
          return 'granted';
        }
        const req = await Geolocation.requestPermissions();
        if (req.location === 'granted' || req.coarseLocation === 'granted') {
          return 'granted';
        }
        return 'denied';
      } catch {
        return 'prompt';
      }
    }

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      try {
        const res = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
        if (res.state === 'granted') return 'granted';
        if (res.state === 'denied') return 'denied';
      } catch {
        // Ignore unsupported query
      }
    }
    return 'prompt';
  },

  async getCurrentPosition(highAccuracy = true): Promise<{
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: number;
  }> {
    if (isNativePlatform()) {
      await this.ensureLocationPermission();
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: highAccuracy,
        timeout: 12000,
        maximumAge: 5000,
      });
      return {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        timestamp: pos.timestamp,
      };
    }

    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('Geolocation unavailable'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: pos.timestamp,
          }),
        (err) => reject(err),
        {
          enableHighAccuracy: highAccuracy,
          timeout: 12000,
          maximumAge: 5000,
        }
      );
    });
  },

  async watchPosition(
    onSuccess: (coords: {
      latitude: number;
      longitude: number;
      accuracy: number;
      timestamp: number;
    }) => void,
    onError: (err: unknown) => void
  ): Promise<() => void> {
    if (isNativePlatform()) {
      await this.ensureLocationPermission();
      const watchId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 3000,
        },
        (pos, err) => {
          if (err) {
            onError(err);
            return;
          }
          if (pos) {
            onSuccess({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
              timestamp: pos.timestamp,
            });
          }
        }
      );
      return () => {
        void Geolocation.clearWatch({ id: watchId });
      };
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return () => {};
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) =>
        onSuccess({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        }),
      (err) => onError(err),
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 3000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  },

  async vibrate(pattern: number[] = [400, 150, 400, 150, 800]): Promise<boolean> {
    if (isNativePlatform()) {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(pattern);
        }
        // Pulse Capacitor Haptics cleanly across multi-step patterns
        void (async () => {
          for (let i = 0; i < pattern.length; i += 2) {
            const onMs = Math.max(100, pattern[i] || 400);
            const offMs = pattern[i + 1] || 120;
            await Haptics.vibrate({ duration: onMs });
            await Haptics.impact({ style: ImpactStyle.Heavy });
            if (i + 2 < pattern.length) {
              await new Promise((r) => setTimeout(r, onMs + offMs));
            }
          }
        })();
        return true;
      } catch {
        // Fallback to web vibrate below
      }
    }

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        return navigator.vibrate(pattern);
      } catch {
        return false;
      }
    }
    return false;
  },

  async notify(title: string, body: string, id?: number): Promise<void> {
    if (isNativePlatform()) {
      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') {
          await LocalNotifications.requestPermissions();
        }
        await LocalNotifications.schedule({
          notifications: [
            {
              title,
              body,
              id: id ?? Math.floor(Date.now() % 2147483647),
              schedule: { at: new Date(Date.now() + 100) },
            },
          ],
        });
        return;
      } catch {
        // Fallback to web notification
      }
    }

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/icons/icon-192.svg',
      });
    }
  },

  async startBackgroundProtection(): Promise<boolean> {
    if (!isNativePlatform()) return false;
    try {
      const res = await SafeHerNative.startProtectionService();
      return Boolean(res?.started);
    } catch {
      return false;
    }
  },

  async stopBackgroundProtection(): Promise<boolean> {
    if (!isNativePlatform()) return false;
    try {
      const res = await SafeHerNative.stopProtectionService();
      return Boolean(res?.stopped);
    } catch {
      return false;
    }
  },

  async syncBackgroundConfig(options: {
    shakeEnabled?: boolean;
    shakeSensitivity?: number;
    senderName?: string;
    messageTemplate?: string;
    relayEndpoint?: string;
    contacts?: Array<{ name: string; phone: string }>;
    lastLat?: number | null;
    lastLng?: number | null;
    escalationIntervalSeconds?: number;
    autoEscalateSmsRetry?: boolean;
    autoEscalateTollFreeEnabled?: boolean;
    tollFreeEmergencyNumber?: string;
  }): Promise<boolean> {
    if (!isNativePlatform()) return false;
    try {
      const payload = {
        ...options,
        lastLat: options.lastLat ?? undefined,
        lastLng: options.lastLng ?? undefined,
      };
      const res = await SafeHerNative.syncBackgroundConfig(payload);
      return Boolean(res?.synced);
    } catch {
      return false;
    }
  },

  async placeDirectCall(phone: string): Promise<boolean> {
    const clean = phone.replace(/[^\d+]/g, '');
    if (!clean) return false;
    if (isNativePlatform()) {
      try {
        const res = await SafeHerNative.placeDirectCall({ phone: clean });
        return Boolean(res?.placed);
      } catch {
        return false;
      }
    }
    if (typeof window !== 'undefined') {
      window.location.href = `tel:${clean}`;
      return true;
    }
    return false;
  },

  async sendDirectSms(
    phones: string[],
    message: string
  ): Promise<{ ok: boolean; sentCount: number }> {
    if (!isNativePlatform()) return { ok: false, sentCount: 0 };
    try {
      return await SafeHerNative.sendDirectSms({ phones, message });
    } catch {
      return { ok: false, sentCount: 0 };
    }
  },

  async ensureMediaPermissions(): Promise<boolean> {
    if (!isNativePlatform()) return true;
    try {
      const res = await SafeHerNative.ensureMediaPermissions();
      return Boolean(res?.granted);
    } catch {
      return false;
    }
  },

  async requestAllSafetyPermissions(): Promise<{
    coreGranted: boolean;
    notificationsGranted: boolean;
    batteryPrompted: boolean;
  }> {
    if (!isNativePlatform()) {
      const loc = await this.ensureLocationPermission();
      return {
        coreGranted: loc === 'granted',
        notificationsGranted:
          typeof Notification !== 'undefined' ? Notification.permission === 'granted' : false,
        batteryPrompted: false,
      };
    }

    let coreGranted = false;
    let notificationsGranted = false;
    let batteryPrompted = false;

    try {
      const res = await SafeHerNative.requestCoreSafetyPermissions();
      coreGranted = Boolean(res?.granted);
    } catch {
      // Continue remaining prompts
    }

    try {
      const notif = await LocalNotifications.requestPermissions();
      notificationsGranted = notif.display === 'granted';
    } catch {
      // Ignore notification prompt failure
    }

    try {
      await this.startBackgroundProtection();
    } catch {
      // Handled safely inside plugin
    }

    try {
      const bat = await SafeHerNative.requestIgnoreBatteryOptimization();
      batteryPrompted = Boolean(bat?.ignoring || bat?.prompted);
    } catch {
      // Ignore OEM settings errors
    }

    return { coreGranted, notificationsGranted, batteryPrompted };
  },

  async startTorchStrobe(durationSeconds = 6): Promise<boolean> {
    if (!isNativePlatform()) return false;
    try {
      const res = await SafeHerNative.startTorchStrobe({ durationSeconds });
      return Boolean(res?.started);
    } catch {
      return false;
    }
  },

  async stopTorchStrobe(): Promise<void> {
    if (!isNativePlatform()) return;
    try {
      await SafeHerNative.stopTorchStrobe();
    } catch {
      // Ignore cleanup failure
    }
  },
};
