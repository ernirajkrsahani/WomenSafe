import { useEffect, useState, useRef } from 'react';

export interface DistressAnalysis {
  rmsEnergy: number;
  screamBandRatio: number;
  isDistress: boolean;
}

/**
 * Analyzes FFT frequency magnitudes (0..255) for sustained high-energy vocal distress
 * concentrated in the human scream pitch range (1000Hz - 3600Hz).
 */
export function analyzeDistressFrame(
  frequencyBins: ArrayLike<number>,
  sampleRate = 44100,
  fftSize = 2048
): DistressAnalysis {
  const count = frequencyBins.length;
  if (count === 0) {
    return { rmsEnergy: 0, screamBandRatio: 0, isDistress: false };
  }

  const hzPerBin = sampleRate / fftSize;
  let sumSqVocal = 0;
  let vocalBinCount = 0;
  let totalEnergy = 0;
  let screamBandEnergy = 0;

  for (let i = 0; i < count; i++) {
    const val = frequencyBins[i] / 255;
    totalEnergy += val;

    const freq = i * hzPerBin;
    if (freq >= 100 && freq <= 6000) {
      sumSqVocal += val * val;
      vocalBinCount += 1;
    }
    if (freq >= 1000 && freq <= 3600) {
      screamBandEnergy += val;
    }
  }

  const rmsEnergy = vocalBinCount > 0 ? Math.sqrt(sumSqVocal / vocalBinCount) : 0;
  const screamBandRatio = totalEnergy > 0 ? screamBandEnergy / totalEnergy : 0;
  const isDistress = rmsEnergy >= 0.32 && screamBandRatio >= 0.42;

  return { rmsEnergy, screamBandRatio, isDistress };
}

interface ScreamDetectorOptions {
  enabled?: boolean;
  cooldownMs?: number;
  onDistressDetected: () => void;
}

export function useScreamDetector({
  enabled = false,
  cooldownMs = 15_000,
  onDistressDetected,
}: ScreamDetectorOptions) {
  const [status, setStatus] = useState<'unsupported' | 'idle' | 'monitoring' | 'denied'>('idle');
  const [lastLevel, setLastLevel] = useState(0);
  const lastTriggerRef = useRef(0);
  const onDistressRef = useRef(onDistressDetected);
  onDistressRef.current = onDistressDetected;

  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof window === 'undefined'
    ) {
      setStatus('unsupported');
      return;
    }

    if (!enabled) {
      setStatus('idle');
      return;
    }

    let active = true;
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let intervalId: number | null = null;
    let consecutiveHits = 0;

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) {
          setStatus('unsupported');
          return;
        }
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);

        const bins = new Uint8Array(analyser.frequencyBinCount);
        setStatus('monitoring');

        intervalId = window.setInterval(() => {
          if (!active || !audioCtx) return;
          analyser.getByteFrequencyData(bins);
          const result = analyzeDistressFrame(bins, audioCtx.sampleRate, analyser.fftSize);
          setLastLevel(Math.round(result.rmsEnergy * 100));

          if (result.isDistress) {
            consecutiveHits += 1;
          } else {
            consecutiveHits = Math.max(0, consecutiveHits - 1);
          }

          const now = Date.now();
          if (consecutiveHits >= 3 && now - lastTriggerRef.current > cooldownMs) {
            consecutiveHits = 0;
            lastTriggerRef.current = now;
            onDistressRef.current();
          }
        }, 250);
      } catch {
        setStatus('denied');
      }
    };

    void start();

    return () => {
      active = false;
      if (intervalId) window.clearInterval(intervalId);
      stream?.getTracks().forEach((t) => t.stop());
      if (audioCtx) {
        void audioCtx.close().catch(() => {});
      }
      setStatus('idle');
    };
  }, [enabled, cooldownMs]);

  return { status, lastLevel };
}
