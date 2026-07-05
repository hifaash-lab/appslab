import React, { useState, useEffect } from 'react';
import { UserAccount } from '../types';
import { X, Shield, Mail, User, Key, Code } from 'lucide-react';

interface UserFormModalProps {
  user: UserAccount | null; // Null means creating a new user
  onClose: () => void;
  onSave: (userData: {
    email: string;
    username: string;
    name: string;
    role: 'admin' | 'developer' | 'staff';
    password?: string;
    id?: string;
  }) => Promise<void>;
}

export default function UserFormModal({ user, onClose, onSave }: UserFormModalProps) {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'admin' | 'developer' | 'staff'>('staff');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setEmail(user.email.endsWith('@system.local') ? '' : user.email);
      setUsername(user.username || '');
      setName(user.name);
      setRole(user.role);
      setPassword(''); // Password empty for edits unless they want to change it
    } else {
      setEmail('');
      setUsername('');
      setName('');
      setRole('staff');
      setPassword('');
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername) return setError('Username is required.');
    
    // Validate username characters
    if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
      return setError('Username can only contain alphanumeric characters, underscores, dashes, and dots.');
    }

    if (!name.trim()) return setError('Name is required.');
    
    // A password is required for new system accounts (especially if no Gmail is linked)
    if (!user && !password) {
      return setError('Password is required for registration.');
    }
    if (password && password.length < 6) return setError('Password must be at least 6 characters.');

    setIsSubmitting(true);
    setError('');

    try {
      // Auto-generate system email if no real email is entered
      const finalEmail = email.trim() 
        ? email.trim().toLowerCase() 
        : `${cleanUsername}@system.local`;

      const data = {
        email: finalEmail,
        username: cleanUsername,
        name: name.trim(),
        role,
        ...(password && { password }), // Only pass password if entered
        ...(user && { id: user.id }),
      };
      await onSave(data);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save user account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-150">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-xl font-bold text-slate-900">
            {user ? 'Update User Account' : 'Register Team Member'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-600">
              {error}
            </div>
          )}

          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                required
                placeholder="e.g. Sarah Connor"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Portal Username
            </label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400 animate-pulse text-indigo-500" />
              <input
                type="text"
                required
                placeholder="e.g. sarah.connor"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Used for alternative login. Can only contain alphanumeric, dots, and underscores.
            </p>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Gmail / Email Address (Optional)
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
              <input
                type="email"
                placeholder="e.g. sarah@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1 leading-normal">
              Leave blank to create a system-only account using username and password without Gmail connection.
            </p>
          </div>

          {/* Role Choice */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Account Permission Role
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setRole('staff')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  role === 'staff'
                    ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <User className="h-4 w-4 mb-1 text-slate-500" />
                <span>Staff</span>
              </button>

              <button
                type="button"
                onClick={() => setRole('developer')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  role === 'developer'
                    ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <Code className="h-4 w-4 mb-1 text-slate-500" />
                <span>Developer</span>
              </button>

              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  role === 'admin'
                    ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <Shield className="h-4 w-4 mb-1 text-slate-500" />
                <span>Admin</span>
              </button>
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Account Password (Optional)
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text" // Shown as readable text to the Admin for easier team management
                placeholder={user ? 'Leave blank to keep current' : 'Optional. At least 6 characters'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1 leading-normal">
              Required only for email/password login. If left blank, the user must log in via Google/Gmail Sign-In.
            </p>
          </div>

          {/* Actions */}
          <div className="border-t border-slate-100 pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : user ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
