import React, { useState, useRef, useEffect } from 'react';
import { UserAccount } from '../types';
import { 
  Database, 
  Download, 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  Terminal, 
  ArrowRight, 
  Info, 
  FileText, 
  X, 
  Trash2, 
  RefreshCw,
  Clock,
  User,
  ShieldAlert
} from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';

interface AdminBackupRestoreViewProps {
  onExportBackup?: () => Promise<any>;
  onRestoreBackup?: (backupData: any, strategy: 'merge' | 'overwrite', logCallback: (msg: string) => void) => Promise<void>;
  onResetDatabase?: (logCallback: (msg: string) => void) => Promise<void>;
  currentUser: UserAccount | null;
}

export default function AdminBackupRestoreView({
  onExportBackup,
  onRestoreBackup,
  onResetDatabase,
  currentUser
}: AdminBackupRestoreViewProps) {
  // Export States
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  // Import/File States
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [backupData, setBackupData] = useState<any | null>(null);
  const [parsingError, setParsingError] = useState<string | null>(null);

  // Strategy State
  const [strategy, setStrategy] = useState<'merge' | 'overwrite'>('merge');

  // Execution/Log States
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreLogs, setRestoreLogs] = useState<string[]>([]);
  const [restoreSuccess, setRestoreSuccess] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // Confirm Modal State
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll terminal logs
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [restoreLogs]);

  // Handle Export
  const handleExport = async () => {
    if (!onExportBackup) return;
    setIsExporting(true);
    setExportError(null);
    setExportSuccess(null);
    try {
      const data = await onExportBackup();
      
      // Trigger file download
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ecosystem_backup_${new Date().toISOString().slice(0, 10)}_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportSuccess('Backup file exported and downloaded successfully!');
      setTimeout(() => setExportSuccess(null), 5000);
    } catch (err: any) {
      setExportError(err.message || 'System backup export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  // Drag handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = (selectedFile: File) => {
    if (selectedFile.type !== 'application/json' && !selectedFile.name.endsWith('.json')) {
      setParsingError('Invalid file type. Please upload a standard JSON backup file.');
      setBackupData(null);
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setParsingError(null);
    setBackupData(null);
    setRestoreSuccess(false);
    setRestoreError(null);
    setRestoreLogs([]);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);

        // Basic Schema Integrity Check
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Root level of JSON is not a valid object.');
        }
        if (!Array.isArray(parsed.apps) || !Array.isArray(parsed.tags) || !Array.isArray(parsed.users)) {
          throw new Error('Missing core backup directories. File must contain "apps", "tags", and "users" collections.');
        }

        setBackupData(parsed);
      } catch (err: any) {
        setParsingError(`Parsing Failed: ${err.message || 'Unable to decode JSON structure'}`);
        setFile(null);
        setBackupData(null);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleClearFile = () => {
    setFile(null);
    setBackupData(null);
    setParsingError(null);
    setRestoreSuccess(false);
    setRestoreError(null);
    setRestoreLogs([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Execute Restore operation
  const executeRestore = async () => {
    if (!onRestoreBackup || !backupData) return;
    setIsConfirmOpen(false);
    setIsRestoring(true);
    setRestoreError(null);
    setRestoreSuccess(false);
    setRestoreLogs([]);

    const log = (msg: string) => {
      const timestamp = new Date().toLocaleTimeString();
      setRestoreLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
    };

    try {
      await onRestoreBackup(backupData, strategy, log);
      setRestoreSuccess(true);
    } catch (err: any) {
      setRestoreError(err.message || 'Restoration process failed midway. Check logs.');
    } finally {
      setIsRestoring(false);
    }
  };

  const executeReset = async () => {
    if (!onResetDatabase) return;
    setIsResetConfirmOpen(false);
    setIsResetting(true);
    setRestoreError(null);
    setRestoreSuccess(false);
    setRestoreLogs([]);

    const log = (msg: string) => {
      const timestamp = new Date().toLocaleTimeString();
      setRestoreLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
    };

    try {
      await onResetDatabase(log);
      setRestoreSuccess(true);
    } catch (err: any) {
      setRestoreError(err.message || 'Database purge reset failed.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Information Header */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-5 flex gap-4 items-start">
        <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600 shrink-0">
          <Database className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
            System Backup & Recovery Utility
          </h3>
          <p className="text-xs text-slate-500 font-medium leading-relaxed">
            This module provides a dual-direction replication layer for the active platform registry. You can extract a complete database representation as an portable JSON backup, or restore previous states. Backups contain full directory definitions, custom tags, users profile accounts, and nested user application reviews.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export Panel */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Download className="h-4.5 w-4.5 text-slate-600" />
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                Export System Database
              </h4>
            </div>

            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Downloads a timestamped, structured JSON file of the active platform data. Excellent for disaster recovery prep, system migrations, or local offline audits.
            </p>

            <div className="bg-slate-50 border border-slate-200/60 rounded-lg p-3.5 space-y-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Included Collections</p>
              <ul className="text-xs text-slate-600 font-bold space-y-1.5 pl-1">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
                  <span>Applications Directory (<span className="font-mono text-indigo-600">apps</span>)</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
                  <span>Global Categories Registry (<span className="font-mono text-indigo-600">tags</span>)</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
                  <span>User Profiles & Accounts (<span className="font-mono text-indigo-600">users</span>)</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
                  <span>Ratings & Comments (<span className="font-mono text-indigo-600">reviews</span>)</span>
                </li>
              </ul>
            </div>

            {exportError && (
              <div className="flex items-center gap-2 bg-red-50 text-red-600 border border-red-100 rounded-lg p-3 text-xs font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{exportError}</span>
              </div>
            )}

            {exportSuccess && (
              <div className="flex items-center gap-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg p-3 text-xs font-medium animate-fade-in">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{exportSuccess}</span>
              </div>
            )}
          </div>

          <button
            onClick={handleExport}
            disabled={isExporting}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-3 px-4 rounded-lg text-xs font-bold transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 cursor-pointer shadow-sm shadow-slate-900/10"
          >
            {isExporting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Compiling Registry Data...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Download Full Backup (JSON)</span>
              </>
            )}
          </button>
        </div>

        {/* Import/Restore Panel */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <UploadCloud className="h-4.5 w-4.5 text-slate-600" />
            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
              Restore System Database
            </h4>
          </div>

          {/* Drag & Drop Area */}
          {!file ? (
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-all ${
                dragActive 
                  ? 'border-indigo-500 bg-indigo-50/40' 
                  : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                className="hidden"
              />
              <UploadCloud className="h-10 w-10 text-slate-400" />
              <p className="text-xs font-bold text-slate-600">Drag & drop your backup JSON file here</p>
              <p className="text-[10px] text-slate-400 font-medium">or click to browse local folders</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* File Info Card */}
              <div className="flex items-center justify-between gap-4 p-3 bg-slate-50 border border-slate-200/60 rounded-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-5 w-5 text-indigo-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-700 truncate">{file.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
                <button
                  onClick={handleClearFile}
                  disabled={isRestoring}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50 transition-all cursor-pointer disabled:opacity-50"
                  title="Remove file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Parsing Error */}
              {parsingError && (
                <div className="flex items-center gap-2 bg-red-50 text-red-600 border border-red-100 rounded-lg p-3 text-xs font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{parsingError}</span>
                </div>
              )}

              {/* Parsed Meta Information */}
              {backupData && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="p-3 bg-indigo-50/30 border border-indigo-100/50 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-indigo-600">
                        <Clock className="h-3.5 w-3.5" />
                        <span className="text-[9px] font-black uppercase tracking-wider">Export Date</span>
                      </div>
                      <p className="text-xs font-black text-slate-700">
                        {backupData.exportedAt ? new Date(backupData.exportedAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div className="p-3 bg-indigo-50/30 border border-indigo-100/50 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-indigo-600">
                        <User className="h-3.5 w-3.5" />
                        <span className="text-[9px] font-black uppercase tracking-wider">Exported By</span>
                      </div>
                      <p className="text-xs font-black text-slate-700 truncate">
                        {backupData.exportedBy || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Summary Checklist */}
                  <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3.5 space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Backup Content Checklist</p>
                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs font-bold text-slate-600 pl-1">
                      <div className="flex items-center justify-between">
                        <span>Applications:</span>
                        <span className="font-mono text-indigo-600">{backupData.apps?.length || 0}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Global Tags:</span>
                        <span className="font-mono text-indigo-600">{backupData.tags?.length || 0}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>User Profiles:</span>
                        <span className="font-mono text-indigo-600">{backupData.users?.length || 0}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Ratings/Reviews:</span>
                        <span className="font-mono text-indigo-600">{backupData.reviews?.length || 0}</span>
                      </div>
                    </div>
                  </div>

                  {/* Recovery Strategy selection */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Recovery Strategy</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setStrategy('merge')}
                        disabled={isRestoring}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          strategy === 'merge'
                            ? 'border-indigo-600 bg-indigo-50/20 text-indigo-950'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-black uppercase tracking-wider">Merge / Upsert</p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5 leading-normal">
                          Safely updates existing entries and appends new ones. Retains items already in Firestore.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStrategy('overwrite')}
                        disabled={isRestoring}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          strategy === 'overwrite'
                            ? 'border-red-600 bg-red-50/10 text-red-950'
                            : 'border-slate-200 text-slate-600 hover:border-red-100 hover:text-red-900'
                        }`}
                      >
                        <p className="text-xs font-black uppercase tracking-wider text-red-600 flex items-center gap-1">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          <span>Overwrite Purge</span>
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5 leading-normal">
                          Wipes out all current apps, reviews, tags, and users before importing. Fresh clone restore.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Restore Action Trigger */}
                  <button
                    onClick={() => setIsConfirmOpen(true)}
                    disabled={isRestoring}
                    className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm ${
                      strategy === 'overwrite'
                        ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/10'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/10'
                    }`}
                  >
                    <RefreshCw className={`h-4 w-4 ${isRestoring ? 'animate-spin' : ''}`} />
                    <span>Initiate Ecosystem Restoration</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Terminal logs panel */}
      {(restoreLogs.length > 0 || isRestoring) && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg space-y-3 animate-fade-in">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2 text-slate-400">
              <Terminal className="h-4 w-4 text-indigo-400" />
              <span className="text-[10px] font-black uppercase tracking-wider">System Recovery Console</span>
            </div>
            {isRestoring && (
              <span className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-400">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping"></span>
                <span>Writing Firestore Transactions...</span>
              </span>
            )}
          </div>

          <div className="bg-slate-950 font-mono text-[11px] text-emerald-400 rounded-lg p-3 h-52 overflow-y-auto space-y-1 flex flex-col scrollbar-thin scrollbar-thumb-slate-800">
            {restoreLogs.map((log, idx) => {
              const isError = log.includes('[Error]');
              const isSuccess = log.includes('[Success]');
              const isClean = log.includes('[Cleaning]');
              return (
                <div 
                  key={idx} 
                  className={`leading-normal whitespace-pre-wrap ${
                    isError ? 'text-red-400 font-bold' : isSuccess ? 'text-emerald-300 font-bold' : isClean ? 'text-yellow-400' : ''
                  }`}
                >
                  {log}
                </div>
              );
            })}
            <div ref={terminalEndRef} />
          </div>

          {restoreSuccess && (
            <div className="bg-emerald-950/40 text-emerald-300 border border-emerald-900/50 rounded-lg p-3 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
              <span>Restoration sequence executed successfully! Changes have been synchronized.</span>
            </div>
          )}

          {restoreError && (
            <div className="bg-red-950/40 text-red-300 border border-red-900/50 rounded-lg p-3 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4.5 w-4.5 shrink-0" />
              <span>Error during recovery: {restoreError}</span>
            </div>
          )}
        </div>
      )}

      {/* Danger Zone */}
      <div className="bg-red-50/50 border border-red-200 rounded-xl p-5 space-y-4">
        <div className="flex gap-4 items-start">
          <div className="p-2.5 bg-red-100 border border-red-200 rounded-lg text-red-600 shrink-0">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-red-800 uppercase tracking-wider">
              Danger Zone: Clean Slate System Reset
            </h3>
            <p className="text-xs text-red-600/80 font-medium leading-relaxed">
              This action will permanently wipe out all registered applications, global tags, reviews, comments, and user profiles (excluding your active admin account) from the live Firestore database. Use this before launching public services to ensure a completely fresh start.
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={() => setIsResetConfirmOpen(true)}
            disabled={isRestoring || isResetting}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white py-2.5 px-4 rounded-lg text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-sm shadow-red-600/10 font-sans"
          >
            <Trash2 className="h-4 w-4" />
            <span>Purge Database & Reset to Clean Slate</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {isConfirmOpen && (
        <ConfirmationModal
          isOpen={isConfirmOpen}
          onClose={() => setIsConfirmOpen(false)}
          onConfirm={executeRestore}
          title={strategy === 'overwrite' ? 'DANGER: Overwrite Purge & Restore?' : 'Confirm Ecosystem Restore?'}
          message={
            strategy === 'overwrite'
              ? `CRITICAL WARNING: This action is destructive. Selecting 'Overwrite Purge' will completely ERASE all existing applications, global tags, accounts (excluding your active admin account), and ratings from the live database, replacing them with the uploaded backup file. This cannot be undone.`
              : `Are you sure you want to restore the system registry using the 'Merge / Upsert' strategy? This will add any new records and update existing matching entries, leaving current records intact.`
          }
          actionLabel={strategy === 'overwrite' ? 'PURGE & RESTORE NOW' : 'Proceed with Restore'}
        />
      )}

      {/* Reset Confirmation Modal */}
      {isResetConfirmOpen && (
        <ConfirmationModal
          isOpen={isResetConfirmOpen}
          onClose={() => setIsResetConfirmOpen(false)}
          onConfirm={executeReset}
          title="CRITICAL: Purge Entire Database?"
          message="Are you absolutely sure you want to proceed? This will permanently delete ALL applications, categories/tags, comments, suggestions, activity logs, and staff/developer user accounts from the system. ONLY your active administrator account will be preserved. This operation is destructive and CANNOT be undone."
          actionLabel="YES, PURGE AND RESET NOW"
          type="quadratic"
        />
      )}
    </div>
  );
}
