import React, { useState } from 'react';
import { Lock } from 'lucide-react';

interface StealthDisguiseOverlayProps {
  isOpen: boolean;
  onSecretSos: () => void;
  onExitDisguise: () => void;
}

export function evaluateCalculatorExpression(expr: string): string {
  const sanitized = expr.replace(/[^0-9+\-*/.]/g, '');
  if (!sanitized) return '0';
  try {
    // Tokenize safe arithmetic expression without eval()
    const tokens = sanitized.match(/(\d+(?:\.\d+)?|[+\-*/])/g);
    if (!tokens || tokens.length === 0) return '0';
    let acc = parseFloat(tokens[0]);
    if (Number.isNaN(acc)) return '0';

    for (let i = 1; i < tokens.length - 1; i += 2) {
      const op = tokens[i];
      const next = parseFloat(tokens[i + 1]);
      if (Number.isNaN(next)) break;
      if (op === '+') acc += next;
      else if (op === '-') acc -= next;
      else if (op === '*') acc *= next;
      else if (op === '/') acc = next === 0 ? 0 : acc / next;
    }
    return Number.isFinite(acc) ? String(Math.round(acc * 10000) / 10000) : '0';
  } catch {
    return '0';
  }
}

export const StealthDisguiseOverlay: React.FC<StealthDisguiseOverlayProps> = ({
  isOpen,
  onSecretSos,
  onExitDisguise,
}) => {
  const [display, setDisplay] = useState('0');
  const [secretToast, setSecretToast] = useState(false);

  if (!isOpen) return null;

  const handleKeyPress = (key: string) => {
    if (key === 'AC') {
      setDisplay('0');
      return;
    }

    if (key === '⌫') {
      setDisplay((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }

    if (key === '=') {
      if (display === '911' || display === '112' || display === '1091') {
        setDisplay('0');
        setSecretToast(true);
        setTimeout(() => setSecretToast(false), 1800);
        onSecretSos();
        return;
      }
      if (display === '0000') {
        setDisplay('0');
        onExitDisguise();
        return;
      }
      setDisplay(evaluateCalculatorExpression(display));
      return;
    }

    setDisplay((prev) => (prev === '0' && /[0-9]/.test(key) ? key : prev + key));
  };

  const keys = [
    ['AC', '⌫', '/', '*'],
    ['7', '8', '9', '-'],
    ['4', '5', '6', '+'],
    ['1', '2', '3', '='],
    ['0', '.'],
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#f8fafc] text-[#0f172a] flex flex-col items-center justify-center p-4"
      role="dialog"
      aria-label="Calculator Utility"
    >
      <div className="w-full max-w-xs bg-white rounded-[24px] shadow-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono">Calculator</span>
          <button
            type="button"
            onClick={onExitDisguise}
            aria-label="Unlock SafeHer"
            title="Exit Calculator Cover (or enter 0000=)"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-slate-50 rounded-[14px] border border-slate-200 p-4 text-right font-mono text-3xl font-bold text-slate-900 overflow-x-auto">
          {display}
        </div>

        {secretToast && (
          <div className="text-[10px] font-mono text-center text-slate-400">
            Memory saved
          </div>
        )}

        <div className="grid grid-cols-4 gap-2">
          {keys.flat().map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleKeyPress(k)}
              className={`py-3.5 rounded-[12px] font-mono text-base font-semibold transition active:scale-95 ${
                k === '='
                  ? 'bg-slate-900 text-white col-span-2'
                  : ['+', '-', '*', '/', 'AC', '⌫'].includes(k)
                  ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  : 'bg-slate-50 text-slate-900 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
