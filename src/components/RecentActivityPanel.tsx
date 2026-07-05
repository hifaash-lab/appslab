import React from 'react';
import { AppItem } from '../types';
import LucideIcon from './LucideIcon';
import { Clock, PlusCircle, RefreshCw, AlertCircle } from 'lucide-react';

interface RecentActivityPanelProps {
  apps: AppItem[];
  onSelectApp?: (app: AppItem) => void;
}

export default function RecentActivityPanel({ apps, onSelectApp }: RecentActivityPanelProps) {
  // Sort all apps by last activity (updatedAt or createdAt) descending
  const sortedApps = [...apps].sort((a, b) => {
    const timeA = a.updatedAt || a.createdAt;
    const timeB = b.updatedAt || b.createdAt;
    return timeB - timeA;
  });

  const recentApps = sortedApps.slice(0, 5);
  const latestApp = recentApps[0];

  // Check if there was any update/creation in the last 7 days
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const hasRecentActivity = latestApp && (Math.max(latestApp.updatedAt || 0, latestApp.createdAt || 0) >= Date.now() - SEVEN_DAYS_MS);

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

  const lastUpdateTime = latestApp ? new Date(latestApp.updatedAt || latestApp.createdAt).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }) : 'Never';

  return (
    <div id="recent-activity-panel" className="bg-white rounded-xl overflow-hidden transition-all duration-200">
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-indigo-600 animate-pulse" />
          <h3 className="text-xs font-black uppercase tracking-[0.15em] text-slate-700">Ecosystem Activity Stream</h3>
        </div>
        {hasRecentActivity ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 animate-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            ACTIVE FEED
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
            7D DORMANT
          </span>
        )}
      </div>

      <div className="p-4">
        {!hasRecentActivity ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="h-10 w-10 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mb-2.5">
              <AlertCircle className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-slate-700">Nothing new</p>
            <p className="text-[11px] text-slate-400 max-w-xs mt-1 leading-normal">
              last update was on: <span className="font-bold text-slate-600">{lastUpdateTime}</span>
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentApps.map((app) => {
              const isUpdated = app.updatedAt && app.updatedAt > app.createdAt;
              const actionTime = app.updatedAt || app.createdAt;
              const actionLabel = isUpdated ? 'Updated' : 'Created';
              const badgeBg = isUpdated ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
              const IconComponent = isUpdated ? RefreshCw : PlusCircle;

              return (
                <div 
                  key={app.id} 
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 group hover:bg-slate-50/50 -mx-4 px-4 transition-all rounded-lg cursor-pointer"
                  onClick={() => onSelectApp && onSelectApp(app)}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                      <LucideIcon name={app.icon} className="h-4 w-4 text-slate-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                        {app.name}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="capitalize">{app.category} App</span>
                        <span>•</span>
                        <span>{getRelativeTime(actionTime)}</span>
                        {app.createdByEmail && (
                          <>
                            <span>•</span>
                            <span className="truncate max-w-[120px]" title={app.createdByEmail}>by {app.createdByEmail.split('@')[0]}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border shrink-0 ${badgeBg}`}>
                    <IconComponent className="h-2.5 w-2.5" />
                    {actionLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
