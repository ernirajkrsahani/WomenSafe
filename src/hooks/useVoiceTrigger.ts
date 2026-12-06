import { useState, useEffect, useRef } from 'react';

export type VoiceSupportStatus = 'unsupported' | 'idle' | 'listening' | 'denied';

interface VoiceTriggerOptions {
  enabled?: boolean;
  safeWord?: string;
  cooldownMs?: number;
  onTrigger: (transcript: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function matchesSafeWord(transcript: string, safeWord: string): boolean {
  const cleanTranscript = transcript.toLowerCase().trim();
  const cleanWord = safeWord.toLowerCase().trim() || 'bachao';
  if (!cleanTranscript) return false;
  return (
    cleanTranscript.includes(cleanWord) ||
    cleanTranscript.includes('help me') ||
    cleanTranscript.includes('save me')
  );
}

export function useVoiceTrigger({
  enabled = false,
  safeWord = 'bachao',
  cooldownMs = 10_000,
  onTrigger,
}: VoiceTriggerOptions) {
  const [status, setStatus] = useState<VoiceSupportStatus>('idle');
  const [lastHeard, setLastHeard] = useState<string>('');
  const lastTriggerRef = useRef<number>(0);
  const onTriggerRef = useRef(onTrigger);
  onTriggerRef.current = onTrigger;

  useEffect(() => {
    if (typeof window === 'undefined') {
      setStatus('unsupported');
      return;
    }

    const RecognitionCtor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setStatus('unsupported');
      return;
    }

    if (!enabled) {
      setStatus('idle');
      return;
    }

    let active = true;
    const recognition = new RecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    recognition.onresult = (event) => {
      const idx = event.results.length - 1;
      if (idx < 0) return;
      const transcript = event.results[idx]?.[0]?.transcript || '';
      setLastHeard(transcript.trim());

      const now = Date.now();
      if (
        matchesSafeWord(transcript, safeWord) &&
        now - lastTriggerRef.current > cooldownMs
      ) {
        lastTriggerRef.current = now;
        onTriggerRef.current(transcript.trim());
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setStatus('denied');
        active = false;
      }
    };

    recognition.onend = () => {
      if (active) {
        try {
          recognition.start();
        } catch {
          // Ignore restart race
        }
      }
    };

    try {
      recognition.start();
      setStatus('listening');
    } catch {
      setStatus('idle');
    }

    return () => {
      active = false;
      try {
        recognition.stop();
      } catch {
        // Ignore
      }
      setStatus('idle');
    };
  }, [enabled, safeWord, cooldownMs]);

  return { status, lastHeard };
}
