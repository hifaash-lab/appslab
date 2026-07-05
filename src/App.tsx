import React, { useState, useEffect } from 'react';
import { app, db, auth } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  getDocs,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  getDoc,
  writeBatch
} from 'firebase/firestore';
import { AppItem, UserAccount, GlobalSettings } from './types';
import { DEFAULT_APPS } from './data';
import { useTheme } from './context/ThemeContext';
import AppCard from './components/AppCard';
import AppFormModal from './components/AppFormModal';
import EmptyState from './components/EmptyState';
import LoginFormModal from './components/LoginFormModal';
import TeamManagement from './components/TeamManagement';
import AdminControlCenter from './components/AdminControlCenter';
import ConfirmationModal from './components/ConfirmationModal';
import GeminiChatbot from './components/GeminiChatbot';
import ChangePasswordModal from './components/ChangePasswordModal';
import SuggestionModal from './components/SuggestionModal';
import AdminSuggestionsView from './components/AdminSuggestionsView';
import AdminActivityLogView from './components/AdminActivityLogView';
import RecentActivityPanel from './components/RecentActivityPanel';
import UsageTrendsModal from './components/UsageTrendsModal';
import {
  Sparkles,
  Layers,
  Link,
  Plus,
  LogIn,
  LogOut,
  Settings,
  Users,
  Grid,
  Loader2,
  Lock,
  Compass,
  ArrowUpRight,
  ShieldAlert,
  SlidersHorizontal,
  Search,
  X,
  Tag,
  Key,
  MessageSquare,
  Bell,
  Clock,
  Sun,
  Moon
} from 'lucide-react';

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (0 <= h && h < 60) {
    r = c; g = x; b = 0;
  } else if (60 <= h && h < 120) {
    r = x; g = c; b = 0;
  } else if (120 <= h && h < 180) {
    r = 0; g = c; b = x;
  } else if (180 <= h && h < 240) {
    r = 0; g = x; b = c;
  } else if (240 <= h && h < 300) {
    r = x; g = 0; b = c;
  } else if (300 <= h && h < 360) {
    r = c; g = 0; b = x;
  }

  const rHex = Math.round((r + m) * 255).toString(16).padStart(2, '0');
  const gHex = Math.round((g + m) * 255).toString(16).padStart(2, '0');
  const bHex = Math.round((b + m) * 255).toString(16).padStart(2, '0');

  return `#${rHex}${gHex}${bHex}`;
}

function generateDynamicStyle(primaryHex: string): string {
  if (!primaryHex || !primaryHex.startsWith('#')) return '';
  try {
    const { h, s } = hexToHsl(primaryHex);
    const shades = {
      50: hslToHex(h, s, 97),
      100: hslToHex(h, s, 92),
      200: hslToHex(h, s, 84),
      300: hslToHex(h, s, 74),
      400: hslToHex(h, s, 62),
      500: hslToHex(h, s, 50),
      600: primaryHex,
      700: hslToHex(h, s, 38),
      800: hslToHex(h, s, 28),
      900: hslToHex(h, s, 18),
      950: hslToHex(h, s, 10),
    };

    return `
      :root {
        --color-indigo-50: ${shades[50]} !important;
        --color-indigo-100: ${shades[100]} !important;
        --color-indigo-200: ${shades[200]} !important;
        --color-indigo-300: ${shades[300]} !important;
        --color-indigo-400: ${shades[400]} !important;
        --color-indigo-500: ${shades[500]} !important;
        --color-indigo-600: ${shades[600]} !important;
        --color-indigo-700: ${shades[700]} !important;
        --color-indigo-800: ${shades[800]} !important;
        --color-indigo-900: ${shades[900]} !important;
        --color-indigo-950: ${shades[950]} !important;

        --color-primary-50: ${shades[50]} !important;
        --color-primary-500: ${shades[500]} !important;
        --color-primary-600: ${shades[600]} !important;
        --color-primary-700: ${shades[700]} !important;
      }

      @keyframes gradient-shift {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      @keyframes text-glow {
        0%, 100% { text-shadow: 0 0 5px rgba(255,255,255,0.4), 0 0 10px rgba(255,255,255,0.2); opacity: 0.92; }
        50% { text-shadow: 0 0 15px rgba(255,255,255,0.8), 0 0 25px rgba(255,255,255,0.5); opacity: 1; }
      }
      @keyframes cyber-glow {
        0%, 100% { text-shadow: 0 0 6px #06b6d4, 0 0 15px #06b6d4; color: #e0f7fa; }
        50% { text-shadow: 0 0 12px #d946ef, 0 0 24px #d946ef; color: #fdf2ff; }
      }
      @keyframes golden-shimmer {
        0% { background-position: -200% 0; }
        100% { background-position: 200% 0; }
      }
      @keyframes soft-pulse {
        0%, 100% { filter: brightness(0.98); }
        50% { filter: brightness(1.05); }
      }
      
      .theme-banner-aurora {
        background: linear-gradient(270deg, #1e1b4b, #4c1d95, #311042, #1e1b4b) !important;
        background-size: 400% 400% !important;
        animation: gradient-shift 15s ease infinite !important;
      }
      .theme-banner-aurora .theme-text {
        color: #f3e8ff !important;
        animation: text-glow 4s ease-in-out infinite !important;
      }

      .theme-banner-sunset {
        background: linear-gradient(270deg, #ff7e5f, #feb47b, #ff7e5f) !important;
        background-size: 300% 300% !important;
        animation: gradient-shift 10s ease infinite, soft-pulse 5s ease-in-out infinite !important;
      }
      .theme-banner-sunset .theme-text {
        color: #4a0404 !important;
        font-weight: 900 !important;
        text-shadow: 0 1px 2px rgba(255,255,255,0.3) !important;
      }

      .theme-banner-cyber {
        background: radial-gradient(circle at center, #090d16 0%, #030712 100%) !important;
        box-shadow: inset 0 0 20px rgba(6, 182, 212, 0.15) !important;
      }
      .theme-banner-cyber .theme-text {
        font-family: monospace !important;
        animation: cyber-glow 3s ease-in-out infinite !important;
      }

      .theme-banner-emerald {
        background: linear-gradient(270deg, #022c22, #047857, #065f46, #022c22) !important;
        background-size: 400% 400% !important;
        animation: gradient-shift 12s ease infinite !important;
      }
      .theme-banner-emerald .theme-text {
        color: #ecfdf5 !important;
        animation: text-glow 5s ease-in-out infinite !important;
      }

      .theme-banner-electric {
        background: linear-gradient(270deg, #6d28d9, #ec4899, #6d28d9) !important;
        background-size: 200% 200% !important;
        animation: gradient-shift 6s ease infinite !important;
      }
      .theme-banner-electric .theme-text {
        color: #ffffff !important;
        text-shadow: 0 0 8px rgba(255,255,255,0.8) !important;
      }

      .theme-banner-gold {
        background: linear-gradient(270deg, #451a03, #b45309, #d97706, #451a03) !important;
        background-size: 400% 400% !important;
        animation: gradient-shift 14s ease infinite !important;
      }
      .theme-banner-gold .theme-text {
        color: transparent !important;
        background: linear-gradient(90deg, #fef08a, #ffffff, #fef08a, #f59e0b, #fef08a) !important;
        background-size: 200% auto !important;
        -webkit-background-clip: text !important;
        background-clip: text !important;
        animation: golden-shimmer 4s linear infinite !important;
        font-weight: 900 !important;
      }

      .theme-banner-royal {
        background: linear-gradient(270deg, #1e3a8a, #5b21b6, #1e3a8a) !important;
        background-size: 300% 300% !important;
        animation: gradient-shift 12s ease infinite !important;
      }
      .theme-banner-royal .theme-text {
        color: transparent !important;
        background: linear-gradient(90deg, #e2e8f0, #ffffff, #94a3b8, #e2e8f0) !important;
        background-size: 200% auto !important;
        -webkit-background-clip: text !important;
        background-clip: text !important;
        animation: golden-shimmer 5s linear infinite !important;
      }
    `;
  } catch (e) {
    console.error('Error generating dynamic style:', e);
    return '';
  }
}

export default function App() {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const [apps, setApps] = useState<AppItem[]>([]);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals state
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isSuggestionOpen, setIsSuggestionOpen] = useState(false);
  const [isAppFormOpen, setIsAppFormOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<AppItem | null>(null);
  const [trendsApp, setTrendsApp] = useState<AppItem | null>(null);
  const [showActivityDropdown, setShowActivityDropdown] = useState(false);

  // App Deletion Confirmation Modal States
  const [appToDelete, setAppToDelete] = useState<string | null>(null);
  const [appToDeleteName, setAppToDeleteName] = useState<string>('');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  // Global tags registry
  const [globalTags, setGlobalTags] = useState<{ id: string; name: string }[]>([]);

  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'library' | 'control' | 'team' | 'feedbacks' | 'activity'>('library');

  // Status banners
  const [syncing, setSyncing] = useState(false);

  // Global Office Settings
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>({
    officeLogo: '',
    officeName: 'CORE STACK',
    officeAddress: 'NORTH NILANDHEATHOLHU BRANCH',
    customMessage: 'Integrated Application Ecosystem',
    messageTextColor: '#1e1b4b',
    messageBgColor: '#e0e7ff',
    primaryColor: '#4f46e5',
    messageTheme: 'plain',
    disablePublicRatingsReviews: false,
    disablePublicViews: false,
    showSimpleOtherDescriptions: false,
  });

  // Database auto-seeding has been completely disabled to support a clean, public launch with no mock data.
  // The system starts with a pristine empty database directory ready for live applications.

  useEffect(() => {
    let unsubscribeUserDoc: (() => void) | null = null;

    // 1. Real-time Firebase Auth tracking
    const unsubscribeAuth = onAuthStateChanged(auth, async (authUser) => {
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
        unsubscribeUserDoc = null;
      }

      if (authUser) {
        try {
          const emailKey = (authUser.email || authUser.uid || '').toLowerCase();
          if (!emailKey) return;
          const userDocRef = doc(db, 'users', emailKey);

          unsubscribeUserDoc = onSnapshot(userDocRef, async (docSnap) => {
            if (docSnap.exists()) {
              setCurrentUser({ id: docSnap.id, ...docSnap.data() } as UserAccount);
            } else {
              // Only allow self-repair/bootstrap for the primary admin email
              if (emailKey === 'ihifaash@gmail.com') {
                const newProfile: UserAccount = {
                  id: emailKey,
                  uid: authUser.uid,
                  email: authUser.email || emailKey,
                  name: authUser.displayName || emailKey.split('@')[0],
                  role: 'admin',
                  password: 'password123', // Initial fallback reference password
                  createdAt: Date.now()
                };
                await setDoc(userDocRef, newProfile);
                await setDoc(doc(db, 'usernames', 'ihifaash'), {
                  email: 'ihifaash@gmail.com'
                });
                setCurrentUser(newProfile);
              } else {
                // Not registered! Log out immediately.
                await signOut(auth);
                setCurrentUser(null);
              }
            }
          }, (err) => {
            console.error("User profile snapshot error:", err);
          });
        } catch (err) {
          console.error("Error tracking user document profile:", err);
        }
      } else {
        setCurrentUser(null);
        setActiveTab('library');
      }
    });

    // 2. Real-time Firestore directory listener
    const q = query(collection(db, 'apps'), orderBy('order', 'asc'));
    const unsubscribeApps = onSnapshot(q, (snapshot) => {
      const fetchedApps: AppItem[] = [];
      snapshot.forEach((doc) => {
        fetchedApps.push({ id: doc.id, ...doc.data() } as AppItem);
      });
      setApps(fetchedApps);
      setLoading(false);
    }, (error) => {
      console.error("Failed to sync applications list:", error);
      setLoading(false);
    });

    // 3. Real-time Firestore tags listener
    const unsubscribeTags = onSnapshot(collection(db, 'tags'), (snapshot) => {
      const fetchedTags: { id: string; name: string }[] = [];
      snapshot.forEach((doc) => {
        fetchedTags.push({ id: doc.id, name: doc.data().name });
      });
      setGlobalTags(fetchedTags);
    }, (error) => {
      console.error("Failed to sync tags list:", error);
    });

    // 5. Real-time Firestore settings listener
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setGlobalSettings({
          officeLogo: data.officeLogo || '',
          officeName: data.officeName || 'CORE STACK',
          officeAddress: data.officeAddress || 'NORTH NILANDHEATHOLHU BRANCH',
          customMessage: data.customMessage || 'Integrated Application Ecosystem',
          messageTextColor: data.messageTextColor || '#1e1b4b',
          messageBgColor: data.messageBgColor || '#e0e7ff',
          primaryColor: data.primaryColor || '#4f46e5',
          messageTheme: data.messageTheme || 'plain',
          disablePublicRatingsReviews: !!data.disablePublicRatingsReviews,
          disablePublicViews: !!data.disablePublicViews,
          showSimpleOtherDescriptions: !!data.showSimpleOtherDescriptions,
        });
      }
    }, (error) => {
      console.error("Failed to sync global settings:", error);
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
      }
      unsubscribeApps();
      unsubscribeTags();
      unsubscribeSettings();
    };
  }, []);

  // 4. Real-time Firestore users listener (only for Admins or Developers who need to assign/manage users)
  useEffect(() => {
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'developer')) {
      setUsers([]);
      return;
    }

    const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const fetchedUsers: UserAccount[] = [];
      snapshot.forEach((doc) => {
        fetchedUsers.push({ id: doc.id, ...doc.data() } as UserAccount);
      });
      setUsers(fetchedUsers);
    }, (error) => {
      console.error("Failed to sync users list:", error);
    });

    return () => {
      unsubscribeUsers();
    };
  }, [currentUser]);

  // Auto-seed global tags from existing apps if tags collection is empty
  useEffect(() => {
    const seedTags = async () => {
      if (!loading && apps.length > 0 && globalTags.length === 0 && currentUser?.role === 'admin') {
        console.log("Auto-seeding global tags collection from existing apps...");
        const uniqueTags: string[] = Array.from(
          new Set(
            apps
              .flatMap((a: any) => a.tags || [])
              .map((t: string) => t.trim().toLowerCase())
              .filter((t: string) => t.length > 0)
          )
        );
        for (const t of uniqueTags) {
          try {
            await setDoc(doc(db, 'tags', t), { name: t });
          } catch (err) {
            console.error("Failed to auto-seed tag document:", t, err);
          }
        }
      }
    };
    seedTags();
  }, [loading, apps.length, globalTags.length, currentUser]);

  // Actions
  const handleSaveApp = async (appData: Omit<AppItem, 'id' | 'createdAt'> & { id?: string }) => {
    setSyncing(true);
    try {
      if (appData.id) {
        // Edit existing App
        const docRef = doc(db, 'apps', appData.id);
        await setDoc(docRef, { ...appData, updatedAt: Date.now() }, { merge: true });
        
        // Log Update Activity
        await addDoc(collection(db, 'activity_logs'), {
          action: 'update',
          appId: appData.id,
          appName: appData.name,
          userEmail: currentUser?.email || 'Anonymous',
          timestamp: Date.now()
        });
      } else {
        // Create new App
        const now = Date.now();
        const docRef = await addDoc(collection(db, 'apps'), {
          ...appData,
          createdByEmail: currentUser?.email || '',
          createdByUid: currentUser?.uid || '',
          createdAt: now,
          updatedAt: now
        });

        // Log Create Activity
        await addDoc(collection(db, 'activity_logs'), {
          action: 'create',
          appId: docRef.id,
          appName: appData.name,
          userEmail: currentUser?.email || 'Anonymous',
          timestamp: now
        });
      }
    } catch (error) {
      console.error("Error saving application entry:", error);
      throw error;
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteApp = (id: string) => {
    const appItem = apps.find(a => a.id === id);
    if (appItem) {
      setAppToDelete(id);
      setAppToDeleteName(appItem.name);
      setIsDeleteConfirmOpen(true);
    }
  };

  const handleConfirmDeleteApp = async () => {
    if (!appToDelete) return;
    setSyncing(true);
    try {
      await deleteDoc(doc(db, 'apps', appToDelete));

      // Log Delete Activity
      await addDoc(collection(db, 'activity_logs'), {
        action: 'delete',
        appId: appToDelete,
        appName: appToDeleteName || 'Unknown App',
        userEmail: currentUser?.email || 'Anonymous',
        timestamp: Date.now()
      });

      setAppToDelete(null);
    } catch (error) {
      console.error("Error removing application entry:", error);
    } finally {
      setSyncing(false);
      setIsDeleteConfirmOpen(false);
    }
  };

  const handleReorderApps = async (reorderedApps: AppItem[]) => {
    setSyncing(true);
    try {
      const batch = writeBatch(db);
      reorderedApps.forEach((app) => {
        const docRef = doc(db, 'apps', app.id);
        batch.update(docRef, { order: app.order, updatedAt: Date.now() });
      });
      await batch.commit();
      console.log("Successfully updated applications order in Firestore");
    } catch (error) {
      console.error("Error updating applications sort order:", error);
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateTag = async (tagName: string) => {
    const clean = tagName.trim().toLowerCase();
    if (!clean) return;
    await setDoc(doc(db, 'tags', clean), { name: clean });
  };

  const handleEditTag = async (oldName: string, newName: string) => {
    const cleanOld = oldName.trim().toLowerCase();
    const cleanNew = newName.trim().toLowerCase();
    if (!cleanOld || !cleanNew || cleanOld === cleanNew) return;

    setSyncing(true);
    try {
      // 1. Create new tag, delete old tag
      await setDoc(doc(db, 'tags', cleanNew), { name: cleanNew });
      await deleteDoc(doc(db, 'tags', cleanOld));

      // 2. Query and update all apps containing the old tag
      const appsSnapshot = await getDocs(collection(db, 'apps'));
      for (const docSnap of appsSnapshot.docs) {
        const appData = docSnap.data() as AppItem;
        if (appData.tags && appData.tags.includes(cleanOld)) {
          const updatedTags = appData.tags.map(t => t === cleanOld ? cleanNew : t);
          await setDoc(docSnap.ref, { tags: updatedTags }, { merge: true });
        }
      }
    } catch (error) {
      console.error("Error editing tag across apps:", error);
      throw error;
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteTag = async (tagName: string) => {
    const clean = tagName.trim().toLowerCase();
    if (!clean) return;

    setSyncing(true);
    try {
      // 1. Delete tag document
      await deleteDoc(doc(db, 'tags', clean));

      // 2. Query and update all apps containing the tag to remove it
      const appsSnapshot = await getDocs(collection(db, 'apps'));
      for (const docSnap of appsSnapshot.docs) {
        const appData = docSnap.data() as AppItem;
        if (appData.tags && appData.tags.includes(clean)) {
          const updatedTags = appData.tags.filter(t => t !== clean);
          await setDoc(docSnap.ref, { tags: updatedTags }, { merge: true });
        }
      }
    } catch (error) {
      console.error("Error deleting tag across apps:", error);
      throw error;
    } finally {
      setSyncing(false);
    }
  };

  const canUserEditApp = (appItem: AppItem) => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    if (currentUser.role === 'developer') {
      // Allow editing if the app doesn't have an owner registered, or if it matches
      return !appItem.createdByEmail || appItem.createdByEmail === currentUser.email;
    }
    return false;
  };

  const handleExportBackup = async (): Promise<any> => {
    if (!currentUser || currentUser.role !== 'admin') {
      throw new Error("Unauthorized access. Admin role required.");
    }
    setSyncing(true);
    try {
      // 1. Export tags
      const tagsSnapshot = await getDocs(collection(db, 'tags'));
      const tagsList = tagsSnapshot.docs.map(docSnap => ({ id: docSnap.id, name: docSnap.data().name }));

      // 2. Export apps
      const appsSnapshot = await getDocs(collection(db, 'apps'));
      const appsList = appsSnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));

      // 3. Export users
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const usersList = usersSnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));

      // 4. Export reviews
      const reviewsList: any[] = [];
      for (const appDoc of appsSnapshot.docs) {
        const reviewsSnapshot = await getDocs(collection(db, 'apps', appDoc.id, 'reviews'));
        reviewsSnapshot.forEach(docSnap => {
          reviewsList.push({ id: docSnap.id, appId: appDoc.id, ...docSnap.data() });
        });
      }

      // 5. Export global settings
      const settingsDocSnap = await getDoc(doc(db, 'settings', 'global'));
      const settingsData = settingsDocSnap.exists() ? settingsDocSnap.data() : null;

      // 6. Export username lookup mappings
      const usernamesSnapshot = await getDocs(collection(db, 'usernames'));
      const usernamesList = usernamesSnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));

      // 7. Export suggestions/feedbacks
      const feedbacksSnapshot = await getDocs(collection(db, 'suggestions'));
      const feedbacksList = feedbacksSnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));

      // 8. Export activity logs
      const activitySnapshot = await getDocs(collection(db, 'activity_logs'));
      const activityList = activitySnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));

      return {
        version: 1,
        exportedAt: Date.now(),
        exportedBy: currentUser.email,
        apps: appsList,
        tags: tagsList,
        users: usersList,
        reviews: reviewsList,
        settings: settingsData,
        usernames: usernamesList,
        feedbacks: feedbacksList,
        activity_logs: activityList
      };
    } catch (error) {
      console.error("Backup failed:", error);
      throw error;
    } finally {
      setSyncing(false);
    }
  };

  const handleRestoreBackup = async (
    backupData: any,
    strategy: 'merge' | 'overwrite',
    logCallback: (msg: string) => void
  ): Promise<void> => {
    if (!currentUser || currentUser.role !== 'admin') {
      throw new Error("Unauthorized access. Admin role required.");
    }

    if (!backupData || typeof backupData !== 'object') {
      throw new Error("Invalid backup file. Root must be a JSON object.");
    }
    if (!Array.isArray(backupData.apps) || !Array.isArray(backupData.tags) || !Array.isArray(backupData.users)) {
      throw new Error("Invalid backup data format. Missing 'apps', 'tags', or 'users' array.");
    }

    setSyncing(true);
    try {
      logCallback(`[Info] Initializing restore sequence using ${strategy} strategy...`);

      if (strategy === 'overwrite') {
        logCallback(`[Cleaning] Purging current global tags registry...`);
        const tagsSnapshot = await getDocs(collection(db, 'tags'));
        for (const tagDoc of tagsSnapshot.docs) {
          await deleteDoc(tagDoc.ref);
        }

        logCallback(`[Cleaning] Purging current application directory & nested reviews...`);
        const appsSnapshot = await getDocs(collection(db, 'apps'));
        for (const appDoc of appsSnapshot.docs) {
          const reviewsSnapshot = await getDocs(collection(db, 'apps', appDoc.id, 'reviews'));
          for (const reviewDoc of reviewsSnapshot.docs) {
            await deleteDoc(reviewDoc.ref);
          }
          await deleteDoc(appDoc.ref);
        }

        logCallback(`[Cleaning] Purging non-essential user accounts profile registry...`);
        const usersSnapshot = await getDocs(collection(db, 'users'));
        for (const userDoc of usersSnapshot.docs) {
          if (userDoc.id.toLowerCase() !== currentUser.email.toLowerCase()) {
            await deleteDoc(userDoc.ref);
          }
        }

        logCallback(`[Cleaning] Purging usernames mappings...`);
        const usernamesSnapshot = await getDocs(collection(db, 'usernames'));
        for (const uDoc of usernamesSnapshot.docs) {
          if (uDoc.id.toLowerCase() !== 'ihifaash') {
            await deleteDoc(uDoc.ref);
          }
        }

        logCallback(`[Cleaning] Purging suggestions / feedbacks...`);
        const feedbacksSnapshot = await getDocs(collection(db, 'suggestions'));
        for (const fDoc of feedbacksSnapshot.docs) {
          await deleteDoc(fDoc.ref);
        }

        logCallback(`[Cleaning] Purging activity logs...`);
        const activitySnapshot = await getDocs(collection(db, 'activity_logs'));
        for (const actDoc of activitySnapshot.docs) {
          await deleteDoc(actDoc.ref);
        }
      }

      // Restore Tags
      const tagsToRestore = backupData.tags || [];
      logCallback(`[Tags] Processing ${tagsToRestore.length} global tags...`);
      for (const t of tagsToRestore) {
        const cleanName = (t.name || t.id || '').trim().toLowerCase();
        if (cleanName) {
          await setDoc(doc(db, 'tags', cleanName), { name: cleanName });
          logCallback(`[Tags] Restored tag: ${cleanName}`);
        }
      }

      // Restore Users
      const usersToRestore = backupData.users || [];
      logCallback(`[Users] Processing ${usersToRestore.length} user profile accounts...`);
      for (const u of usersToRestore) {
        const emailKey = (u.email || u.id || '').trim().toLowerCase();
        if (emailKey) {
          if (emailKey === currentUser.email.toLowerCase()) {
            logCallback(`[Users] Preserving current active administrator profile: ${emailKey}`);
            continue;
          }
          await setDoc(doc(db, 'users', emailKey), {
            ...u,
            id: emailKey,
            email: emailKey
          });
          if (u.username) {
            await setDoc(doc(db, 'usernames', u.username.toLowerCase()), {
              email: emailKey
            });
          }
          logCallback(`[Users] Restored user: ${emailKey} (${u.role || 'staff'})`);
        }
      }

      // Restore Usernames Lookup Mappings
      const usernamesToRestore = backupData.usernames || [];
      if (usernamesToRestore.length > 0) {
        logCallback(`[Usernames] Processing ${usernamesToRestore.length} username lookup mappings...`);
        for (const u of usernamesToRestore) {
          const uId = u.id;
          if (uId) {
            const { id, ...payload } = u;
            if (uId.toLowerCase() !== 'ihifaash') {
              await setDoc(doc(db, 'usernames', uId), payload);
            }
          }
        }
        logCallback(`[Usernames] Restored username mappings successfully`);
      }

      // Restore Feedbacks/Suggestions
      const feedbacksToRestore = backupData.feedbacks || [];
      if (feedbacksToRestore.length > 0) {
        logCallback(`[Feedbacks] Processing ${feedbacksToRestore.length} anonymous suggestions...`);
        for (const f of feedbacksToRestore) {
          const fId = f.id;
          if (fId) {
            const { id, ...payload } = f;
            await setDoc(doc(db, 'suggestions', fId), payload);
          }
        }
        logCallback(`[Feedbacks] Restored suggestions successfully`);
      }

      // Restore Activity Logs
      const activityToRestore = backupData.activity_logs || [];
      if (activityToRestore.length > 0) {
        logCallback(`[Activity] Processing ${activityToRestore.length} system audit logs...`);
        for (const act of activityToRestore) {
          const actId = act.id;
          if (actId) {
            const { id, ...payload } = act;
            await setDoc(doc(db, 'activity_logs', actId), payload);
          }
        }
        logCallback(`[Activity] Restored activity logs successfully`);
      }

      // Restore Apps
      const appsToRestore = backupData.apps || [];
      logCallback(`[Apps] Processing ${appsToRestore.length} directory applications...`);
      for (const a of appsToRestore) {
        const appId = a.id;
        if (appId) {
          const { id, ...appPayload } = a;
          await setDoc(doc(db, 'apps', appId), {
            ...appPayload
          });
          logCallback(`[Apps] Restored application: ${a.name}`);
        }
      }

      // Restore Reviews
      const reviewsToRestore = backupData.reviews || [];
      if (reviewsToRestore.length > 0) {
        logCallback(`[Reviews] Processing ${reviewsToRestore.length} ecosystem application reviews...`);
        for (const r of reviewsToRestore) {
          const rId = r.id;
          const appId = r.appId;
          if (rId && appId) {
            const { id, ...reviewPayload } = r;
            await setDoc(doc(db, 'apps', appId, 'reviews', rId), {
              ...reviewPayload
            });
          }
        }
        logCallback(`[Reviews] Restored ${reviewsToRestore.length} application reviews successfully`);
      }

      // Restore Global Settings Configurations
      if (backupData.settings) {
        logCallback(`[Settings] Processing global office configurations...`);
        await setDoc(doc(db, 'settings', 'global'), backupData.settings);
        logCallback(`[Settings] Global settings restored successfully.`);
      }

      logCallback(`[Success] Restoration process finished successfully with zero issues.`);
    } catch (error: any) {
      logCallback(`[Error] Restoration failed: ${error.message || String(error)}`);
      console.error("Restoration failed:", error);
      throw error;
    } finally {
      setSyncing(false);
    }
  };

  const handleResetDatabase = async (logCallback: (msg: string) => void): Promise<void> => {
    if (!currentUser || currentUser.role !== 'admin') {
      throw new Error("Unauthorized access. Admin role required.");
    }

    setSyncing(true);
    try {
      logCallback(`[Info] Initiating full system reset to clean slate...`);

      // 1. Purge Tags
      try {
        logCallback(`[Cleaning] Purging current global tags registry...`);
        const tagsSnapshot = await getDocs(collection(db, 'tags'));
        for (const tagDoc of tagsSnapshot.docs) {
          await deleteDoc(tagDoc.ref);
        }
        logCallback(`[Cleaning] Purged tags successfully.`);
      } catch (err: any) {
        logCallback(`[Error] Failed to purge tags registry: ${err.message || String(err)}`);
        console.error("Failed to purge tags:", err);
        throw new Error(`Failed during Tags purge: ${err.message || String(err)}`);
      }

      // 2. Purge Applications & Reviews
      try {
        logCallback(`[Cleaning] Purging current application directory & nested reviews...`);
        const appsSnapshot = await getDocs(collection(db, 'apps'));
        let appPurgeCount = 0;
        for (const appDoc of appsSnapshot.docs) {
          const reviewsSnapshot = await getDocs(collection(db, 'apps', appDoc.id, 'reviews'));
          for (const reviewDoc of reviewsSnapshot.docs) {
            await deleteDoc(reviewDoc.ref);
          }
          await deleteDoc(appDoc.ref);
          appPurgeCount++;
        }
        logCallback(`[Cleaning] Purged ${appPurgeCount} applications & nested reviews successfully.`);
      } catch (err: any) {
        logCallback(`[Error] Failed to purge applications/reviews: ${err.message || String(err)}`);
        console.error("Failed to purge apps/reviews:", err);
        throw new Error(`Failed during Apps/Reviews purge: ${err.message || String(err)}`);
      }

      // 3. Purge Users
      try {
        logCallback(`[Cleaning] Purging non-essential user accounts profile registry...`);
        const usersSnapshot = await getDocs(collection(db, 'users'));
        let userPurgeCount = 0;
        for (const userDoc of usersSnapshot.docs) {
          if (userDoc.id.toLowerCase() !== currentUser.email.toLowerCase()) {
            await deleteDoc(userDoc.ref);
            userPurgeCount++;
          }
        }
        logCallback(`[Cleaning] Purged ${userPurgeCount} non-admin user accounts successfully.`);
      } catch (err: any) {
        logCallback(`[Error] Failed to purge users registry: ${err.message || String(err)}`);
        console.error("Failed to purge users:", err);
        throw new Error(`Failed during Users registry purge: ${err.message || String(err)}`);
      }

      // 4. Purge Usernames
      try {
        logCallback(`[Cleaning] Purging non-admin username lookup mappings...`);
        const usernamesSnapshot = await getDocs(collection(db, 'usernames'));
        let usernamePurgeCount = 0;
        for (const uDoc of usernamesSnapshot.docs) {
          if (uDoc.id.toLowerCase() !== 'ihifaash') {
            await deleteDoc(uDoc.ref);
            usernamePurgeCount++;
          }
        }
        logCallback(`[Cleaning] Purged ${usernamePurgeCount} username mappings successfully.`);
      } catch (err: any) {
        logCallback(`[Error] Failed to purge usernames mappings: ${err.message || String(err)}`);
        console.error("Failed to purge usernames:", err);
        throw new Error(`Failed during Usernames purge: ${err.message || String(err)}`);
      }

      // 5. Purge Suggestions
      try {
        logCallback(`[Cleaning] Purging anonymous suggestions / feedbacks...`);
        const feedbacksSnapshot = await getDocs(collection(db, 'suggestions'));
        let feedbackPurgeCount = 0;
        for (const fDoc of feedbacksSnapshot.docs) {
          await deleteDoc(fDoc.ref);
          feedbackPurgeCount++;
        }
        logCallback(`[Cleaning] Purged ${feedbackPurgeCount} suggestions successfully.`);
      } catch (err: any) {
        logCallback(`[Error] Failed to purge suggestions: ${err.message || String(err)}`);
        console.error("Failed to purge suggestions:", err);
        throw new Error(`Failed during Suggestions purge: ${err.message || String(err)}`);
      }

      // 6. Purge Activity Logs
      try {
        logCallback(`[Cleaning] Purging activity logs...`);
        const activitySnapshot = await getDocs(collection(db, 'activity_logs'));
        let activityPurgeCount = 0;
        for (const actDoc of activitySnapshot.docs) {
          await deleteDoc(actDoc.ref);
          activityPurgeCount++;
        }
        logCallback(`[Cleaning] Purged ${activityPurgeCount} activity logs successfully.`);
      } catch (err: any) {
        logCallback(`[Error] Failed to purge activity logs: ${err.message || String(err)}`);
        console.error("Failed to purge activity logs:", err);
        throw new Error(`Failed during Activity Logs purge: ${err.message || String(err)}`);
      }

      logCallback(`[Success] Database has been completely reset to a pristine clean slate!`);
    } catch (error: any) {
      logCallback(`[Error] Database reset failed: ${error.message || String(error)}`);
      console.error("Database reset failed:", error);
      throw error;
    } finally {
      setSyncing(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Sign out error:", err);
    }
  };

  const handleSaveSettings = async (settings: GlobalSettings) => {
    try {
      await setDoc(doc(db, 'settings', 'global'), settings);
    } catch (err) {
      console.error("Failed to save global settings:", err);
      throw err;
    }
  };

  // Main apps catalog directly synchronized with the live Firestore database
  const displayApps = apps;

  // Find the highest viewCount across all apps (must be > 0 to have a popular app)
  const maxViewCount = displayApps.length > 0 ? Math.max(...displayApps.map(a => a.viewCount || 0)) : 0;

  // Check if there was any update/creation in the last 7 days for the bell icon pulse
  const hasRecentActivity = (() => {
    if (apps.length === 0) return false;
    const sorted = [...apps].sort((a, b) => {
      const timeA = a.updatedAt || a.createdAt;
      const timeB = b.updatedAt || b.createdAt;
      return timeB - timeA;
    });
    const latest = sorted[0];
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    return latest && (Math.max(latest.updatedAt || 0, latest.createdAt || 0) >= Date.now() - SEVEN_DAYS_MS);
  })();

  // Filter displayApps based on role and assignment permissions before applying search and tags
  const visibleApps = displayApps.filter((app) => {
    const isAppPublic = app.isPublic ?? true;
    const isAppAssignedToAll = app.assignedToAll ?? true;

    // If no one is logged in (public visitor)
    if (!currentUser) {
      return isAppPublic;
    }
    // Admin or Developer can view all apps
    if (currentUser.role === 'admin' || currentUser.role === 'developer') {
      return true;
    }
    // Staff role: can see public apps, apps assigned to all, or apps specifically assigned to them by email
    if (currentUser.role === 'staff') {
      const emailLower = currentUser.email.toLowerCase();
      const isAssigned = app.assignedUserEmails && app.assignedUserEmails.some(email => email.toLowerCase() === emailLower);
      return isAppPublic || isAppAssignedToAll || isAssigned;
    }
    // Fallback
    return isAppPublic;
  });

  // Apply search query and tag filtering
  const filteredApps = visibleApps.filter((app) => {
    const matchesSearch = 
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      app.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.tags && app.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));
    
    return matchesSearch;
  });

  // Derive all unique tag strings from apps and globalTags
  const allAvailableTags = Array.from(new Set([
    ...globalTags.map(t => t.name.trim()),
    ...apps.flatMap(app => app.tags || []).map(t => t.trim())
  ])).filter(Boolean);

  const typedValue = searchQuery.trim().toLowerCase();
  const matchingTags = typedValue
    ? allAvailableTags.filter(tag => 
        tag.toLowerCase().includes(typedValue) && 
        tag.toLowerCase() !== typedValue
      )
    : [];

  const bestTagMatch = matchingTags.find(tag => 
    tag.toLowerCase().startsWith(typedValue)
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' || e.key === 'Enter') {
      if (bestTagMatch) {
        e.preventDefault();
        setSearchQuery(bestTagMatch);
      } else if (matchingTags.length > 0) {
        e.preventDefault();
        setSearchQuery(matchingTags[0]);
      }
    }
  };

  // Divide apps by categories
  const superApps = filteredApps.filter((a) => a.category === 'super');
  const simpleApps = filteredApps.filter((a) => a.category === 'simple');
  const usefulLinks = filteredApps.filter((a) => a.category === 'link');
  const otherApps = filteredApps.filter((a) => a.category === 'other');

  return (
    <div className="min-h-screen bg-[#F1F5F9] dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <style dangerouslySetInnerHTML={{ __html: generateDynamicStyle(globalSettings.primaryColor || '#4f46e5') }} />
      
      {/* Top Bar / Synchronizing Indicator */}
      {syncing && (
        <div className="bg-indigo-600 text-white text-xs py-1.5 px-4 text-center font-semibold flex items-center justify-center gap-2 animate-pulse">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Syncing directory updates in real-time across devices...</span>
        </div>
      )}

      {/* Main Header */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-xs animate-fade-in transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 flex items-center justify-center overflow-hidden shrink-0 ${
              globalSettings.officeLogo 
                ? 'bg-transparent' 
                : 'bg-indigo-50 border-2 border-indigo-100 rounded-xl text-indigo-600 shadow-sm'
            }`}>
              {globalSettings.officeLogo ? (
                <img src={globalSettings.officeLogo} alt="Office Logo" className="h-full w-full object-contain bg-transparent" referrerPolicy="no-referrer" />
              ) : (
                <Grid className="h-5 w-5 stroke-[2.5]" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold font-sans tracking-tight text-slate-800 dark:text-slate-100 leading-none">
                {globalSettings.officeName || 'CORE STACK'}
              </h1>
              <p className="text-[10px] font-bold font-sans text-indigo-600 dark:text-indigo-400 tracking-[0.15em] uppercase mt-1">
                {globalSettings.officeAddress || 'NORTH NILANDHEATHOLHU BRANCH'}
              </p>
            </div>
          </div>

          {/* Apps Portal Header Indicator & Activity Stream Bell Icon Trigger & Popover */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-black uppercase tracking-[0.15em] text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-2 rounded-xl shadow-xs select-none dark:text-indigo-400 dark:bg-indigo-950/40 dark:border-indigo-900/50">
              Apps Portal
            </span>

            {/* Global Dark Mode Toggle */}
            <button
              onClick={toggleDarkMode}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2.5 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border border-slate-200 dark:border-slate-700 cursor-pointer flex items-center justify-center bg-white dark:bg-slate-900 shadow-xs"
            >
              {isDarkMode ? (
                <Sun className="h-5 w-5 text-amber-400 animate-fade-in" />
              ) : (
                <Moon className="h-5 w-5 text-indigo-600 animate-fade-in" />
              )}
            </button>

            {/* Activity Stream Bell Icon Trigger & Popover */}
            <div className="relative">
              <button
                onClick={() => setShowActivityDropdown(!showActivityDropdown)}
                title="Ecosystem Activity Stream"
                className="relative p-2.5 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border border-slate-200 dark:border-slate-700 cursor-pointer flex items-center justify-center bg-white dark:bg-slate-900 shadow-xs"
              >
                <Bell className="h-5 w-5" />
                {hasRecentActivity && (
                  <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-indigo-600 border-2 border-white animate-pulse" />
                )}
              </button>

              {/* Z-Indexed Activity Log Dropdown */}
              {showActivityDropdown && (
                <>
                  {/* Overlay to close when clicking outside */}
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setShowActivityDropdown(false)}
                  />
                  <div className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-white border border-slate-200 shadow-2xl rounded-2xl z-50 overflow-hidden animate-scale-up">
                    <RecentActivityPanel 
                      apps={apps}
                      onSelectApp={(app) => {
                        setActiveTab('library');
                        setShowActivityDropdown(false);
                        setTimeout(() => {
                          const element = document.getElementById(`app-card-${app.id}`);
                          if (element) {
                            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            element.classList.add('ring-4', 'ring-indigo-600/30');
                            setTimeout(() => {
                              element.classList.remove('ring-4', 'ring-indigo-600/30');
                            }, 2500);
                          }
                        }, 100);
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Standout customizable message div (full width) */}
      {globalSettings.customMessage && (() => {
        const theme = globalSettings.messageTheme || 'plain';
        if (theme === 'plain') {
          return (
            <div 
              style={{ 
                backgroundColor: globalSettings.messageBgColor || '#e0e7ff', 
                color: globalSettings.messageTextColor || '#1e1b4b' 
              }}
              className="w-full text-center py-4 px-4 text-xs font-black uppercase tracking-[0.15em] shadow-sm transition-all flex items-center justify-center gap-2 border-b border-black/5 animate-fade-in"
            >
              <span>{globalSettings.customMessage}</span>
            </div>
          );
        }

        return (
          <div className={`w-full text-center py-4 px-4 text-xs font-black uppercase tracking-[0.15em] shadow-sm transition-all flex items-center justify-center gap-2 border-b border-black/10 animate-fade-in theme-banner-${theme}`}>
            <span className="theme-text">{globalSettings.customMessage}</span>
          </div>
        );
      })()}

      {/* Sub-Header Tab Switcher for Admin / Staff */}
      {currentUser && (
        <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex space-x-8">
              <button
                onClick={() => setActiveTab('library')}
                className={`py-4 px-1 border-b-2 font-black text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center gap-2 ${
                  activeTab === 'library'
                    ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                    : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                <Grid className="h-4 w-4" />
                <span>Public Directory</span>
              </button>
              
              {(currentUser.role === 'admin' || currentUser.role === 'developer') && (
                <button
                  onClick={() => setActiveTab('control')}
                  className={`py-4 px-1 border-b-2 font-black text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center gap-2 ${
                    activeTab === 'control'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Database Control Center</span>
                </button>
              )}

              {currentUser.role === 'admin' && (
                <button
                  onClick={() => setActiveTab('team')}
                  className={`py-4 px-1 border-b-2 font-black text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center gap-2 ${
                    activeTab === 'team'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>Manage Team</span>
                </button>
              )}

              {currentUser.role === 'admin' && (
                <button
                  onClick={() => setActiveTab('feedbacks')}
                  className={`py-4 px-1 border-b-2 font-black text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center gap-2 ${
                    activeTab === 'feedbacks'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Suggestions</span>
                </button>
              )}

              {currentUser.role === 'admin' && (
                <button
                  onClick={() => setActiveTab('activity')}
                  className={`py-4 px-1 border-b-2 font-black text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center gap-2 ${
                    activeTab === 'activity'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  <span>Activity Log</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-indigo-600 stroke-[2.5]" />
            <p className="text-sm font-semibold text-slate-500">Loading catalog items...</p>
          </div>
        ) : activeTab === 'team' ? (
          /* User management view */
          <div className="animate-fade-in">
            <TeamManagement currentUser={currentUser} />
          </div>
        ) : activeTab === 'feedbacks' ? (
          /* Anonymous suggestions view */
          <div className="animate-fade-in">
            <AdminSuggestionsView />
          </div>
        ) : activeTab === 'control' ? (
          /* Catalog admin view */
          <div className="animate-fade-in">
            <AdminControlCenter
              apps={apps}
              globalTags={globalTags}
              onAddApp={(category) => {
                setSelectedApp(null);
                setIsAppFormOpen(true);
              }}
              onEditApp={(appToEdit) => {
                setSelectedApp(appToEdit);
                setIsAppFormOpen(true);
              }}
              onDeleteApp={handleDeleteApp}
              onReorderApps={handleReorderApps}
              onCreateTag={handleCreateTag}
              onEditTag={handleEditTag}
              onDeleteTag={handleDeleteTag}
              onExportBackup={handleExportBackup}
              onRestoreBackup={handleRestoreBackup}
              onResetDatabase={handleResetDatabase}
              currentUser={currentUser}
              globalSettings={globalSettings}
              onSaveSettings={handleSaveSettings}
            />
          </div>
        ) : activeTab === 'activity' ? (
          /* Ecosystem Activity Log View */
          <div className="animate-fade-in">
            <AdminActivityLogView 
              apps={apps} 
              onSelectApp={(appId) => {
                setActiveTab('library');
                setTimeout(() => {
                  const element = document.getElementById(`app-card-${appId}`);
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    element.classList.add('ring-4', 'ring-indigo-600/30');
                    setTimeout(() => {
                      element.classList.remove('ring-4', 'ring-indigo-600/30');
                    }, 2500);
                  }
                }, 100);
              }}
            />
          </div>
        ) : (
          /* App Library grid views divided into 3 divs */
          <div className="space-y-12">
            
            {/* 1st Div: Super Apps (largest) */}
            <div id="section-super-apps" className="scroll-mt-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 shrink-0">Super Apps</h2>
                  <div className="flex-1 h-[1px] bg-slate-300/80"></div>
                </div>

                <div className="w-full md:w-1/3 flex items-center gap-3 shrink-0">
                  {/* Search Input on the right end */}
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search applications..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={handleSearchKeyDown}
                      className="w-full rounded-xl border border-slate-200 pl-10 pr-8 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 bg-white transition-all shadow-xs"
                    />

                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-2 rounded-full p-0.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {/* Tag Suggestion Autocomplete Dropdown */}
                    {searchQuery.trim().length > 0 && matchingTags.length > 0 && (
                      <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                        <div className="p-1.5 border-b border-slate-100 bg-slate-50/50 text-[9px] font-bold text-slate-400 uppercase tracking-wider px-3 flex justify-between items-center">
                          <span>Tag Matches</span>
                          <span className="text-[8px] lowercase font-normal text-indigo-500">Press Tab to auto-complete</span>
                        </div>
                        {matchingTags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setSearchQuery(tag)}
                            className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-indigo-50/60 hover:text-indigo-900 font-medium transition-colors flex items-center justify-between group cursor-pointer"
                          >
                            <span className="flex items-center gap-1">
                              <Tag className="h-3 w-3 text-slate-400 group-hover:text-indigo-600" />
                              <span>{tag}</span>
                            </span>
                            <span className="text-[9px] text-slate-300 group-hover:text-indigo-400">Select</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {currentUser && (
                    <button
                      onClick={() => {
                        setSelectedApp(null);
                        setIsAppFormOpen(true);
                      }}
                      className="flex items-center gap-1 bg-white hover:bg-slate-50 text-indigo-600 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0 h-[38px]"
                    >
                      <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                      <span className="hidden sm:inline">Add Super App</span>
                    </button>
                  )}
                </div>
              </div>

              {superApps.length === 0 ? (
                <EmptyState
                  title="No Super Applications registered yet"
                  description="Powerful, high-capability systems and workflows designed to simplify core enterprise operations, advanced database setups, and robust administrative hubs."
                  category="super"
                  onActionClick={currentUser ? () => { setSelectedApp(null); setIsAppFormOpen(true); } : undefined}
                  actionLabel="Add Super App"
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                  {superApps.map((app) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      canEdit={canUserEditApp(app)}
                      onEdit={(appToEdit) => {
                        setSelectedApp(appToEdit);
                        setIsAppFormOpen(true);
                      }}
                      onDelete={handleDeleteApp}
                      currentUser={currentUser}
                      isPopular={app.viewCount !== undefined && app.viewCount > 0 && app.viewCount === maxViewCount}
                      onViewTrends={setTrendsApp}
                      globalSettings={globalSettings}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 2nd Div: Simple Apps (medium) */}
            <div id="section-simple-apps" className="scroll-mt-6">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div className="flex items-baseline gap-4 flex-1 min-w-0">
                  <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 shrink-0">Simple Apps</h2>
                  <div className="flex-1 h-[1px] bg-slate-300/80"></div>
                </div>

                {currentUser && (
                  <button
                    onClick={() => {
                      setSelectedApp(null);
                      setIsAppFormOpen(true);
                    }}
                    className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-emerald-600 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>Add Simple App</span>
                  </button>
                )}
              </div>

              {simpleApps.length === 0 ? (
                <EmptyState
                  title="No Simple Utilities registered yet"
                  description="Lightweight and lightning-fast helper apps, calculators, and task managers optimized for single-purpose daily execution."
                  category="simple"
                  onActionClick={currentUser ? () => { setSelectedApp(null); setIsAppFormOpen(true); } : undefined}
                  actionLabel="Add Simple App"
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {simpleApps.map((app) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      canEdit={canUserEditApp(app)}
                      onEdit={(appToEdit) => {
                        setSelectedApp(appToEdit);
                        setIsAppFormOpen(true);
                      }}
                      onDelete={handleDeleteApp}
                      currentUser={currentUser}
                      isPopular={app.viewCount !== undefined && app.viewCount > 0 && app.viewCount === maxViewCount}
                      onViewTrends={setTrendsApp}
                      globalSettings={globalSettings}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 3rd Div: Useful Links (compact) */}
            <div id="section-useful-links" className="scroll-mt-6">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div className="flex items-baseline gap-4 flex-1 min-w-0">
                  <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 shrink-0">Useful Links</h2>
                  <div className="flex-1 h-[1px] bg-slate-300/80"></div>
                </div>

                {currentUser && (
                  <button
                    onClick={() => {
                      setSelectedApp(null);
                      setIsAppFormOpen(true);
                    }}
                    className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-amber-600 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>Add Link</span>
                  </button>
                )}
              </div>

              {usefulLinks.length === 0 ? (
                <EmptyState
                  title="No reference links registered yet"
                  description="A collection of essential quick-links, external references, standard documents, and bookmarks to keep everything in easy reach."
                  category="link"
                  onActionClick={currentUser ? () => { setSelectedApp(null); setIsAppFormOpen(true); } : undefined}
                  actionLabel="Add Link"
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4">
                  {usefulLinks.map((app) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      canEdit={canUserEditApp(app)}
                      onEdit={(appToEdit) => {
                        setSelectedApp(appToEdit);
                        setIsAppFormOpen(true);
                      }}
                      onDelete={handleDeleteApp}
                      currentUser={currentUser}
                      isPopular={app.viewCount !== undefined && app.viewCount > 0 && app.viewCount === maxViewCount}
                      onViewTrends={setTrendsApp}
                      globalSettings={globalSettings}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 4th Div: Other Apps (medium size like simple apps category) */}
            <div id="section-other-apps" className="scroll-mt-6">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div className="flex items-baseline gap-4 flex-1 min-w-0">
                  <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 shrink-0">Other Apps</h2>
                  <div className="flex-1 h-[1px] bg-slate-300/80"></div>
                </div>

                {currentUser && (
                  <button
                    onClick={() => {
                      setSelectedApp(null);
                      setIsAppFormOpen(true);
                    }}
                    className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-sky-600 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>Add Other App</span>
                  </button>
                )}
              </div>

              {otherApps.length === 0 ? (
                <EmptyState
                  title="No other apps registered yet"
                  description="A dedicated space for experimental integrations, customized widgets, dashboard add-ons, or custom utilities waiting to be categorized."
                  category="other"
                  onActionClick={currentUser ? () => { setSelectedApp(null); setIsAppFormOpen(true); } : undefined}
                  actionLabel="Add Other App"
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {otherApps.map((app) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      canEdit={canUserEditApp(app)}
                      onEdit={(appToEdit) => {
                        setSelectedApp(appToEdit);
                        setIsAppFormOpen(true);
                      }}
                      onDelete={handleDeleteApp}
                      currentUser={currentUser}
                      isPopular={app.viewCount !== undefined && app.viewCount > 0 && app.viewCount === maxViewCount}
                      onViewTrends={setTrendsApp}
                      globalSettings={globalSettings}
                    />
                  ))}
                </div>
              )}
            </div>

          </div>
        )}
      </main>

      {/* Footer & Administrative Access Portal */}
      <footer className="border-t border-slate-200 bg-white py-4 mt-8 text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-fade-in">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          
          <div className="flex flex-col items-center sm:items-start">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
              (c) 2026 | Designed & Developed by LGA - North Nilandheatholhu Branch
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 shrink-0">
            {/* Real-time Status Badge (Moved from Header) */}
            <div 
              title="Systems Operational" 
              className="flex items-center justify-center bg-slate-50 border border-slate-200 rounded-lg p-2 flex-shrink-0 cursor-help"
            >
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
            </div>

            {currentUser ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <span className="text-[11px] font-bold bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 flex items-center gap-1.5 normal-case">
                  <span className={`w-1.5 h-1.5 rounded-full ${currentUser.role === 'admin' ? 'bg-indigo-500' : 'bg-emerald-500'}`} />
                  <strong className="text-slate-900">{currentUser.name}</strong> ({currentUser.role})
                </span>
                <button
                  onClick={() => setIsSuggestionOpen(true)}
                  title="Submit Suggestion"
                  className="flex items-center justify-center bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 p-2 rounded-lg transition-all cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setIsChangePasswordOpen(true)}
                  title="Change Password"
                  className="flex items-center justify-center bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 p-2 rounded-lg transition-all border border-slate-200 cursor-pointer"
                >
                  <Key className="h-4 w-4 text-indigo-500" />
                </button>
                <button
                  onClick={handleSignOut}
                  title="Sign Out"
                  className="flex items-center justify-center bg-slate-50 hover:bg-red-50 text-slate-600 hover:text-red-600 p-2 rounded-lg transition-all border border-slate-200 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setIsSuggestionOpen(true)}
                  title="Submit Suggestion"
                  className="flex items-center justify-center bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 p-2 rounded-lg transition-all cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setIsLoginOpen(true)}
                  className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-lg text-[10px] font-black tracking-wider uppercase transition-all shadow-xs cursor-pointer border border-indigo-500"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login</span>
                </button>
              </div>
            )}
          </div>

        </div>
      </footer>

      {/* Modals Mounting */}
      {isLoginOpen && (
        <LoginFormModal
          onClose={() => setIsLoginOpen(false)}
          onLoginSuccess={() => {}}
          globalSettings={globalSettings}
        />
      )}

      {isChangePasswordOpen && currentUser && (
        <ChangePasswordModal
          currentUser={currentUser}
          onClose={() => setIsChangePasswordOpen(false)}
        />
      )}

      {isAppFormOpen && (
        <AppFormModal
          app={selectedApp}
          existingApps={apps}
          users={users}
          systemTags={globalTags}
          onClose={() => setIsAppFormOpen(false)}
          onSave={handleSaveApp}
        />
      )}

      {isDeleteConfirmOpen && (
        <ConfirmationModal
          isOpen={isDeleteConfirmOpen}
          onClose={() => {
            setIsDeleteConfirmOpen(false);
            setAppToDelete(null);
          }}
          onConfirm={handleConfirmDeleteApp}
          title="Permanently Delete Application?"
          message={`Are you sure you want to permanently delete "${appToDeleteName}"? This action cannot be undone and will immediately remove the application from the ecosystem registry.`}
          actionLabel="Delete Application"
        />
      )}

      {isSuggestionOpen && (
        <SuggestionModal
          onClose={() => setIsSuggestionOpen(false)}
        />
      )}

      {trendsApp && (
        <UsageTrendsModal
          app={trendsApp}
          onClose={() => setTrendsApp(null)}
        />
      )}

      {/* Gemini AI Assistant Chatbot */}
      <GeminiChatbot apps={apps} />
    </div>
  );
}
