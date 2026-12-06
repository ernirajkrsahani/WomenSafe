import { useEffect, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

export function useWakeLock(active: boolean) {
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (!nav.wakeLock || !active) {
      setIsLocked(false);
      return;
    }

    let sentinel: WakeLockSentinelLike | null = null;
    let mounted = true;

    const acquire = async () => {
      try {
        sentinel = await nav.wakeLock!.request('screen');
        if (mounted) setIsLocked(true);
      } catch {
        if (mounted) setIsLocked(false);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && active) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      mounted = false;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sentinel && !sentinel.released) {
        void sentinel.release().catch(() => {});
      }
      setIsLocked(false);
    };
  }, [active]);

  return { isLocked };
}
