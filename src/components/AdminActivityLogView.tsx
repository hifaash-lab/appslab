import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, getDocs, doc, writeBatch, addDoc, deleteDoc } from 'firebase/firestore';
import { ActivityLogItem, AppItem } from '../types';
import { 
  Clock, 
  Search, 
  Filter, 
  ArrowUpDown, 
  PlusCircle, 
  RefreshCw, 
  Trash2, 
  AlertCircle, 
  Check, 
  FileText,
  User,
  ExternalLink
} from 'lucide-react';

interface AdminActivityLogViewProps {
  apps: AppItem[];
  onSelectApp?: (appId: string) => void;
}

export default function AdminActivityLogView({ apps, onSelectApp }: AdminActivityLogViewProps) {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [bootstrapping, setBootstrapping] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppFilter, setSelectedAppFilter] = useState<string>('all');
  const [selectedActionFilter, setSelectedActionFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [clearConfirmCode, setClearConfirmCode] = useState('');
  const [clearInputCode, setClearInputCode] = useState('');

  // 1. Listen to real-time activity logs from Firestore
  useEffect(() => {
    const q = query(collection(db, 'activity_logs'), orderBy('timestamp', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      })) as ActivityLogItem[];
      setLogs(list);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching activity logs:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Self-bootstrap activity log if the Firestore collection is completely empty.
  // This derives historical creation & update actions from existing applications!
  const handleBootstrapLogs = async () => {
    if (apps.length === 0 || bootstrapping) return;
    setBootstrapping(true);
    try {
      const logsSnapshot = await getDocs(collection(db, 'activity_logs'));
      if (logsSnapshot.empty) {
        console.log("No activity logs found. Bootstrapping logs from existing apps...");
        const batch = writeBatch(db);
        
        apps.forEach((app) => {
          // Add Create log
          const createLogRef = doc(collection(db, 'activity_logs'));
          batch.set(createLogRef, {
            action: 'create',
            appId: app.id,
            appName: app.name,
            userEmail: app.createdByEmail || 'system_bootstrap@core.stack',
            timestamp: app.createdAt || Date.now() - 3600000
          });

          // Add Update log if updated after creation
          if (app.updatedAt && app.updatedAt > app.createdAt) {
            const updateLogRef = doc(collection(db, 'activity_logs'));
            batch.set(updateLogRef, {
              action: 'update',
              appId: app.id,
              appName: app.name,
              userEmail: app.createdByEmail || 'system_bootstrap@core.stack',
              timestamp: app.updatedAt
            });
          }
        });

        await batch.commit();
        console.log("Successfully bootstrapped activity logs!");
      }
    } catch (err) {
      console.error("Error bootstrapping activity logs:", err);
    } finally {
      setBootstrapping(false);
    }
  };

  // Run auto-bootstrap if logs list is empty after initial loading
  useEffect(() => {
    if (!loading && logs.length === 0 && apps.length > 0) {
      handleBootstrapLogs();
    }
  }, [loading, logs.length, apps.length]);

  // 3. Clear logs with double verification
  const handleInitiateClear = () => {
    const code = String(Math.floor(10 + Math.random() * 90));
    setClearConfirmCode(code);
    setClearInputCode('');
    setIsClearConfirmOpen(true);
  };

  const handleConfirmClearLogs = async () => {
    if (clearInputCode !== clearConfirmCode) return;
    setIsClearConfirmOpen(false);
    setLoading(true);
    try {
      const logsSnapshot = await getDocs(collection(db, 'activity_logs'));
      const batch = writeBatch(db);
      logsSnapshot.docs.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
      console.log("Successfully cleared all activity logs");
    } catch (err) {
      console.error("Error clearing logs:", err);
    } finally {
      setLoading(false);
    }
  };

  // 4. Extract list of all unique application names that ever existed in logs (including deleted ones)
  const appNamesList = Array.from(new Set([
    ...apps.map(a => a.name),
    ...logs.map(l => l.appName)
  ])).filter(Boolean).sort();

  // 5. Filter and Sort logic
  const filteredLogs = logs.filter((log) => {
    // Search query filter (matches app name or email)
    const matchesSearch = 
      log.appName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.userEmail.toLowerCase().includes(searchQuery.toLowerCase());
    
    // App filter
    const matchesApp = selectedAppFilter === 'all' || log.appName === selectedAppFilter;

    // Action filter
    const matchesAction = selectedActionFilter === 'all' || log.action === selectedActionFilter;

    return matchesSearch && matchesApp && matchesAction;
  });

  // Sort logs
  const sortedLogs = [...filteredLogs].sort((a, b) => {
    if (sortBy === 'newest') {
      return b.timestamp - a.timestamp;
    } else {
      return a.timestamp - b.timestamp;
    }
  });

  // Helper to format timestamps
  const formatFullDate = (timestamp: number) => {
    if (!timestamp) return 'N/A';
    const d = new Date(timestamp);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Helper to format relative time
  const getRelativeTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return days === 1 ? 'yesterday' : `${days} days ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'just now';
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 animate-fade-in">
      
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
            <Clock className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">
              Ecosystem Activity Stream Log
            </h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
              Complete transactional history and administrative audits ({logs.length} total events)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {logs.length > 0 && (
            <button
              onClick={handleInitiateClear}
              className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100/80 text-red-600 border border-red-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              title="Clear all activities"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear History</span>
            </button>
          )}

          {logs.length === 0 && apps.length > 0 && (
            <button
              onClick={handleBootstrapLogs}
              disabled={bootstrapping}
              className="flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${bootstrapping ? 'animate-spin' : ''}`} />
              <span>{bootstrapping ? 'Re-syncing...' : 'Re-sync Logs'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-slate-50/50 border border-slate-200/80 rounded-2xl p-4 flex flex-col md:flex-row gap-4">
        
        {/* Search */}
        <div className="flex-1 space-y-1">
          <label className="block text-[9px] font-black uppercase tracking-wider text-slate-400">Search Logs</label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by app, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* App Filter */}
        <div className="w-full md:w-48 space-y-1">
          <label className="block text-[9px] font-black uppercase tracking-wider text-slate-400">Filter by App</label>
          <div className="relative">
            <Filter className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <select
              value={selectedAppFilter}
              onChange={(e) => setSelectedAppFilter(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-slate-800 focus:border-indigo-500 focus:outline-none appearance-none cursor-pointer"
            >
              <option value="all">All Applications</option>
              {appNamesList.map((appName) => (
                <option key={appName} value={appName}>{appName}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Filter */}
        <div className="w-full md:w-40 space-y-1">
          <label className="block text-[9px] font-black uppercase tracking-wider text-slate-400">Filter Action</label>
          <div className="relative">
            <Check className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <select
              value={selectedActionFilter}
              onChange={(e) => setSelectedActionFilter(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-slate-800 focus:border-indigo-500 focus:outline-none appearance-none cursor-pointer"
            >
              <option value="all">All Actions</option>
              <option value="create">Created</option>
              <option value="update">Updated</option>
              <option value="delete">Deleted</option>
            </select>
          </div>
        </div>

        {/* Sort By */}
        <div className="w-full md:w-36 space-y-1">
          <label className="block text-[9px] font-black uppercase tracking-wider text-slate-400">Sort By</label>
          <div className="relative">
            <ArrowUpDown className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest')}
              className="w-full text-xs rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-slate-800 focus:border-indigo-500 focus:outline-none appearance-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main logs display */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Syncing log streams...</p>
        </div>
      ) : sortedLogs.length === 0 ? (
        <div className="text-center py-20 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
          <AlertCircle className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">No matching logs found</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            Try adjusting your search query, or clear active filters.
          </p>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400 select-none">
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Application</th>
                  <th className="py-3 px-4">Performed By</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {sortedLogs.map((log) => {
                  let badgeBg = 'bg-slate-50 text-slate-700 border-slate-200';
                  let ActionIcon = PlusCircle;
                  let actionLabel = 'System';

                  if (log.action === 'create') {
                    badgeBg = 'bg-emerald-50 text-emerald-700 border-emerald-100';
                    ActionIcon = PlusCircle;
                    actionLabel = 'Created';
                  } else if (log.action === 'update') {
                    badgeBg = 'bg-amber-50 text-amber-700 border-amber-100';
                    ActionIcon = RefreshCw;
                    actionLabel = 'Updated';
                  } else if (log.action === 'delete') {
                    badgeBg = 'bg-red-50 text-red-700 border-red-100';
                    ActionIcon = Trash2;
                    actionLabel = 'Deleted';
                  }

                  // Find if the app still exists to allow linking
                  const targetApp = apps.find(a => a.name === log.appName || a.id === log.appId);

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${badgeBg}`}>
                          <ActionIcon className="h-3 w-3" />
                          <span>{actionLabel}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {log.appName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 font-medium">
                        <span className="inline-flex items-center gap-1.5 bg-slate-100/80 text-slate-600 px-2 py-1 rounded-lg">
                          <User className="h-3 w-3 text-slate-400" />
                          <span className="font-mono">{log.userEmail}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-500">
                        <div className="flex flex-col">
                          <span className="text-slate-700 font-bold">{getRelativeTime(log.timestamp)}</span>
                          <span className="text-[10px] text-slate-400">{formatFullDate(log.timestamp)}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {targetApp ? (
                          <button
                            onClick={() => onSelectApp && onSelectApp(targetApp.id)}
                            className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                            title="Locate app in directory"
                          >
                            <span>Locate</span>
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-1.5 py-0.5 rounded-md">
                            Deleted App
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Clear logs verification modal */}
      {isClearConfirmOpen && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-red-600 border-b border-slate-100 pb-3">
              <Trash2 className="h-5 w-5" />
              <h3 className="text-sm font-black uppercase tracking-wider">Clear Activity Log Stream?</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              This action will completely wipe all historical audit logs. This cannot be undone. To proceed, please enter the 2-digit confirmation code below:
            </p>
            <div className="flex flex-col items-center gap-3">
              <div className="text-3xl font-black tracking-widest text-slate-800 bg-slate-100 px-5 py-2.5 rounded-xl border border-slate-200 select-none font-mono">
                {clearConfirmCode}
              </div>
              <input
                type="text"
                maxLength={2}
                placeholder="--"
                value={clearInputCode}
                onChange={(e) => setClearInputCode(e.target.value.replace(/\D/g, ''))}
                className="w-20 text-center text-2xl font-black rounded-lg border border-slate-200 p-2 focus:border-indigo-500 focus:outline-none placeholder:text-slate-300 font-mono"
                autoFocus
              />
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setIsClearConfirmOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmClearLogs}
                disabled={clearInputCode !== clearConfirmCode}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                Clear History
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
