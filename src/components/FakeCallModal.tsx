import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, PhoneCall, Volume2, MicOff, User } from 'lucide-react';
import { emergencyService } from '../services/emergency';

interface FakeCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCallerName?: string;
}

export const FakeCallModal: React.FC<FakeCallModalProps> = ({
  isOpen,
  onClose,
  defaultCallerName = 'Papa',
}) => {
  const [callerName, setCallerName] = useState(defaultCallerName);
  const [delaySeconds, setDelaySeconds] = useState(0);
  const [phase, setPhase] = useState<'setup' | 'countdown' | 'ringing' | 'connected'>('setup');
  const [countdown, setCountdown] = useState(0);
  const [callSeconds, setCallSeconds] = useState(0);
  const stopRingRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopRingRef.current?.();
      stopRingRef.current = null;
      setPhase('setup');
      setCallSeconds(0);
      return;
    }
    setCallerName(defaultCallerName);
  }, [isOpen, defaultCallerName]);

  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdown <= 0) {
      setPhase('ringing');
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, countdown]);

  useEffect(() => {
    if (phase !== 'ringing') {
      stopRingRef.current?.();
      stopRingRef.current = null;
      return;
    }

    emergencyService.triggerVibration([500, 400, 500, 400, 500]);
    const playRing = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return () => {};
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.setValueAtTime(480, ctx.currentTime + 0.35);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.2);
        return () => {
          try {
            osc.stop();
            ctx.close();
          } catch {
            // ignore
          }
        };
      } catch {
        return () => {};
      }
    };

    stopRingRef.current = playRing();
    const interval = window.setInterval(() => {
      stopRingRef.current?.();
      stopRingRef.current = playRing();
      emergencyService.triggerVibration([400, 300, 400]);
    }, 2200);

    return () => {
      window.clearInterval(interval);
      stopRingRef.current?.();
      stopRingRef.current = null;
    };
  }, [phase]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (phase !== 'connected') return;
    const interval = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  if (!isOpen) return null;

  const startFakeCall = (seconds: number) => {
    setDelaySeconds(seconds);
    if (seconds === 0) {
      setPhase('ringing');
    } else {
      setCountdown(seconds);
      setPhase('countdown');
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0f172a]/90 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Fake Incoming Call"
    >
      {phase === 'setup' && (
        <div className="w-full max-w-sm bg-white rounded-[20px] p-6 shadow-2xl border border-[#f3e8e6] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#18181b]">Fake Incoming Call</h3>
            <button onClick={onClose} className="text-xs font-mono text-[#71717a] hover:text-[#18181b]">
              Close
            </button>
          </div>
          <p className="text-xs text-[#71717a]">
            Simulate an urgent incoming phone call to safely exit uncomfortable situations.
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#18181b] mb-1">Caller Display Name</label>
            <div className="flex gap-1.5 mb-2 flex-wrap">
              {['Papa', 'Mummy', 'Sister', 'Police 112'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCallerName(preset)}
                  className={`text-[11px] px-2.5 py-1 rounded-full border font-mono ${
                    callerName === preset
                      ? 'bg-[#fcedeb] border-[#cb4b39] text-[#cb4b39] font-bold'
                      : 'bg-[#faf8f5] border-[#e4e4e7] text-[#52525b]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={callerName}
              onChange={(e) => setCallerName(e.target.value)}
              className="cream-input text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2">
            <button onClick={() => startFakeCall(0)} className="cream-btn-primary text-xs py-2.5 justify-center">
              Ring Now
            </button>
            <button onClick={() => startFakeCall(5)} className="cream-btn-secondary text-xs py-2.5 justify-center">
              In 5 sec
            </button>
            <button onClick={() => startFakeCall(10)} className="cream-btn-secondary text-xs py-2.5 justify-center">
              In 10 sec
            </button>
          </div>
        </div>
      )}

      {phase === 'countdown' && (
        <div className="w-full max-w-sm bg-white rounded-[20px] p-6 text-center space-y-4">
          <p className="text-xs font-mono uppercase text-[#cb4b39] font-bold">
            Scheduled Fake Call ({delaySeconds}s)
          </p>
          <div className="text-4xl font-mono font-bold text-[#18181b]">{countdown}s</div>
          <p className="text-xs text-[#71717a]">Incoming call from {callerName} will ring shortly...</p>
          <button onClick={onClose} className="cream-btn-secondary w-full py-2.5 text-xs justify-center">
            Cancel
          </button>
        </div>
      )}

      {(phase === 'ringing' || phase === 'connected') && (
        <div className="w-full max-w-xs bg-[#18181b] text-white rounded-[28px] p-7 shadow-2xl border border-white/10 flex flex-col items-center justify-between min-h-[440px]">
          <div className="text-center space-y-2 mt-4">
            <div className="w-20 h-20 rounded-full bg-[#cb4b39]/20 border border-[#cb4b39]/50 flex items-center justify-center mx-auto mb-3">
              <User className="w-10 h-10 text-white" />
            </div>
            <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
              {phase === 'ringing' ? 'Incoming Call...' : formatTimer(callSeconds)}
            </p>
            <h2 className="text-2xl font-bold">{callerName || 'Papa'}</h2>
            <p className="text-xs text-zinc-400 font-mono">Mobile • HD Voice</p>
          </div>

          {phase === 'connected' && (
            <div className="flex items-center gap-6 text-zinc-300">
              <div className="flex flex-col items-center gap-1">
                <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center">
                  <MicOff className="w-4 h-4" />
                </div>
                <span className="text-[10px]">Mute</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center">
                  <Volume2 className="w-4 h-4" />
                </div>
                <span className="text-[10px]">Speaker</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-10 w-full mb-2">
            <button
              onClick={onClose}
              aria-label="Decline or end call"
              className="w-16 h-16 rounded-full bg-[#cb4b39] hover:bg-[#b33d2c] flex items-center justify-center shadow-lg transition-transform active:scale-95"
            >
              <PhoneOff className="w-7 h-7 text-white" />
            </button>

            {phase === 'ringing' && (
              <button
                onClick={() => setPhase('connected')}
                aria-label="Accept fake call"
                className="w-16 h-16 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center shadow-lg transition-transform active:scale-95 animate-bounce"
              >
                <PhoneCall className="w-7 h-7 text-white" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
