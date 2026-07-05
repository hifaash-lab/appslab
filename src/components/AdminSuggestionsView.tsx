import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { MessageSquare, Calendar, Trash2, Loader2 } from 'lucide-react';

export default function AdminSuggestionsView() {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 2-digit deletion confirmation states
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmCode, setConfirmCode] = useState<string>('');
  const [inputCode, setInputCode] = useState<string>('');
  const [deleteError, setDeleteError] = useState<string>('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'suggestions'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      setSuggestions(list);
      setLoading(false);
    }, (err: any) => {
      console.error("Error subscribing to suggestions:", err);
      try {
        handleFirestoreError(err, OperationType.LIST, 'suggestions');
      } catch (wrappedErr: any) {
        setError(wrappedErr.message);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const initiateDelete = (id: string) => {
    const code = String(Math.floor(10 + Math.random() * 90)); // Generate 2-digit code (10-99)
    setDeleteId(id);
    setConfirmCode(code);
    setInputCode('');
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    if (inputCode !== confirmCode) {
      setDeleteError('Incorrect confirmation code.');
      return;
    }

    setDeleting(true);
    try {
      try {
        await deleteDoc(doc(db, 'suggestions', deleteId));
        setDeleteId(null);
      } catch (err: any) {
        handleFirestoreError(err, OperationType.DELETE, `suggestions/${deleteId}`);
      }
    } catch (err: any) {
      console.error("Error deleting suggestion:", err);
      setDeleteError(err.message || "Failed to delete.");
    } finally {
      setDeleting(false);
    }
  };

  const formatTimestamp = (ts: number) => {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">
              Anonymous Suggestions & Comments
            </h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
              Collected from users and portal visitors ({suggestions.length} total)
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Loading feedbacks...</p>
        </div>
      ) : error ? (
        <div className="rounded-lg bg-red-50 p-4 text-xs font-semibold text-red-600">
          {error}
        </div>
      ) : suggestions.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <MessageSquare className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">No Suggestions Received</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            When users submit anonymous comments, they will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {suggestions.map((item) => (
            <div 
              key={item.id} 
              className="bg-slate-50 hover:bg-slate-100/50 border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-all flex flex-col justify-between group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-slate-400 font-bold text-[9px] uppercase tracking-wider">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>{formatTimestamp(item.createdAt)}</span>
                  </div>
                  <button
                    onClick={() => initiateDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                    title="Delete feedback with 2-digit code"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs font-medium text-slate-700 leading-relaxed whitespace-pre-line">
                  {item.text}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/50 flex justify-between items-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                  Anonymous Guest
                </span>
                <span className="text-[8px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-sm">
                  Feedback
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modern 2-Digit Deletion Confirmation Modal Overlay */}
      {deleteId && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-slate-200 animate-fade-in">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2 text-red-600">
              <Trash2 className="h-4 w-4" />
              <span>Confirm Deletion</span>
            </h3>
            <p className="text-xs text-slate-500 mt-3 leading-relaxed">
              Are you sure you want to permanently delete this comment? To authorize this action, please enter the following 2-digit confirmation code:
            </p>
            <div className="my-4 flex flex-col items-center gap-3">
              <div className="text-3xl font-black tracking-widest text-slate-800 bg-slate-100 px-5 py-2.5 rounded-xl border border-slate-200 select-none font-mono">
                {confirmCode}
              </div>
              <input
                type="text"
                maxLength={2}
                placeholder="--"
                value={inputCode}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setInputCode(val);
                  setDeleteError('');
                }}
                className="w-20 text-center text-2xl font-black rounded-lg border border-slate-200 p-2 focus:border-indigo-500 focus:outline-none placeholder:text-slate-300 font-mono"
                autoFocus
              />
              {deleteError && (
                <p className="text-[10px] font-bold text-red-600 uppercase tracking-wider">{deleteError}</p>
              )}
            </div>
            <div className="flex gap-2.5 mt-4">
              <button
                onClick={() => setDeleteId(null)}
                disabled={deleting}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={inputCode.length < 2 || deleting}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700 transition-colors shadow-xs disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1"
              >
                {deleting ? 'Deleting...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
