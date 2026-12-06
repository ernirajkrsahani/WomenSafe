import { useState, useEffect, useRef, useCallback } from 'react';
import { MotionSupportStatus } from '../types';

interface ShakeHookOptions {
  enabled?: boolean;
  sensitivity?: number; // Acceleration magnitude threshold (default ~18)
  cooldownMs?: number; // Cooldown after a shake trigger (default 10000ms)
  onShake: () => void;
}

export function useShake({
  enabled = true,
  sensitivity = 18,
  cooldownMs = 10000,
  onShake,
}: ShakeHookOptions) {
  const [supportStatus, setSupportStatus] = useState<MotionSupportStatus>('checking');
  const [lastShakeTime, setLastShakeTime] = useState<number | null>(null);
  const [currentMagnitude, setCurrentMagnitude] = useState<number>(0);
  const [isListening, setIsListening] = useState<boolean>(false);

  const lastShakeRef = useRef<number>(0);
  const firstModerateShakeRef = useRef<number>(0);
  const lastAccRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });
  const onShakeRef = useRef(onShake);
  onShakeRef.current = onShake;

  // Check device motion support
  useEffect(() => {
    if (typeof window === 'undefined') {
      setSupportStatus('unsupported');
      return;
    }

    if (!('DeviceMotionEvent' in window)) {
      setSupportStatus('unsupported');
      return;
    }

    // Check iOS 13+ permission requirement
    const DeviceMotionEventTyped = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DeviceMotionEventTyped.requestPermission === 'function') {
      setSupportStatus('needs_permission');
    } else {
      setSupportStatus('supported');
    }
  }, []);

  // Request iOS permission if needed
  const requestMotionPermission = useCallback(async (): Promise<boolean> => {
    const DeviceMotionEventTyped = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DeviceMotionEventTyped.requestPermission === 'function') {
      try {
        const response = await DeviceMotionEventTyped.requestPermission();
        if (response === 'granted') {
          setSupportStatus('supported');
          return true;
        } else {
          setSupportStatus('permission_denied');
          return false;
        }
      } catch (err) {
        console.error('DeviceMotion permission request error:', err);
        setSupportStatus('permission_denied');
        return false;
      }
    }
    return true;
  }, []);

  // Motion event listener
  useEffect(() => {
    if (!enabled || supportStatus !== 'supported') {
      setIsListening(false);
      return;
    }

    let isSubscribed = true;

    const handleMotion = (event: DeviceMotionEvent) => {
      if (!isSubscribed) return;

      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;

      const deltaX = Math.abs(acc.x - lastAccRef.current.x);
      const deltaY = Math.abs(acc.y - lastAccRef.current.y);
      const deltaZ = Math.abs(acc.z - lastAccRef.current.z);

      const magnitude = Math.sqrt(deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ);
      setCurrentMagnitude(Math.round(magnitude * 10) / 10);

      lastAccRef.current = { x: acc.x, y: acc.y, z: acc.z };

      const now = Date.now();
      if (now - lastShakeRef.current <= cooldownMs) return;

      const moderateThreshold = sensitivity * 0.65;
      let shouldTrigger = false;
      if (magnitude >= sensitivity) {
        shouldTrigger = true;
      } else if (magnitude >= moderateThreshold) {
        const prev = firstModerateShakeRef.current;
        if (prev > 0 && now - prev <= 2800 && now - prev >= 180) {
          shouldTrigger = true;
        } else {
          firstModerateShakeRef.current = now;
        }
      }

      if (shouldTrigger) {
        lastShakeRef.current = now;
        firstModerateShakeRef.current = 0;
        setLastShakeTime(now);
        onShakeRef.current();
      }
    };

    try {
      window.addEventListener('devicemotion', handleMotion, { passive: true });
      setIsListening(true);
    } catch {
      setIsListening(false);
    }

    return () => {
      isSubscribed = false;
      window.removeEventListener('devicemotion', handleMotion);
      setIsListening(false);
    };
  }, [enabled, supportStatus, sensitivity, cooldownMs]);

  // Fallback simulator for desktop or testing
  const triggerSimulatedShake = useCallback(() => {
    const now = Date.now();
    if (now - lastShakeRef.current > cooldownMs) {
      lastShakeRef.current = now;
      setLastShakeTime(now);
      setCurrentMagnitude(sensitivity + 5);
      onShakeRef.current();
    }
  }, [cooldownMs, sensitivity]);

  return {
    supportStatus,
    isListening,
    lastShakeTime,
    currentMagnitude,
    requestMotionPermission,
    triggerSimulatedShake,
  };
}
