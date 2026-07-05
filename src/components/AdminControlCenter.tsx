import React, { useState, useRef, useEffect } from 'react';
import { AppItem, UserAccount, GlobalSettings } from '../types';
import LucideIcon from './LucideIcon';
import ConfirmationModal from './ConfirmationModal';
import AdminBackupRestoreView from './AdminBackupRestoreView';
import AdminInsightsView from './AdminInsightsView';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  ExternalLink, 
  Grid, 
  Layers, 
  Link, 
  Compass, 
  Filter, 
  ListOrdered,
  Tag,
  Save,
  X,
  Database,
  Download,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Terminal,
  ArrowRight,
  Info,
  Settings,
  Building2,
  Palette,
  Upload,
  Loader2,
  TrendingUp,
  GripVertical,
  Eye
} from 'lucide-react';

interface AdminControlCenterProps {
  apps: AppItem[];
  globalTags: { id: string; name: string }[];
  onAddApp: (category?: 'super' | 'simple' | 'link' | 'other') => void;
  onEditApp: (app: AppItem) => void;
  onDeleteApp: (id: string) => void;
  onReorderApps?: (reorderedApps: AppItem[]) => Promise<void>;
  onCreateTag: (name: string) => Promise<void>;
  onEditTag: (oldName: string, newName: string) => Promise<void>;
  onDeleteTag: (name: string) => Promise<void>;
  onExportBackup?: () => Promise<any>;
  onRestoreBackup?: (backupData: any, strategy: 'merge' | 'overwrite', logCallback: (msg: string) => void) => Promise<void>;
  onResetDatabase?: (logCallback: (msg: string) => void) => Promise<void>;
  currentUser: UserAccount | null;
  globalSettings?: GlobalSettings;
  onSaveSettings?: (settings: GlobalSettings) => Promise<void>;
}

export default function AdminControlCenter({
  apps,
  globalTags,
  onAddApp,
  onEditApp,
  onDeleteApp,
  onReorderApps,
  onCreateTag,
  onEditTag,
  onDeleteTag,
  onExportBackup,
  onRestoreBackup,
  onResetDatabase,
  currentUser,
  globalSettings,
  onSaveSettings
}: AdminControlCenterProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'super' | 'simple' | 'link' | 'other'>('all');

  // Drag and Drop States for manual reordering within category
  const [draggedApp, setDraggedApp] = useState<AppItem | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, app: AppItem) => {
    setDraggedApp(app);
    e.dataTransfer.setData('text/plain', app.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, app: AppItem) => {
    e.preventDefault();
    if (!draggedApp) return;

    if (draggedApp.category === app.category) {
      if (dragOverId !== app.id) {
        setDragOverId(app.id);
      }
      e.dataTransfer.dropEffect = 'move';
    } else {
      e.dataTransfer.dropEffect = 'none';
    }
  };

  const handleDragLeave = () => {
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggedApp(null);
    setDragOverId(null);
  };

  const handleDrop = async (e: React.DragEvent, targetApp: AppItem) => {
    e.preventDefault();
    if (!draggedApp || draggedApp.id === targetApp.id) {
      handleDragEnd();
      return;
    }

    if (draggedApp.category !== targetApp.category) {
      handleDragEnd();
      return;
    }

    // Filter apps within the same category
    const categoryApps = apps
      .filter(a => a.category === draggedApp.category)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    const draggedIndex = categoryApps.findIndex(a => a.id === draggedApp.id);
    const targetIndex = categoryApps.findIndex(a => a.id === targetApp.id);

    if (draggedIndex === -1 || targetIndex === -1) {
      handleDragEnd();
      return;
    }

    const updatedList = [...categoryApps];
    updatedList.splice(draggedIndex, 1);
    updatedList.splice(targetIndex, 0, draggedApp);

    const reorderedApps = updatedList.map((app, index) => ({
      ...app,
      order: index + 1
    }));

    if (onReorderApps) {
      try {
        await onReorderApps(reorderedApps);
      } catch (err) {
        console.error("Failed to persist new application sort order:", err);
      }
    }

    handleDragEnd();
  };

  // Sub-tabs state
  const [activeSubTab, setActiveSubTab] = useState<'apps' | 'tags' | 'backup' | 'settings' | 'insights'>('apps');

  // Global Settings states
  const [settingsLogo, setSettingsLogo] = useState(globalSettings?.officeLogo || '');
  const [settingsName, setSettingsName] = useState(globalSettings?.officeName || 'CORE STACK');
  const [settingsAddress, setSettingsAddress] = useState(globalSettings?.officeAddress || 'NORTH NILANDHEATHOLHU BRANCH');
  const [settingsMessage, setSettingsMessage] = useState(globalSettings?.customMessage || 'Integrated Application Ecosystem');
  const [settingsTextColor, setSettingsTextColor] = useState(globalSettings?.messageTextColor || '#1e1b4b');
  const [settingsBgColor, setSettingsBgColor] = useState(globalSettings?.messageBgColor || '#e0e7ff');
  const [settingsPrimaryColor, setSettingsPrimaryColor] = useState(globalSettings?.primaryColor || '#4f46e5');
  const [settingsTheme, setSettingsTheme] = useState(globalSettings?.messageTheme || 'plain');
  const [settingsDisablePublicRatingsReviews, setSettingsDisablePublicRatingsReviews] = useState(!!globalSettings?.disablePublicRatingsReviews);
  const [settingsDisablePublicViews, setSettingsDisablePublicViews] = useState(!!globalSettings?.disablePublicViews);
  const [settingsShowSimpleOtherDescriptions, setSettingsShowSimpleOtherDescriptions] = useState(!!globalSettings?.showSimpleOtherDescriptions);

  const [settingsError, setSettingsError] = useState('');
  const [settingsSuccess, setSettingsSuccess] = useState('');
  const [isSettingsSubmitting, setIsSettingsSubmitting] = useState(false);

  useEffect(() => {
    if (globalSettings) {
      setSettingsLogo(globalSettings.officeLogo || '');
      setSettingsName(globalSettings.officeName || 'CORE STACK');
      setSettingsAddress(globalSettings.officeAddress || 'NORTH NILANDHEATHOLHU BRANCH');
      setSettingsMessage(globalSettings.customMessage || 'Integrated Application Ecosystem');
      setSettingsTextColor(globalSettings.messageTextColor || '#1e1b4b');
      setSettingsBgColor(globalSettings.messageBgColor || '#e0e7ff');
      setSettingsPrimaryColor(globalSettings.primaryColor || '#4f46e5');
      setSettingsTheme(globalSettings.messageTheme || 'plain');
      setSettingsDisablePublicRatingsReviews(!!globalSettings.disablePublicRatingsReviews);
      setSettingsDisablePublicViews(!!globalSettings.disablePublicViews);
      setSettingsShowSimpleOtherDescriptions(!!globalSettings.showSimpleOtherDescriptions);
    }
  }, [globalSettings]);

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveSettings) return;
    setIsSettingsSubmitting(true);
    setSettingsError('');
    setSettingsSuccess('');
    try {
      await onSaveSettings({
        officeLogo: settingsLogo,
        officeName: settingsName,
        officeAddress: settingsAddress,
        customMessage: settingsMessage,
        messageTextColor: settingsTextColor,
        messageBgColor: settingsBgColor,
        primaryColor: settingsPrimaryColor,
        messageTheme: settingsTheme,
        disablePublicRatingsReviews: settingsDisablePublicRatingsReviews,
        disablePublicViews: settingsDisablePublicViews,
        showSimpleOtherDescriptions: settingsShowSimpleOtherDescriptions,
      });
      setSettingsSuccess('Global settings updated successfully!');
      setTimeout(() => setSettingsSuccess(''), 4000);
    } catch (err: any) {
      setSettingsError(err.message || 'Failed to save settings.');
    } finally {
      setIsSettingsSubmitting(false);
    }
  };
  
  // Tag manager states
  const [newTagText, setNewTagText] = useState('');
  const [tagSearchTerm, setTagSearchTerm] = useState('');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingTagValue, setEditingTagValue] = useState('');
  const [tagToDelete, setTagToDelete] = useState<string | null>(null);
  const [isTagDeleteModalOpen, setIsTagDeleteModalOpen] = useState(false);
  const [tagError, setTagError] = useState('');
  const [tagSuccess, setTagSuccess] = useState('');
  const [isTagActionSubmitting, setIsTagActionSubmitting] = useState(false);

  // Stats
  const totalCount = apps.length;
  const superCount = apps.filter(a => a.category === 'super').length;
  const simpleCount = apps.filter(a => a.category === 'simple').length;
  const linkCount = apps.filter(a => a.category === 'link').length;
  const otherCount = apps.filter(a => a.category === 'other').length;

  // Filter apps
  const filteredApps = apps.filter(app => {
    const matchesSearch = app.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          app.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          app.url.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || app.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Sort apps category-wise: super apps first, simple apps second, links third, others last
  const getCategoryWeight = (cat: string) => {
    if (cat === 'super') return 0;
    if (cat === 'simple') return 1;
    if (cat === 'link') return 2;
    return 3; // 'other'
  };

  const sortedApps = [...filteredApps].sort((a, b) => {
    const weightA = getCategoryWeight(a.category);
    const weightB = getCategoryWeight(b.category);
    if (weightA !== weightB) {
      return weightA - weightB;
    }
    return (a.order || 0) - (b.order || 0);
  });

  return (
    <div id="admin-control-center-panel" className="space-y-6">
      
      {/* Admin Dashboard Welcoming Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-md border border-indigo-900/30">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black tracking-[0.2em] text-indigo-400 uppercase">
              Ecosystem Control Center
            </span>
            <h2 className="text-2xl font-black font-display tracking-tight mt-1">
              Application & Service Registry
            </h2>
            <p className="text-xs text-slate-300 font-medium max-w-2xl mt-1.5 leading-relaxed">
              As an authorized administrator or staff member, you have full control over the central directory. Any changes made here synchronize in real-time to all users connected across the platform.
            </p>
          </div>
          
          <button
            onClick={() => onAddApp()}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/20 border border-indigo-500 hover:scale-[1.02] active:scale-[0.98] cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>Register New Application</span>
          </button>
        </div>
      </div>

      {/* Sub-tab selection bar for Admin and Staff */}
      {currentUser && (
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveSubTab('apps')}
            className={`pb-3 text-xs font-black uppercase tracking-wider border-b-2 px-5 transition-all cursor-pointer ${
              activeSubTab === 'apps'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Applications Directory ({totalCount})
          </button>
          <button
            onClick={() => setActiveSubTab('tags')}
            className={`pb-3 text-xs font-black uppercase tracking-wider border-b-2 px-5 transition-all cursor-pointer ${
              activeSubTab === 'tags'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Global Tags Manager ({globalTags.length})
          </button>
          {currentUser.role === 'admin' && (
            <button
              onClick={() => setActiveSubTab('backup')}
              className={`pb-3 text-xs font-black uppercase tracking-wider border-b-2 px-5 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeSubTab === 'backup'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              <span>System Backup & Restore</span>
            </button>
          )}
          <button
            onClick={() => setActiveSubTab('insights')}
            className={`pb-3 text-xs font-black uppercase tracking-wider border-b-2 px-5 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'insights'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            <span>View Insights</span>
          </button>
          {(currentUser.role === 'admin' || currentUser.role === 'developer') && (
            <button
              onClick={() => setActiveSubTab('settings')}
              className={`pb-3 text-xs font-black uppercase tracking-wider border-b-2 px-5 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeSubTab === 'settings'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Office Settings</span>
            </button>
          )}
        </div>
      )}

      {activeSubTab === 'tags' && currentUser ? (
        <div className="space-y-6">
          {/* Tag creation form */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
              Create New Global Tag
            </h3>
            
            <form 
              onSubmit={async (e) => {
                e.preventDefault();
                const clean = newTagText.trim().toLowerCase();
                if (!clean) return;
                
                if (globalTags.some(t => t.name.toLowerCase() === clean)) {
                  setTagError('This tag already exists in the global registry.');
                  return;
                }
                
                setIsTagActionSubmitting(true);
                setTagError('');
                setTagSuccess('');
                try {
                  await onCreateTag(clean);
                  setNewTagText('');
                  setTagSuccess(`Successfully created tag "${clean}"`);
                  setTimeout(() => setTagSuccess(''), 3000);
                } catch (err: any) {
                  setTagError(err.message || 'Failed to create tag.');
                } finally {
                  setIsTagActionSubmitting(false);
                }
              }}
              className="flex gap-3 max-w-md"
            >
              <input
                type="text"
                placeholder="e.g. analytics, billing, customer-support..."
                value={newTagText}
                onChange={(e) => setNewTagText(e.target.value.replace(/[^a-zA-Z0-9-]/g, ''))}
                required
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isTagActionSubmitting}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>Create Tag</span>
              </button>
            </form>
            
            {tagError && <p className="text-xs font-bold text-red-600 bg-red-50 p-2 rounded-lg">{tagError}</p>}
            {tagSuccess && <p className="text-xs font-bold text-emerald-600 bg-emerald-50 p-2 rounded-lg">{tagSuccess}</p>}
          </div>

          {/* Tags list table/grid */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 justify-between items-center">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
                Active Tags Registry ({globalTags.length})
              </h3>
              
              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter active tags..."
                  value={tagSearchTerm}
                  onChange={(e) => setTagSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-slate-700 font-medium"
                />
              </div>
            </div>

            {globalTags.length === 0 ? (
              <div className="text-center py-16 px-4">
                <Tag className="h-10 w-10 mx-auto text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-sm font-semibold text-slate-500">No global tags registered yet</p>
                <p className="text-xs text-slate-400 mt-1">Tags from existing apps will be auto-seeded shortly.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="py-3 px-4">Tag Name</th>
                      <th className="py-3 px-4">Applications Association</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {globalTags
                      .filter(t => t.name.toLowerCase().includes(tagSearchTerm.toLowerCase()))
                      .map((tag) => {
                        const count = apps.filter(a => a.tags?.includes(tag.name)).length;
                        const isEditing = editingTag === tag.id;
                        
                        return (
                          <tr key={tag.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-3 px-4 text-sm font-bold text-slate-800">
                              {isEditing ? (
                                <div className="flex items-center gap-2 max-w-xs">
                                  <input
                                    type="text"
                                    value={editingTagValue}
                                    onChange={(e) => setEditingTagValue(e.target.value.replace(/[^a-zA-Z0-9-]/g, ''))}
                                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                                    autoFocus
                                  />
                                  <button
                                    onClick={async () => {
                                      const cleanNew = editingTagValue.trim().toLowerCase();
                                      if (!cleanNew) return;
                                      if (cleanNew === tag.name) {
                                        setEditingTag(null);
                                        return;
                                      }
                                      setIsTagActionSubmitting(true);
                                      try {
                                        await onEditTag(tag.name, cleanNew);
                                        setEditingTag(null);
                                        setTagSuccess(`Successfully renamed tag to "${cleanNew}"`);
                                        setTimeout(() => setTagSuccess(''), 3000);
                                      } catch (err: any) {
                                        setTagError(err.message || 'Failed to rename tag.');
                                        setTimeout(() => setTagError(''), 4000);
                                      } finally {
                                        setIsTagActionSubmitting(false);
                                      }
                                    }}
                                    className="h-7 w-7 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 hover:bg-indigo-100 transition-colors flex items-center justify-center cursor-pointer"
                                    title="Save Rename"
                                  >
                                    <Save className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setEditingTag(null)}
                                    className="h-7 w-7 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 hover:bg-slate-100 transition-colors flex items-center justify-center cursor-pointer"
                                    title="Cancel"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <span className="bg-slate-100 text-slate-700 rounded-lg px-2.5 py-1 text-xs font-black uppercase tracking-wider border border-slate-200">
                                  {tag.name}
                                </span>
                              )}
                            </td>
                            
                            <td className="py-3 px-4 text-xs font-semibold text-slate-500">
                              <span className={count > 0 ? 'text-indigo-600 font-bold' : 'text-slate-400 font-medium'}>
                                {count} {count === 1 ? 'application' : 'applications'}
                              </span>
                            </td>
                            
                            <td className="py-3 px-4 text-right">
                              {!isEditing && (
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => {
                                      setEditingTag(tag.id);
                                      setEditingTagValue(tag.name);
                                    }}
                                    className="h-8 w-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition-all flex items-center justify-center cursor-pointer"
                                    title="Rename Tag"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setTagToDelete(tag.name);
                                      setIsTagDeleteModalOpen(true);
                                    }}
                                    className="h-8 w-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all flex items-center justify-center cursor-pointer"
                                    title="Delete Tag"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          
          <ConfirmationModal
            isOpen={isTagDeleteModalOpen}
            onClose={() => {
              setIsTagDeleteModalOpen(false);
              setTagToDelete(null);
            }}
            onConfirm={async () => {
              if (!tagToDelete) return;
              setIsTagActionSubmitting(true);
              try {
                await onDeleteTag(tagToDelete);
                setTagSuccess(`Successfully deleted tag "${tagToDelete}"`);
                setTimeout(() => setTagSuccess(''), 3000);
              } catch (err: any) {
                setTagError(err.message || 'Failed to delete tag.');
                setTimeout(() => setTagError(''), 4000);
              } finally {
                setIsTagActionSubmitting(false);
                setIsTagDeleteModalOpen(false);
                setTagToDelete(null);
              }
            }}
            title="Permanently Delete Tag?"
            message={`Are you sure you want to delete the tag "${tagToDelete}"? This will permanently erase the tag from the registry and disassociate it from all applications in the directory.`}
            actionLabel="Delete Tag"
          />
        </div>
      ) : activeSubTab === 'settings' && (currentUser?.role === 'admin' || currentUser?.role === 'developer') ? (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              <span>Global Office & Portal Configurations</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Customize the portal header logo, name, address, and standout customizable banner message.
            </p>
          </div>

          <form onSubmit={handleSettingsSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Office Name */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Office Name
                </label>
                <input
                  type="text"
                  required
                  value={settingsName}
                  onChange={(e) => setSettingsName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. LGA - North Nilandheatholhu Branch"
                />
              </div>

              {/* Office Address */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Office Address
                </label>
                <input
                  type="text"
                  required
                  value={settingsAddress}
                  onChange={(e) => setSettingsAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. Dh. Kudahuvadhoo, Maldives"
                />
              </div>
            </div>

            {/* Custom Office Logo Section */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Custom Office Logo
              </label>
              
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="h-16 w-16 rounded-xl border border-slate-200 bg-transparent flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                  {settingsLogo ? (
                    <img src={settingsLogo} alt="Preview" className="h-full w-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <Grid className="h-8 w-8 text-slate-300" />
                  )}
                </div>

                <div className="flex-1 w-full space-y-2 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <label className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5">
                      <Upload className="h-3.5 w-3.5 text-slate-500" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              if (event.target?.result) {
                                setSettingsLogo(event.target.result as string);
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>

                    {settingsLogo && (
                      <button
                        type="button"
                        onClick={() => setSettingsLogo('')}
                        className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Reset to Default</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Supports PNG, JPG, or SVG. Replaces the default Grid icon in the header.
                  </p>
                </div>
              </div>
            </div>

            {/* App Metrics Visibility (Ratings, Reviews & Views Toggle Settings) */}
            <div className="bg-slate-50 border border-slate-200 p-4.5 rounded-xl space-y-4">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-indigo-600" />
                <span>App Metrics Visibility Settings</span>
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed font-bold">
                Configure whether public visitors (non-logged-in users) and staff users can see application metrics such as ratings, reviews, and view counts. 
                <span className="text-indigo-600 block mt-1">Note: Administrators and Developers will always be able to see these metrics regardless of settings.</span>
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Ratings & Reviews Toggle */}
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200/60 shadow-2xs hover:border-slate-300 transition-all">
                  <div className="space-y-0.5 pr-4">
                    <span className="block text-xs font-extrabold text-slate-800">Ratings & Reviews Display</span>
                    <span className="block text-[10px] text-slate-400 font-medium">Show ratings and enable review/rating modal for public and staff</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettingsDisablePublicRatingsReviews(!settingsDisablePublicRatingsReviews)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      !settingsDisablePublicRatingsReviews ? 'bg-indigo-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        !settingsDisablePublicRatingsReviews ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Views Toggle */}
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200/60 shadow-2xs hover:border-slate-300 transition-all">
                  <div className="space-y-0.5 pr-4">
                    <span className="block text-xs font-extrabold text-slate-800">Application Views Display</span>
                    <span className="block text-[10px] text-slate-400 font-medium">Show application view counters and interactive trends for public and staff</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettingsDisablePublicViews(!settingsDisablePublicViews)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      !settingsDisablePublicViews ? 'bg-indigo-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        !settingsDisablePublicViews ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Simple & Other Descriptions Toggle */}
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200/60 shadow-2xs hover:border-slate-300 transition-all">
                  <div className="space-y-0.5 pr-4">
                    <span className="block text-xs font-extrabold text-slate-800">Compact Descriptions</span>
                    <span className="block text-[10px] text-slate-400 font-medium">Show one line of description for simple and other category apps</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettingsShowSimpleOtherDescriptions(!settingsShowSimpleOtherDescriptions)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      settingsShowSimpleOtherDescriptions ? 'bg-indigo-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        settingsShowSimpleOtherDescriptions ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Primary Brand Color Config */}
            <div className="bg-slate-50 border border-slate-200 p-4.5 rounded-xl space-y-4">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="h-4 w-4 text-indigo-600" />
                <span>Primary Brand Theme Color</span>
              </h4>

              <p className="text-xs text-slate-400 font-bold leading-relaxed">
                Choose a signature theme color for your workspace. This dynamically regenerates a cohesive color system (shades 50-950) used for all indicators, buttons, hover states, rings, and active UI controls.
              </p>

              <div className="space-y-3.5">
                {/* Preset circles */}
                <div className="space-y-1.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Quick Presets</span>
                  <div className="flex flex-wrap gap-2.5">
                    {[
                      { name: 'Indigo', hex: '#4f46e5' },
                      { name: 'Emerald', hex: '#10b981' },
                      { name: 'Rose', hex: '#f43f5e' },
                      { name: 'Amber', hex: '#f59e0b' },
                      { name: 'Blue', hex: '#3b82f6' },
                      { name: 'Violet', hex: '#8b5cf6' },
                      { name: 'Slate', hex: '#64748b' },
                      { name: 'Teal', hex: '#0d9488' },
                      { name: 'Orange', hex: '#f97316' },
                    ].map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => setSettingsPrimaryColor(preset.hex)}
                        className={`group relative h-8 px-2.5 rounded-lg border flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                          settingsPrimaryColor.toLowerCase() === preset.hex.toLowerCase()
                            ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 ring-2 ring-indigo-500/20'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                        title={preset.name}
                      >
                        <span 
                          className="w-3.5 h-3.5 rounded-full border border-black/5 shrink-0 shadow-xs" 
                          style={{ backgroundColor: preset.hex }} 
                        />
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Color Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1.5 border-t border-slate-100">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <span>Custom HEX Color</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={settingsPrimaryColor.startsWith('#') && settingsPrimaryColor.length === 7 ? settingsPrimaryColor : '#4f46e5'}
                        onChange={(e) => setSettingsPrimaryColor(e.target.value)}
                        className="w-10 h-10 p-0.5 border border-slate-200 rounded-lg cursor-pointer bg-white"
                      />
                      <input
                        type="text"
                        required
                        value={settingsPrimaryColor}
                        onChange={(e) => setSettingsPrimaryColor(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        placeholder="#4f46e5"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col justify-end">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-bold p-3 bg-white border border-slate-100 rounded-xl">
                      <span className="w-4 h-4 rounded-full shadow-xs border border-black/5 shrink-0 animate-pulse" style={{ backgroundColor: settingsPrimaryColor }} />
                      <div className="min-w-0">
                        <p className="text-slate-700 font-black truncate">Active Selection</p>
                        <p className="font-mono text-[10px] text-slate-400 mt-0.5">{settingsPrimaryColor.toUpperCase()}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Announcement Banner Config */}
            <div className="bg-indigo-50/50 border border-indigo-100 p-4.5 rounded-xl space-y-4">
              <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="h-4 w-4 text-indigo-600" />
                <span>Custom Announcement Banner Message</span>
              </h4>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Banner Message Text
                  </label>
                  <input
                    type="text"
                    value={settingsMessage}
                    onChange={(e) => setSettingsMessage(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    placeholder="e.g. Integrated Application Ecosystem"
                  />
                </div>

                {/* Theme Selection */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Banner Visual Theme
                  </label>
                  <p className="text-[10px] text-slate-400 font-bold leading-normal mb-2">
                    Choose "Custom Plain Colors" to use your custom HEX colors below, or select an outstanding, animated brilliant theme.
                  </p>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { id: 'plain', label: 'Plain Colors', desc: 'Custom HEX colors', bg: 'bg-white border-slate-200 text-slate-800' },
                      { id: 'aurora', label: 'Cosmic Aurora 🌌', desc: 'Purple-indigo shift', bg: 'theme-banner-aurora border-indigo-950 text-white' },
                      { id: 'sunset', label: 'Sunset Breeze 🌅', desc: 'Peach-coral flow', bg: 'theme-banner-sunset border-amber-900 text-amber-950' },
                      { id: 'cyber', label: 'Neon Cyber 🦾', desc: 'Pulsing cyan/pink', bg: 'theme-banner-cyber border-cyan-950 text-cyan-200' },
                      { id: 'emerald', label: 'Emerald Forest 🌲', desc: 'Jade-mint wave', bg: 'theme-banner-emerald border-emerald-950 text-emerald-100' },
                      { id: 'electric', label: 'Electric Sunset ⚡', desc: 'Rapid violet-rose wave', bg: 'theme-banner-electric border-pink-950 text-pink-100' },
                      { id: 'gold', label: 'Golden Shimmer ✨', desc: 'Luxury gold dust stream', bg: 'theme-banner-gold border-amber-950 text-amber-100' },
                      { id: 'royal', label: 'Royal Velvet 👑', desc: 'Rich velvet flow', bg: 'theme-banner-royal border-violet-950 text-violet-100' }
                    ].map((themeItem) => (
                      <button
                        key={themeItem.id}
                        type="button"
                        onClick={() => setSettingsTheme(themeItem.id)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between h-20 shadow-xs relative overflow-hidden ${themeItem.bg} ${
                          settingsTheme === themeItem.id
                            ? 'ring-4 ring-indigo-500/30 scale-[1.02] border-indigo-600'
                            : 'hover:scale-[1.01]'
                        }`}
                      >
                        <span className="text-[10px] font-black uppercase tracking-wider relative z-10 block truncate">
                          {themeItem.label}
                        </span>
                        <span className="text-[8px] font-bold opacity-80 relative z-10 block leading-tight mt-1">
                          {themeItem.desc}
                        </span>
                        {settingsTheme === themeItem.id && (
                          <span className="absolute top-1.5 right-1.5 bg-indigo-600 text-white p-0.5 rounded-full z-20">
                            <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {settingsTheme === 'plain' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
                    {/* Text Color */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{ backgroundColor: settingsTextColor }} />
                        <span>Text Color (Hex)</span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settingsTextColor.startsWith('#') && settingsTextColor.length === 7 ? settingsTextColor : '#1e1b4b'}
                          onChange={(e) => setSettingsTextColor(e.target.value)}
                          className="w-10 h-10 p-0.5 border border-slate-200 rounded-lg cursor-pointer bg-white"
                        />
                        <input
                          type="text"
                          required
                          value={settingsTextColor}
                          onChange={(e) => setSettingsTextColor(e.target.value)}
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          placeholder="#1e1b4b"
                        />
                      </div>
                    </div>

                    {/* Background Color */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{ backgroundColor: settingsBgColor }} />
                        <span>Background Color (Hex)</span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settingsBgColor.startsWith('#') && settingsBgColor.length === 7 ? settingsBgColor : '#e0e7ff'}
                          onChange={(e) => setSettingsBgColor(e.target.value)}
                          className="w-10 h-10 p-0.5 border border-slate-200 rounded-lg cursor-pointer bg-white"
                        />
                        <input
                          type="text"
                          required
                          value={settingsBgColor}
                          onChange={(e) => setSettingsBgColor(e.target.value)}
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          placeholder="#e0e7ff"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-indigo-900/10 border border-indigo-200/50 rounded-xl text-center text-indigo-950 text-[10px] font-black uppercase tracking-widest animate-fade-in">
                    🎨 Colors are auto-driven by active brilliant theme: {settingsTheme.toUpperCase()}
                  </div>
                )}

                {/* Live Preview */}
                <div className="space-y-1.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Live Banner Preview</span>
                  {settingsTheme === 'plain' ? (
                    <div
                      style={{ backgroundColor: settingsBgColor || '#e0e7ff', color: settingsTextColor || '#1e1b4b' }}
                      className="w-full text-center py-4 px-4 rounded-xl text-xs font-black uppercase tracking-wider shadow-inner transition-all border border-black/5"
                    >
                      {settingsMessage || "Integrated Application Ecosystem"}
                    </div>
                  ) : (
                    <div
                      className={`w-full text-center py-4 px-4 rounded-xl text-xs font-black uppercase tracking-wider shadow-inner transition-all border border-black/10 theme-banner-${settingsTheme}`}
                    >
                      <span className="theme-text">{settingsMessage || "Integrated Application Ecosystem"}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Error/Success messages */}
            {settingsError && <p className="text-xs font-bold text-red-600 bg-red-50 p-2 rounded-lg">{settingsError}</p>}
            {settingsSuccess && <p className="text-xs font-bold text-emerald-600 bg-emerald-50 p-2 rounded-lg">{settingsSuccess}</p>}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSettingsSubmitting}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
              >
                {isSettingsSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save Configuration</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      ) : activeSubTab === 'insights' && currentUser ? (
        <AdminInsightsView apps={apps} globalTags={globalTags} />
      ) : activeSubTab === 'backup' && currentUser?.role === 'admin' ? (
        <AdminBackupRestoreView
          onExportBackup={onExportBackup}
          onRestoreBackup={onRestoreBackup}
          onResetDatabase={onResetDatabase}
          currentUser={currentUser}
        />
      ) : (
        <>
          {/* Quick Status Stats Card Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-4">
              <div className="h-10 w-10 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-center text-slate-600">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Catalog</p>
                <p className="text-xl font-black text-slate-800 leading-none mt-1">{totalCount}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-4">
              <div className="h-10 w-10 bg-indigo-50 border border-indigo-100 rounded-lg flex items-center justify-center text-indigo-600">
                <Grid className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Super Apps</p>
                <p className="text-xl font-black text-slate-800 leading-none mt-1">{superCount}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-4">
              <div className="h-10 w-10 bg-emerald-50 border border-emerald-100 rounded-lg flex items-center justify-center text-emerald-600">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Simple Apps</p>
                <p className="text-xl font-black text-slate-800 leading-none mt-1">{simpleCount}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-4">
              <div className="h-10 w-10 bg-amber-50 border border-amber-100 rounded-lg flex items-center justify-center text-amber-600">
                <Link className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">Useful Links</p>
                <p className="text-xl font-black text-slate-800 leading-none mt-1">{linkCount}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-4 col-span-2 sm:col-span-1">
              <div className="h-10 w-10 bg-sky-50 border border-sky-100 rounded-lg flex items-center justify-center text-sky-600">
                <Tag className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Other Apps</p>
                <p className="text-xl font-black text-slate-800 leading-none mt-1">{otherCount}</p>
              </div>
            </div>

          </div>

      {/* Search & Filter Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 justify-between items-center">
        
        {/* Search */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search applications by name, url or keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-slate-700 font-medium"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1.5 w-full md:w-auto shrink-0 justify-end overflow-x-auto pb-1 md:pb-0">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2 hidden sm:inline flex-shrink-0">
            Category:
          </span>
          
          <button
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border shrink-0 ${
              categoryFilter === 'all'
                ? 'bg-slate-800 border-slate-800 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All
          </button>
          
          <button
            onClick={() => setCategoryFilter('super')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border shrink-0 ${
              categoryFilter === 'super'
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-indigo-50'
            }`}
          >
            Super Apps
          </button>

          <button
            onClick={() => setCategoryFilter('simple')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border shrink-0 ${
              categoryFilter === 'simple'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-emerald-50'
            }`}
          >
            Simple Apps
          </button>

          <button
            onClick={() => setCategoryFilter('link')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border shrink-0 ${
              categoryFilter === 'link'
                ? 'bg-amber-500 border-amber-500 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-amber-50'
            }`}
          >
            Links
          </button>

          <button
            onClick={() => setCategoryFilter('other')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border shrink-0 ${
              categoryFilter === 'other'
                ? 'bg-sky-500 border-sky-500 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-sky-50'
            }`}
          >
            Other Apps
          </button>
        </div>

      </div>

      {/* Reordering Affordance Tip */}
      <div className="bg-indigo-50/50 border border-indigo-100/80 rounded-xl p-3.5 flex items-center gap-3 text-xs text-indigo-950 font-medium animate-fade-in">
        <div className="h-7 w-7 bg-indigo-100/80 text-indigo-600 rounded-lg flex items-center justify-center shrink-0">
          <ListOrdered className="h-4 w-4" />
        </div>
        <p className="leading-relaxed">
          <span className="font-bold text-indigo-900">Manual Reordering Enabled:</span> Simply drag and drop using the <span className="font-bold text-indigo-900">Grip ⠿ handle</span> on any row to reorder applications within their respective categories. Your sort order is saved instantly.
        </p>
      </div>

      {/* Applications Directory Table Layout */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {sortedApps.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Compass className="h-10 w-10 mx-auto text-slate-300 stroke-[1.5] mb-2" />
            <p className="text-sm font-semibold text-slate-500">No applications matched your search filters</p>
            <p className="text-xs text-slate-400 mt-1">Try modifying your query or select a different category filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="py-3 px-4 w-12 text-center">Grip</th>
                  <th className="py-3 px-4">App Details</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Sort Order</th>
                  <th className="py-3 px-4">Destination Link</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedApps.map((app) => (
                  <tr 
                    key={app.id}
                    draggable={true}
                    onDragStart={(e) => handleDragStart(e, app)}
                    onDragOver={(e) => handleDragOver(e, app)}
                    onDragLeave={handleDragLeave}
                    onDragEnd={handleDragEnd}
                    onDrop={(e) => handleDrop(e, app)}
                    className={`transition-all duration-150 cursor-grab active:cursor-grabbing ${
                      draggedApp?.id === app.id ? 'opacity-30 bg-slate-100' : ''
                    } ${
                      dragOverId === app.id ? 'bg-indigo-50/80 scale-[0.99] shadow-inner border-y-2 border-indigo-500/80' : 'hover:bg-slate-50/50'
                    }`}
                  >
                    
                    {/* Grip Handle */}
                    <td className="py-4 px-3 w-12 text-center shrink-0">
                      <div className="flex items-center justify-center text-slate-300 hover:text-indigo-600 transition-colors">
                        <GripVertical className="h-4 w-4 cursor-grab active:cursor-grabbing" />
                      </div>
                    </td>
                    
                    {/* App Details with Icon */}
                    <td className="py-4 px-4 min-w-[240px]">
                      <div className="flex items-center gap-3">
                        <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                          app.category === 'super' 
                            ? 'bg-indigo-50 border-indigo-100 text-indigo-600' 
                            : app.category === 'simple' 
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-600' 
                            : app.category === 'other'
                            ? 'bg-sky-50 border-sky-100 text-sky-600'
                            : 'bg-amber-50 border-amber-100 text-amber-600'
                        }`}>
                          <LucideIcon name={app.icon} className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-800 truncate">{app.name}</p>
                          <p className="text-[11px] text-slate-400 font-medium truncate max-w-[280px]" title={app.description}>
                            {app.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category badge */}
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        app.category === 'super'
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                          : app.category === 'simple'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : app.category === 'other'
                          ? 'bg-sky-50 border-sky-200 text-sky-700'
                          : 'bg-amber-50 border-amber-200 text-amber-700'
                      }`}>
                        <Tag className="h-2.5 w-2.5" />
                        <span>{app.category}</span>
                      </span>
                    </td>

                    {/* Order */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 text-slate-600 font-mono text-xs">
                        <ListOrdered className="h-3.5 w-3.5 text-slate-400" />
                        <span>{app.order || 1}</span>
                      </div>
                    </td>

                    {/* Destination URL */}
                    <td className="py-4 px-4 max-w-[200px]">
                      <a
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 truncate hover:underline"
                      >
                        <span className="truncate">{app.url.replace(/^https?:\/\//i, '')}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onEditApp(app)}
                          className="h-8 w-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition-all flex items-center justify-center cursor-pointer"
                          title="Edit Settings"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteApp(app.id)}
                          className="h-8 w-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all flex items-center justify-center cursor-pointer"
                          title="Delete App"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )}

    </div>
  );
}
