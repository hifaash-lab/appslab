import React, { useState, useEffect } from 'react';
import { ShieldAlert, X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  actionLabel?: string;
  type?: 'default' | 'quadratic';
}

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  actionLabel = 'Delete',
  type = 'default'
}: ConfirmationModalProps) {
  const [randomCode, setRandomCode] = useState('');
  const [quadratic, setQuadratic] = useState<{ b: number; c: number; roots: number[] } | null>(null);
  const [userInput, setUserInput] = useState('');
  const [error, setError] = useState(false);

  // Generate a random 2-digit number between 10 and 99
  const generateCode = () => {
    const code = Math.floor(10 + Math.random() * 90).toString();
    setRandomCode(code);
    setUserInput('');
    setError(false);
  };

  // Generate a random quadratic equation with small positive integer roots
  const generateQuadratic = () => {
    let r1 = Math.floor(2 + Math.random() * 8); // 2 to 9
    let r2 = Math.floor(2 + Math.random() * 8); // 2 to 9
    while (r1 === r2) {
      r2 = Math.floor(2 + Math.random() * 8);
    }
    const b = r1 + r2;
    const c = r1 * r2;
    setQuadratic({ b, c, roots: [r1, r2].sort((x, y) => x - y) });
    setUserInput('');
    setError(false);
  };

  useEffect(() => {
    if (isOpen) {
      if (type === 'quadratic') {
        generateQuadratic();
      } else {
        generateCode();
      }
    }
  }, [isOpen, type]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (type === 'quadratic') {
      if (!quadratic) return;
      // Parse roots like "3,5" or "5, 3"
      const parts = userInput.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
      const sortedParts = [...parts].sort((x, y) => x - y);
      if (
        sortedParts.length === 2 && 
        sortedParts[0] === quadratic.roots[0] && 
        sortedParts[1] === quadratic.roots[1]
      ) {
        onConfirm();
        onClose();
      } else {
        setError(true);
      }
    } else {
      if (userInput === randomCode) {
        onConfirm();
        onClose();
      } else {
        setError(true);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-scale-up">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Warning Icon */}
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 border border-red-100 mb-4">
          <ShieldAlert className="h-6 w-6 stroke-[2]" />
        </div>

        {/* Header */}
        <h3 className="text-lg font-black text-slate-800 text-center tracking-tight">
          {title}
        </h3>
        
        {/* Message */}
        <p className="text-xs text-slate-500 font-medium text-center mt-2 leading-relaxed">
          {message}
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {type === 'quadratic' && quadratic ? (
            <>
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 text-center">
                <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                  Solve Quadratic Equation to Authorize Reset
                </span>
                <span className="text-2xl font-black tracking-wide text-slate-800 font-mono select-none">
                  x² - {quadratic.b}x + {quadratic.c} = 0
                </span>
              </div>

              <div>
                <label className="block text-center text-xs font-bold text-slate-500 mb-1.5">
                  Enter both roots (solutions for x) separated by a comma (e.g. 3,5)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 3,5"
                  value={userInput}
                  onChange={(e) => {
                    setUserInput(e.target.value);
                    if (error) setError(false);
                  }}
                  className={`w-40 mx-auto block text-center rounded-xl border px-3 py-2 text-lg font-black font-mono tracking-wide text-slate-800 focus:outline-none focus:ring-2 ${
                    error
                      ? 'border-red-500 focus:ring-red-500/20 bg-red-50/50'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                  }`}
                  autoFocus
                />
                {error && (
                  <p className="text-center text-[10px] font-bold text-red-500 mt-1.5 leading-relaxed">
                    Incorrect roots. Try factoring! <br />
                    (r₁ × r₂ = {quadratic.c}, r₁ + r₂ = {quadratic.b})
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 text-center">
                <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                  Required 2-Digit Confirmation Code
                </span>
                <span className="text-3xl font-black tracking-widest text-slate-800 font-mono select-none">
                  {randomCode}
                </span>
              </div>

              <div>
                <label className="block text-center text-xs font-bold text-slate-500 mb-1.5">
                  Type the 2-digit code above to authorize this action
                </label>
                <input
                  type="text"
                  pattern="[0-9]*"
                  inputMode="numeric"
                  maxLength={2}
                  required
                  placeholder="--"
                  value={userInput}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setUserInput(val);
                    if (error) setError(false);
                  }}
                  className={`w-20 mx-auto block text-center rounded-xl border px-3 py-2 text-xl font-black font-mono tracking-widest text-slate-800 focus:outline-none focus:ring-2 ${
                    error
                      ? 'border-red-500 focus:ring-red-500/20 bg-red-50/50'
                      : userInput === randomCode
                      ? 'border-emerald-500 focus:ring-emerald-500/20 bg-emerald-50/50'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                  }`}
                  autoFocus
                />
                {error && (
                  <p className="text-center text-[10px] font-bold text-red-500 mt-1.5">
                    The code you typed does not match. Please try again.
                  </p>
                )}
              </div>
            </>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={type === 'quadratic' ? !userInput.trim() : userInput !== randomCode}
              className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm cursor-pointer"
            >
              {actionLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
