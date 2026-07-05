import React, { useState } from 'react';
import { AppItem, GlobalSettings } from '../types';
import LucideIcon from './LucideIcon';
import { Edit2, Trash2, ExternalLink, Star, Eye, Tag, TrendingUp } from 'lucide-react';
import { db } from '../lib/firebase';
import { doc, updateDoc, increment } from 'firebase/firestore';
import ReviewModal from './ReviewModal';
import { useTheme } from '../context/ThemeContext';

// Helper function to darken a light hex shade for backgrounds, borders, or text colors
function darkenHexColor(hex: string, percent: number): string {
  let c = hex.trim();
  if (c.startsWith('#')) {
    c = c.substring(1);
  }
  if (c.length === 3) {
    c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  }
  if (c.length !== 6) {
    return hex;
  }
  let r = parseInt(c.substring(0, 2), 16);
  let g = parseInt(c.substring(2, 4), 16);
  let b = parseInt(c.substring(4, 6), 16);
  
  r = Math.max(0, Math.min(255, Math.floor(r * (1 - percent / 100))));
  g = Math.max(0, Math.min(255, Math.floor(g * (1 - percent / 100))));
  b = Math.max(0, Math.min(255, Math.floor(b * (1 - percent / 100))));
  
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

// Helper function to lighten a hex shade
function lightenHexColor(hex: string, percent: number): string {
  let c = hex.trim();
  if (c.startsWith('#')) {
    c = c.substring(1);
  }
  if (c.length === 3) {
    c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  }
  if (c.length !== 6) {
    return hex;
  }
  let r = parseInt(c.substring(0, 2), 16);
  let g = parseInt(c.substring(2, 4), 16);
  let b = parseInt(c.substring(4, 6), 16);
  
  r = Math.max(0, Math.min(255, Math.floor(r + (255 - r) * (percent / 100))));
  g = Math.max(0, Math.min(255, Math.floor(g + (255 - g) * (percent / 100))));
  b = Math.max(0, Math.min(255, Math.floor(b + (255 - b) * (percent / 100))));
  
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

// Check if a hex color is dark/vibrant
function isColorDark(hex: string): boolean {
  let c = hex.trim();
  if (c.startsWith('#')) {
    c = c.substring(1);
  }
  if (c.length === 3) {
    c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  }
  if (c.length !== 6) {
    return false;
  }
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  
  // Standard relative luminance formula
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance < 170; // Vibrant/dark if relative luminance is lower
}

interface AppCardProps {
  key?: any;
  app: AppItem;
  canEdit: boolean;
  onEdit: (app: AppItem) => void;
  onDelete: (id: string) => void;
  currentUser: any;
  isPopular?: boolean;
  onViewTrends?: (app: AppItem) => void;
  globalSettings?: GlobalSettings;
}

export default function AppCard({ app, canEdit, onEdit, onDelete, currentUser, isPopular, onViewTrends, globalSettings }: AppCardProps) {
  const { name, icon, description, category, url, tags } = app;
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isNameHovered, setIsNameHovered] = useState(false);

  const { isDarkMode } = useTheme();

  const showRatingsReviews = 
    (currentUser?.role === 'admin' || currentUser?.role === 'developer') ||
    !globalSettings?.disablePublicRatingsReviews;

  const showViews =
    (currentUser?.role === 'admin' || currentUser?.role === 'developer') ||
    !globalSettings?.disablePublicViews;

  const baseColor = app.color || (category === 'super' ? '#EEF2FF' : category === 'simple' ? '#ECFDF5' : category === 'other' ? '#EFF6FF' : '#F8FAFC');

  const isDark = isColorDark(baseColor);

  // Icon block styles
  const iconBg = isDark
    ? (isHovered ? lightenHexColor(baseColor, 12) : baseColor)
    : (isHovered ? darkenHexColor(baseColor, 12) : baseColor);

  const iconText = isDark
    ? '#FFFFFF'
    : (isHovered ? darkenHexColor(baseColor, 75) : darkenHexColor(baseColor, 55));

  const iconBorder = isDark
    ? (isHovered ? lightenHexColor(baseColor, 20) : baseColor)
    : (isHovered ? darkenHexColor(baseColor, 20) : darkenHexColor(baseColor, 8));

  // Card outer border
  const cardBorderColor = isHovered
    ? (isDark ? baseColor : darkenHexColor(baseColor, 25))
    : (isDarkMode ? '#334155' : '#E2E8F0');

  // Title text color
  const titleColor = isHovered
    ? (isDark ? baseColor : darkenHexColor(baseColor, 65))
    : (isDarkMode ? '#F8FAFC' : '#1E293B');

  // Accent links/text
  const accentColor = isHovered
    ? (isDark ? baseColor : darkenHexColor(baseColor, 65))
    : (isDarkMode ? '#818CF8' : '#4F46E5');

  const handleCardClick = async (e: React.MouseEvent) => {
    // Prevent navigating if clicking admin buttons or reviews button
    const target = e.target as HTMLElement;
    if (target.closest('.admin-btn') || target.closest('.review-btn')) {
      return;
    }

    // Dynamic, secure increment of view count in Firestore
    try {
      await updateDoc(doc(db, 'apps', app.id), {
        viewCount: increment(1)
      });
    } catch (err) {
      console.warn('Could not update view count (perhaps offline or uninitialized):', err);
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Popular Badge Component
  const popularBadge = isPopular && (
    <span className="absolute -top-1.5 -right-1.5 z-10 inline-flex items-center justify-center bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 text-white rounded-full p-1.5 shadow-md animate-pulse border border-amber-300" title="Popular Application">
      <Star className="h-2.5 w-2.5 fill-white text-white" />
    </span>
  );

  if (category === 'super') {
    // Largest Size: Super App Card - row style with hover translate, lift, shadow, and badges
    return (
      <>
        <div
          id={`app-card-${app.id}`}
          onClick={handleCardClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="group relative bg-white dark:bg-slate-900 rounded-2xl border p-6 flex flex-col md:flex-row gap-6 shadow-sm hover:shadow-xl hover:-translate-y-1.5 hover:scale-[1.02] transition-all duration-300 ease-out cursor-pointer"
          style={{
            borderColor: cardBorderColor
          }}
        >
          {popularBadge}

          <div 
            className="w-20 h-20 md:w-24 md:h-24 rounded-2xl flex items-center justify-center shrink-0 border-2 transition-all duration-300 group-hover:scale-105"
            style={{
              backgroundColor: iconBg,
              color: iconText,
              borderColor: iconBorder
            }}
          >
            <LucideIcon name={icon} className="w-10 h-10 md:w-12 md:h-12 stroke-[2.5]" />
          </div>
          
          <div className="flex-1 flex flex-col justify-between min-w-0">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 relative">
                  <div 
                    className="relative inline-block max-w-full"
                    onMouseEnter={() => setIsNameHovered(true)}
                    onMouseLeave={() => setIsNameHovered(false)}
                  >
                    <h3 className="text-xl font-black text-slate-800 tracking-tight transition-colors truncate leading-tight cursor-help"
                        style={{ color: titleColor }}>
                      {name}
                    </h3>
                    {isNameHovered && description && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-slate-900/95 backdrop-blur-md text-white text-[11px] font-medium rounded-xl shadow-xl z-55 pointer-events-none border border-slate-700/50 transition-all duration-200 animate-fade-in text-center normal-case tracking-normal">
                        {description}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900/95" />
                      </div>
                    )}
                  </div>
                  
                  {/* Rating Stars & View Trends Summary Row */}
                  {(showRatingsReviews || showViews) && (
                    <div className="flex items-center gap-1.5 mt-1.5 text-xs font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 w-max select-none">
                      {showRatingsReviews && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowReviewModal(true);
                          }}
                          className="flex items-center gap-1.5 hover:text-indigo-600 transition-colors cursor-pointer"
                          title="View all reviews"
                        >
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3 w-3 ${
                                  star <= Math.round(app.averageRating || 0)
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                          <span>{app.averageRating ? app.averageRating.toFixed(1) : '0.0'}</span>
                          <span className="text-slate-400 font-medium">({app.ratingCount || 0})</span>
                        </button>
                      )}

                      {showRatingsReviews && showViews && (
                        <span className="text-slate-300 font-normal">|</span>
                      )}

                      {showViews && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onViewTrends) onViewTrends(app);
                          }}
                          className="flex items-center gap-1 hover:text-indigo-600 hover:bg-white rounded-md px-1.5 py-0.5 transition-all cursor-pointer"
                          title="View 7-day usage trends"
                        >
                          <Eye className="h-3 w-3 text-slate-400" />
                          <span className="text-slate-400 font-medium">{app.viewCount || 0} views</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-2 shrink-0 ml-2">
                  {/* Launcher Icon on Top Right */}
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 shadow-xs transition-all duration-300 group-hover:scale-110"
                    style={{ 
                      color: accentColor,
                      borderColor: isHovered ? accentColor : undefined,
                      backgroundColor: isHovered ? `${accentColor}15` : undefined 
                    }}
                    title="Launch Application"
                  >
                    <ExternalLink className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>

                  {canEdit && (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(app);
                        }}
                        className="admin-btn flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 transition-colors cursor-pointer"
                        title="Edit App"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(app.id);
                        }}
                        className="admin-btn flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500 hover:bg-red-50 hover:text-red-600 border border-slate-200 transition-colors cursor-pointer"
                        title="Delete App"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              <p className="text-sm text-slate-500 font-medium leading-relaxed mt-2.5 line-clamp-2">
                {description}
              </p>
            </div>
          </div>
        </div>

        {showReviewModal && (
          <ReviewModal
            app={app}
            currentUser={currentUser}
            onClose={() => setShowReviewModal(false)}
          />
        )}
      </>
    );
  }

  if (category === 'simple' || category === 'other') {
    // Medium Size: Simple App Card - flex row with hover translate, lift, and stars
    return (
      <>
        <div
          id={`app-card-${app.id}`}
          onClick={handleCardClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="group relative bg-white dark:bg-slate-900 p-4 rounded-xl border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-lg hover:-translate-y-1 hover:scale-[1.01] transition-all duration-300 ease-out cursor-pointer"
          style={{
            borderColor: cardBorderColor
          }}
        >
          {popularBadge}

          <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
            <div 
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 shadow-2xs group-hover:scale-105 border"
              style={{
                backgroundColor: iconBg,
                color: iconText,
                borderColor: iconBorder
              }}
            >
              <LucideIcon name={icon} className="w-6 h-6 stroke-[2.5]" />
            </div>
            
            <div className="min-w-0 flex-1 relative">
              {/* Row 1: Name with Hover description tooltip */}
              <div 
                className="relative inline-block max-w-full"
                onMouseEnter={() => setIsNameHovered(true)}
                onMouseLeave={() => setIsNameHovered(false)}
              >
                <h4 className="font-black text-slate-800 text-sm truncate transition-colors leading-tight cursor-help"
                    style={{ color: titleColor }}>
                  {name}
                </h4>
                {isNameHovered && description && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-slate-900/95 backdrop-blur-md text-white text-[11px] font-medium rounded-xl shadow-xl z-55 pointer-events-none border border-slate-700/50 transition-all duration-200 animate-fade-in text-center normal-case tracking-normal">
                    {description}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900/95" />
                  </div>
                )}
              </div>

              {globalSettings?.showSimpleOtherDescriptions && description && (
                <p className="text-[11px] text-slate-500 font-medium truncate mt-1 max-w-xs sm:max-w-md lg:max-w-lg leading-relaxed select-none" title={description}>
                  {description}
                </p>
              )}

              {/* Connected Rating, reviews, and views Bar */}
              {(showRatingsReviews || showViews) && (
                <div className="flex items-center gap-1.5 mt-1.5 text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-2 py-0.5 w-max select-none">
                  {showRatingsReviews && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowReviewModal(true);
                      }}
                      className="review-btn flex items-center gap-1 hover:text-emerald-600 transition-colors cursor-pointer"
                      title="View reviews"
                    >
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <span>{app.averageRating ? app.averageRating.toFixed(1) : '0.0'}</span>
                      <span className="text-slate-400 font-medium">({app.ratingCount || 0})</span>
                    </button>
                  )}

                  {showRatingsReviews && showViews && (
                    <span className="text-slate-300 font-normal">|</span>
                  )}

                  {showViews && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onViewTrends) onViewTrends(app);
                      }}
                      className="flex items-center gap-1 hover:text-indigo-600 transition-colors cursor-pointer"
                      title="View 7-day usage trends"
                    >
                      <Eye className="h-3 w-3 text-slate-400" />
                      <span className="text-slate-400 font-medium">{app.viewCount || 0} views</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 border-t border-slate-50 sm:border-0 pt-2 sm:pt-0">
            <div className="flex items-center gap-1.5 ml-auto">
              {canEdit && (
                <div className="flex gap-1 admin-btn">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(app);
                    }}
                    className="admin-btn flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-colors cursor-pointer"
                    title="Edit App"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(app.id);
                    }}
                    className="admin-btn flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                    title="Delete App"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <ExternalLink className="h-4 w-4 text-slate-400 transition-colors"
                            style={{ color: accentColor }} />
            </div>
          </div>
        </div>

        {showReviewModal && (
          <ReviewModal
            app={app}
            currentUser={currentUser}
            onClose={() => setShowReviewModal(false)}
          />
        )}
      </>
    );
  }

  // Smallest Size: Useful Links - hover lift & slide
  return (
    <>
      <div
        id={`app-card-${app.id}`}
        onClick={handleCardClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="group relative bg-slate-50 dark:bg-slate-900 border rounded-xl p-3 flex items-center justify-between gap-3 hover:bg-white dark:hover:bg-slate-800 hover:-translate-y-0.5 hover:scale-[1.01] hover:shadow-md transition-all duration-300 ease-out cursor-pointer"
        style={{
          borderColor: cardBorderColor
        }}
      >
        {popularBadge}

        <div className="flex items-center gap-3 min-w-0 flex-1 relative overflow-visible">
          <div 
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 border"
            style={{
              backgroundColor: iconBg,
              color: iconText,
              borderColor: iconBorder
            }}
          >
            <LucideIcon name={icon} className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="relative overflow-visible flex-1 min-w-0">
            <div 
              className="relative inline-block max-w-full"
              onMouseEnter={() => setIsNameHovered(true)}
              onMouseLeave={() => setIsNameHovered(false)}
            >
              <span className="text-xs font-black text-slate-700 truncate transition-colors block leading-tight cursor-help"
                    style={{ color: titleColor }}>
                {name}
              </span>
              {isNameHovered && description && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-slate-900/95 backdrop-blur-md text-white text-[10px] font-medium rounded-xl shadow-xl z-55 pointer-events-none border border-slate-700/50 transition-all duration-200 animate-fade-in text-center normal-case tracking-normal">
                  {description}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900/95" />
                </div>
              )}
            </div>
            
            {/* Connected Mini Star reviews trigger & Views trends trigger */}
            {(showRatingsReviews || showViews) && (
              <div className="flex items-center gap-1.5 mt-1 text-[9px] font-bold text-slate-400 bg-slate-100/50 border border-slate-200/30 rounded-md px-1.5 py-0.5 w-max select-none">
                {showRatingsReviews && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowReviewModal(true);
                    }}
                    className="review-btn flex items-center gap-0.5 hover:text-amber-600 cursor-pointer"
                    title="View reviews"
                  >
                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                    <span>{app.averageRating ? app.averageRating.toFixed(1) : '0.0'}</span>
                    <span className="text-slate-400">({app.ratingCount || 0})</span>
                  </button>
                )}

                {showRatingsReviews && showViews && (
                  <span className="text-slate-300 font-normal">|</span>
                )}

                {showViews && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onViewTrends) onViewTrends(app);
                    }}
                    className="flex items-center gap-0.5 hover:text-indigo-600 cursor-pointer"
                    title="View 7-day usage trends"
                  >
                    <Eye className="h-2.5 w-2.5 text-slate-400" />
                    <span>{app.viewCount || 0}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {canEdit && (
            <div className="flex gap-1 admin-btn">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(app);
                }}
                className="admin-btn flex h-6 w-6 items-center justify-center rounded-md bg-white border border-slate-200 text-slate-500 hover:bg-amber-50 hover:text-amber-600 transition-colors cursor-pointer"
                title="Edit Link"
              >
                <Edit2 className="h-3 w-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(app.id);
                }}
                className="admin-btn flex h-6 w-6 items-center justify-center rounded-md bg-white border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                title="Delete Link"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          )}
          <ExternalLink className="w-3.5 h-3.5 text-slate-400 transition-colors"
                        style={{ color: accentColor }} />
        </div>
      </div>

      {showReviewModal && (
        <ReviewModal
          app={app}
          currentUser={currentUser}
          onClose={() => setShowReviewModal(false)}
        />
      )}
    </>
  );
}
