import React, { useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { X, MessageSquare, Send, CheckCircle, Loader2 } from 'lucide-react';

interface SuggestionModalProps {
  onClose: () => void;
}

export default function SuggestionModal({ onClose }: SuggestionModalProps) {
  const [suggestionText, setSuggestionText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = suggestionText.trim();
    if (!cleanText) {
      return setError('Please enter your comment or suggestion before submitting.');
    }
    if (cleanText.length < 5) {
      return setError('Please provide a bit more detail (at least 5 characters).');
    }

    setIsSubmitting(true);
    setError('');

    try {
      try {
        await addDoc(collection(db, 'suggestions'), {
          text: cleanText,
          createdAt: Date.now(),
          // Explicitly stating anonymous to reassure the user
          isAnonymous: true,
        });
      } catch (err: any) {
        handleFirestoreError(err, OperationType.CREATE, 'suggestions');
      }

      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2500);
    } catch (err: any) {
      console.error('Error submitting suggestion:', err);
      // Try to parse the inner error if it's a JSON string from handleFirestoreError
      let userFriendlyMsg = 'Failed to submit suggestion. Please try again.';
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && parsed.error) {
          userFriendlyMsg = parsed.error;
        }
      } catch (_) {
        userFriendlyMsg = err.message || userFriendlyMsg;
      }
      setError(userFriendlyMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs animate-fade-in">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-150">
        
        {/* Close Button */}
        {!isSubmitting && !success && (
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {success ? (
          <div className="flex flex-col items-center text-center py-8 space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 animate-bounce">
              <CheckCircle className="h-7 w-7 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight text-slate-900">Thank You for Your Feedback!</h3>
              <p className="text-xs text-slate-500 mt-2 max-w-xs leading-relaxed">
                Your anonymous comment or suggestion has been safely recorded. Our portal administrators will review it shortly.
              </p>
            </div>
          </div>
        ) : (
          <div>
            {/* Header */}
            <div className="flex items-start gap-3 mt-1">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <MessageSquare className="h-5 w-5 stroke-[2]" />
              </div>
              <div>
                <h3 className="text-base font-extrabold tracking-tight text-slate-900">Submit Anonymous Feedback</h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-normal">
                  Your voice matters. Share comments, suggestions, or bug reports completely anonymously.
                </p>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-600 leading-normal">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-400 mb-1.5">
                  Your Suggestion / Comment
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={1000}
                  placeholder="Tell us what you think, suggest a new application feature, or report an issue..."
                  value={suggestionText}
                  onChange={(e) => setSuggestionText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-900 focus:border-amber-500 focus:outline-none placeholder:text-slate-400 resize-none font-medium leading-relaxed bg-slate-50 focus:bg-white transition-colors"
                />
                <div className="flex justify-between items-center mt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-100 px-1.5 py-0.5 rounded-sm">
                    🔒 100% Anonymous
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {suggestionText.length}/1000 chars
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !suggestionText.trim()}
                  className="flex-1 rounded-xl bg-amber-500 py-2.5 text-xs font-black uppercase tracking-widest text-white hover:bg-amber-600 transition-colors shadow-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 border border-amber-400"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>Submit</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
