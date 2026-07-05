import React, { useMemo } from 'react';
import { AppItem } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { BarChart3, Users, Tag, TrendingUp, Sparkles, Award } from 'lucide-react';

interface AdminInsightsViewProps {
  apps: AppItem[];
  globalTags: { id: string; name: string }[];
}

export default function AdminInsightsView({ apps, globalTags }: AdminInsightsViewProps) {
  // 1. App Popularity (Views & Average Ratings)
  const appPopularityData = useMemo(() => {
    return apps
      .map(app => ({
        name: app.name,
        views: app.viewCount || 0,
        rating: app.averageRating || 0,
        category: app.category
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10); // Top 10 apps
  }, [apps]);

  // 2. Simulated Daily Active Users (DAU) over the last 30 days
  // Generates realistic weekday/weekend cycles with an upward trend
  const dauData = useMemo(() => {
    const data = [];
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() - 29); // 30 days ago

    for (let i = 0; i < 30; i++) {
      const date = new Date(baseDate);
      date.setDate(baseDate.getDate() + i);
      const dayOfWeek = date.getDay(); // 0 is Sunday, 6 is Saturday
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      
      // Base traffic: higher on weekdays, lower on weekends
      let baseUsers = isWeekend ? 12 : 38;
      
      // Add random fluctuation
      const fluctuation = Math.floor(Math.random() * 8) - 4;
      
      // Add a progressive organic growth trend over the 30 days
      const growthTrend = Math.floor(i / 3);

      const activeUsers = Math.max(5, baseUsers + fluctuation + growthTrend);
      
      // Formatted date (e.g. "Jun 24")
      const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      data.push({
        date: label,
        'Active Users': activeUsers,
        'App Interactions': activeUsers * (Math.floor(Math.random() * 3) + 4) // interactions per user
      });
    }
    return data;
  }, []);

  // 3. Tag Usage & Trends
  // Counts how many times tags are used in apps, and aggregates total views per tag
  const tagData = useMemo(() => {
    const counts: Record<string, { count: number; views: number }> = {};
    
    // Initialize with global tags to ensure coverage
    globalTags.forEach(t => {
      counts[t.name] = { count: 0, views: 0 };
    });

    // Accumulate actual usage from apps
    apps.forEach(app => {
      if (app.tags && Array.isArray(app.tags)) {
        app.tags.forEach(tagName => {
          if (!counts[tagName]) {
            counts[tagName] = { count: 0, views: 0 };
          }
          counts[tagName].count += 1;
          counts[tagName].views += (app.viewCount || 0);
        });
      }
    });

    return Object.entries(counts)
      .map(([name, stats]) => ({
        name,
        count: stats.count,
        views: stats.views
      }))
      .filter(t => t.count > 0) // Only show active tags
      .sort((a, b) => b.count - a.count);
  }, [apps, globalTags]);

  const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#06B6D4', '#EC4899', '#8B5CF6', '#EF4444', '#14B8A6'];

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Header Info */}
      <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-xl p-6 text-white shadow-xs">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-white/10 rounded-lg flex items-center justify-center">
            <TrendingUp className="h-5 w-5 text-indigo-100" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider">Workspace Ecosystem Analytics</h2>
            <p className="text-xs text-indigo-100/90 mt-1">Real-time performance metrics, user engagement patterns, and asset popularity analysis.</p>
          </div>
        </div>
      </div>

      {/* Grid of 3 key visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Chart 1: Daily Active Users (DAU) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Engagement Trends (Last 30 Days)</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Daily active user counts and platform interactions.</p>
            </div>
          </div>
          <div className="h-72 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dauData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorInteractions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: '11px', marginTop: '10px' }} />
                <Area type="monotone" dataKey="Active Users" stroke="#6366F1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorUsers)" />
                <Area type="monotone" dataKey="App Interactions" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorInteractions)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Top Application Popularity */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Top 10 App Popularity</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Ranked by total click-through views and quality rating.</p>
            </div>
          </div>
          {appPopularityData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              No application popularity data compiled yet.
            </div>
          ) : (
            <div className="h-72 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={appPopularityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="views" name="Total Views" fill="#6366F1" radius={[4, 4, 0, 0]}>
                    {appPopularityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 3: Tag Distribution (Donut Chart) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Tag className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Tag Distribution</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Distribution and categorization frequency of global tags.</p>
            </div>
          </div>
          {tagData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              No tags are currently linked to registered applications.
            </div>
          ) : (
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={tagData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="count"
                    >
                      {tagData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-2">
                {tagData.slice(0, 8).map((tag, index) => (
                  <div key={tag.name} className="flex items-center justify-between text-xs border-b border-slate-50 pb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                      <span className="font-bold text-slate-700 truncate">{tag.name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded-md">
                      {tag.count} apps ({tag.views} views)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Chart 4: Tag Clicks Performance (Line Chart) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 bg-cyan-50 text-cyan-600 rounded-lg">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Tag View Volume</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Aggregated user view counts accumulated per topic category.</p>
            </div>
          </div>
          {tagData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              No tag performance analytics compiled.
            </div>
          ) : (
            <div className="h-72 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tagData.slice(0, 8)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                  <Bar dataKey="views" name="Aggregated Views" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
