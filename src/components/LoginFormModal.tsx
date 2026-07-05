import React, { useState } from 'react';
import { auth, db } from '../lib/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { X, Lock, Loader2 } from 'lucide-react';
import { GlobalSettings } from '../types';

interface LoginFormModalProps {
  onClose: () => void;
  onLoginSuccess: () => void;
  globalSettings?: GlobalSettings;
}

export default function LoginFormModal({ onClose, onLoginSuccess, globalSettings }: LoginFormModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      if (user && user.email) {
        const targetEmail = user.email.toLowerCase();
        if (targetEmail !== 'ihifaash@gmail.com') {
          const userDocRef = doc(db, 'users', targetEmail);
          const userDocSnap = await getDoc(userDocRef);
          if (!userDocSnap.exists()) {
            await auth.signOut();
            setError('Unauthorized account. Only team members pre-registered by the administrator are permitted to log in with Google.');
            setIsSubmitting(false);
            return;
          }
        }
      }

      onLoginSuccess();
      onClose();
    } catch (err: any) {
      console.error("Google Sign-In error:", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Login cancelled. The authentication window was closed before completion.');
      } else if (err.code === 'auth/cancelled-popup-request') {
        setError('Authentication request was cancelled.');
      } else {
        setError(err.message || 'Google authentication failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-slate-150">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Title */}
        <div className="text-center mt-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <Lock className="h-6 w-6 stroke-[2]" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-3">Apps Portal Authentication</h2>
          <p className="text-xs text-slate-500 mt-1">
            Access settings for Admins and Staff
          </p>
        </div>

        {/* Form Container */}
        <div className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-600 leading-normal">
              {error}
            </div>
          )}

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 py-2.5 text-sm font-semibold text-slate-700 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin text-slate-500" />
            ) : (
              <svg className="h-4.5 w-4.5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>{isSubmitting ? 'Authenticating...' : 'Continue with Google'}</span>
          </button>

          {/* Office Logo & Name Indicator */}
          <div className="flex items-center justify-center gap-2.5 mt-4 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            {globalSettings?.officeLogo ? (
              <img
                src={globalSettings.officeLogo}
                alt="Office Logo"
                className="h-6 w-6 object-contain shrink-0 rounded-md bg-transparent"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="h-6 w-6 rounded-md bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
            )}
            <span className="text-xs font-black text-slate-700 truncate">
              {globalSettings?.officeName || 'CORE STACK'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
