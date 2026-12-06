import { useState, useEffect, useRef } from 'react';

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

interface BatteryGuardOptions {
  enabled?: boolean;
  thresholdPercent?: number;
  onLowBattery: (percent: number) => void;
}

export function isBatteryCritical(
  level: number,
  charging: boolean,
  thresholdPercent: number
): boolean {
  if (charging) return false;
  const percent = Math.round(level * 100);
  return percent > 0 && percent <= thresholdPercent;
}

export function useBatteryGuard({
  enabled = true,
  thresholdPercent = 10,
  onLowBattery,
}: BatteryGuardOptions) {
  const [batteryPercent, setBatteryPercent] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const triggeredRef = useRef<boolean>(false);
  const onLowBatteryRef = useRef(onLowBattery);
  onLowBatteryRef.current = onLowBattery;

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const navWithBattery = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (typeof navWithBattery.getBattery !== 'function') return;

    let batteryObj: BatteryManagerLike | null = null;
    let active = true;

    const evaluate = () => {
      if (!active || !batteryObj) return;
      const pct = Math.round(batteryObj.level * 100);
      setBatteryPercent(pct);
      setIsCharging(batteryObj.charging);

      if (batteryObj.charging || pct > thresholdPercent + 3) {
        triggeredRef.current = false;
      }

      if (
        enabled &&
        !triggeredRef.current &&
        isBatteryCritical(batteryObj.level, batteryObj.charging, thresholdPercent)
      ) {
        triggeredRef.current = true;
        onLowBatteryRef.current(pct);
      }
    };

    void navWithBattery
      .getBattery()
      .then((bat) => {
        if (!active) return;
        batteryObj = bat;
        evaluate();
        bat.addEventListener('levelchange', evaluate);
        bat.addEventListener('chargingchange', evaluate);
      })
      .catch(() => {
        // Battery API blocked or unavailable
      });

    return () => {
      active = false;
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', evaluate);
        batteryObj.removeEventListener('chargingchange', evaluate);
      }
    };
  }, [enabled, thresholdPercent]);

  return { batteryPercent, isCharging };
}
