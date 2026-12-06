import { useEffect, useState, useRef } from 'react';

export function createTripleTapDetector(windowMs = 3000, requiredTaps = 3) {
  let taps: number[] = [];
  return function recordTap(nowMs = Date.now()): boolean {
    taps = taps.filter((t) => nowMs - t <= windowMs);
    taps.push(nowMs);
    if (taps.length >= requiredTaps) {
      taps = [];
      return true;
    }
    return false;
  };
}

interface EarbudsTriggerOptions {
  enabled?: boolean;
  cooldownMs?: number;
  onTrigger: () => void;
}

export function useEarbudsTrigger({
  enabled = false,
  cooldownMs = 10_000,
  onTrigger,
}: EarbudsTriggerOptions) {
  const [status, setStatus] = useState<'unsupported' | 'idle' | 'armed'>('idle');
  const lastTriggerRef = useRef(0);
  const onTriggerRef = useRef(onTrigger);
  onTriggerRef.current = onTrigger;

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      setStatus('unsupported');
      return;
    }
    if (!enabled) {
      setStatus('idle');
      return;
    }

    const detector = createTripleTapDetector(3000, 3);
    const handleAction = () => {
      const now = Date.now();
      if (detector(now) && now - lastTriggerRef.current > cooldownMs) {
        lastTriggerRef.current = now;
        onTriggerRef.current();
      }
    };

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'SafeHer Hands-Free Guard',
        artist: 'Triple-tap headset button for SOS',
      });
      const actions: MediaSessionAction[] = ['play', 'pause', 'nexttrack', 'previoustrack'];
      for (const action of actions) {
        try {
          navigator.mediaSession.setActionHandler(action, handleAction);
        } catch {
          // Some browsers omit certain media actions
        }
      }
      setStatus('armed');

      return () => {
        for (const action of actions) {
          try {
            navigator.mediaSession.setActionHandler(action, null);
          } catch {
            // Ignore
          }
        }
        setStatus('idle');
      };
    } catch {
      setStatus('unsupported');
      return undefined;
    }
  }, [enabled, cooldownMs]);

  return { status };
}
