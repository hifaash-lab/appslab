import React, { useState, useEffect } from 'react';
import { AppItem, UserAccount } from '../types';
import { AVAILABLE_ICONS } from '../data';
import LucideIcon from './LucideIcon';
import { X, Search, Tag, Plus, Palette, Users, Globe, Eye, UserPlus, ShieldCheck } from 'lucide-react';

const COLOR_PRESETS = [
  // Elegant Soft Pastel Shades
  { name: 'Indigo Mist', value: '#EEF2FF' },
  { name: 'Sky Breeze', value: '#F0F9FF' },
  { name: 'Mint Cream', value: '#ECFDF5' },
  { name: 'Sakura Pink', value: '#FDF2F8' },
  { name: 'Amber Glow', value: '#FFFBEB' },
  { name: 'Soft Violet', value: '#F5F3FF' },
  { name: 'Coral Cream', value: '#FFF5F5' },
  { name: 'Ocean Mist', value: '#F0FDFA' },
  { name: 'Lavender Blush', value: '#FFF0F5' },
  { name: 'Slate Slate', value: '#F8FAFC' },
  // Modern Vibrant Shades
  { name: 'Electric Indigo', value: '#4F46E5' },
  { name: 'Neon Emerald', value: '#10B981' },
  { name: 'Ocean Cyan', value: '#06B6D4' },
  { name: 'Sunset Orange', value: '#F97316' },
  { name: 'Vibrant Pink', value: '#EC4899' },
  { name: 'Crimson Red', value: '#EF4444' },
  { name: 'Royal Violet', value: '#8B5CF6' },
  { name: 'Golden Yellow', value: '#F59E0B' },
  { name: 'Teal Dream', value: '#14B8A6' },
  { name: 'Carbon Black', value: '#1E293B' }
];

interface AppFormModalProps {
  app: AppItem | null; // Null means adding a new app
  existingApps: AppItem[]; // For extracting previously used tags
  users: UserAccount[]; // List of registered users for assignment
  systemTags?: { id: string; name: string }[]; // ALL the tags created in the system
  onClose: () => void;
  onSave: (appData: Omit<AppItem, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
}

export default function AppFormModal({ app, existingApps, users, systemTags = [], onClose, onSave }: AppFormModalProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Globe');
  const [iconType, setIconType] = useState<'preset' | 'custom'>('preset');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'super' | 'simple' | 'link' | 'other'>('simple');
  const [url, setUrl] = useState('');
  const [order, setOrder] = useState(1);
  const [searchIcon, setSearchIcon] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [color, setColor] = useState('#ECFDF5');

  // Assignment & Visibility states
  const [isPublic, setIsPublic] = useState(true);
  const [assignedToAll, setAssignedToAll] = useState(true);
  const [assignedUserEmails, setAssignedUserEmails] = useState<string[]>([]);

  // Optional credentials and chat URL
  const [conversationUrl, setConversationUrl] = useState('');
  const [superAdminUsername, setSuperAdminUsername] = useState('');
  const [superAdminPassword, setSuperAdminPassword] = useState('');

  useEffect(() => {
    if (app) {
      setName(app.name);
      setIcon(app.icon || 'Globe');
      setDescription(app.description);
      setCategory(app.category);
      setUrl(app.url);
      setOrder(app.order || 1);
      setTags(app.tags || []);
      setColor(app.color || '#EEF2FF');
      setIsPublic(app.isPublic !== undefined ? app.isPublic : true);
      setAssignedToAll(app.assignedToAll !== undefined ? app.assignedToAll : true);
      setAssignedUserEmails(app.assignedUserEmails || []);
      setConversationUrl(app.conversationUrl || '');
      setSuperAdminUsername(app.superAdminUsername || '');
      setSuperAdminPassword(app.superAdminPassword || '');
      if (app.icon && (app.icon.startsWith('data:') || app.icon.startsWith('http://') || app.icon.startsWith('https://'))) {
        setIconType('custom');
      } else {
        setIconType('preset');
      }
    } else {
      setName('');
      setIcon('Globe');
      setDescription('');
      setCategory('simple');
      setUrl('');
      setOrder(1);
      setTags([]);
      setColor('#ECFDF5'); // Default to simple's smart default
      setIconType('preset');
      setIsPublic(true);
      setAssignedToAll(true);
      setAssignedUserEmails([]);
      setConversationUrl('');
      setSuperAdminUsername('');
      setSuperAdminPassword('');
    }
  }, [app]);

  const handlePngUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      setError('PNG icon size must be less than 500KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result && typeof event.target.result === 'string') {
        setIcon(event.target.result);
        setError('');
      }
    };
    reader.onerror = () => {
      setError('Failed to read PNG file.');
    };
    reader.readAsDataURL(file);
  };

  const filteredIcons = AVAILABLE_ICONS.filter(ic =>
    ic.toLowerCase().includes(searchIcon.toLowerCase())
  );

  const handleToggleTag = (tagText: string) => {
    const cleanTag = tagText.trim().toLowerCase();
    if (!cleanTag) return;
    if (tags.includes(cleanTag)) {
      setTags(tags.filter(t => t !== cleanTag));
    } else {
      setTags([...tags, cleanTag]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Please enter an app name.');
    if (!url.trim()) return setError('Please enter a destination URL.');
    if (!description.trim()) return setError('Please enter a brief description.');

    // Simple URL validation
    try {
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        throw new Error();
      }
    } catch {
      return setError('URL must start with http:// or https://');
    }

    setIsSubmitting(true);
    setError('');

    try {
      const appData = {
        name: name.trim(),
        icon,
        description: description.trim(),
        category,
        url: url.trim(),
        order: Number(order) || 1,
        tags, // Include the dynamic tags array
        color: color, // Include color settings
        isPublic,
        assignedToAll,
        assignedUserEmails,
        conversationUrl: conversationUrl.trim(),
        superAdminUsername: superAdminUsername.trim(),
        superAdminPassword: superAdminPassword.trim(),
        ...(app && { id: app.id }),
      };
      await onSave(appData);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save app information.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg lg:max-w-5xl rounded-2xl bg-white p-6 shadow-xl border border-slate-150 flex flex-col max-h-[95vh] lg:max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 shrink-0">
          <h2 className="text-xl font-bold text-slate-900">
            {app ? 'Edit Application Settings' : 'Register New Application'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 mt-4 flex-1 flex flex-col justify-between">
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-600">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Left Column: Core Fields */}
              <div className="space-y-4">
                {/* App Name */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    App Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Analytics Platform"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Short Description */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Short Description
                  </label>
                  <textarea
                    required
                    rows={2}
                    maxLength={150}
                    placeholder="Briefly describe what this applet does..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none resize-none"
                  />
                  <p className="text-right text-[10px] text-slate-400 mt-1">
                    {description.length}/150 characters
                  </p>
                </div>

                {/* Destination URL */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Destination URL
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="https://example.com"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Category & Order */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => {
                        const newCat = e.target.value as 'super' | 'simple' | 'link' | 'other';
                        setCategory(newCat);
                        // Auto-adjust default color matching standard color palette defaults if user hasn't modified it
                        if (color === '#EEF2FF' || color === '#ECFDF5' || color === '#F8FAFC' || color === '#EFF6FF') {
                          if (newCat === 'super') setColor('#EEF2FF');
                          else if (newCat === 'simple') setColor('#ECFDF5');
                          else if (newCat === 'link') setColor('#F8FAFC');
                          else if (newCat === 'other') setColor('#EFF6FF');
                        }
                      }}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="super">Super App</option>
                      <option value="simple">Simple App</option>
                      <option value="link">Useful Link</option>
                      <option value="other">Other App</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={order}
                      onChange={(e) => setOrder(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Credentials & Chat Integration (Optional) */}
                <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-4.5 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4.5 w-4.5 text-indigo-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">App Credentials & Conversation (Optional)</h3>
                  </div>

                  <div className="space-y-3">
                    {/* Conversation URL */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Conversation URL
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. https://chat.google.com/..."
                        value={conversationUrl}
                        onChange={(e) => setConversationUrl(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Super Admin Username */}
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Super Admin Username
                        </label>
                        <input
                          type="text"
                          placeholder="Admin username"
                          value={superAdminUsername}
                          onChange={(e) => setSuperAdminUsername(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      {/* Super Admin Password */}
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Super Admin Password
                        </label>
                        <input
                          type="text"
                          placeholder="Admin password"
                          value={superAdminPassword}
                          onChange={(e) => setSuperAdminPassword(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* App Assignment & Visibility Options */}
                <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-4.5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4.5 w-4.5 text-slate-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">App Visibility & Assignment</h3>
                  </div>

                  <div className="space-y-3">
                    {/* Public Toggle Checkbox */}
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPublic}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setIsPublic(val);
                          if (val) {
                            // If it's public, it's visible to everyone
                            setAssignedToAll(true);
                          }
                        }}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                          <Globe className="h-3.5 w-3.5 text-slate-500" />
                          <span>Visible to Public (Unauthenticated Visitors)</span>
                        </span>
                        <p className="text-[10px] text-slate-500 font-medium leading-normal">
                          Public users can find and view this application on the homepage without signing in.
                        </p>
                      </div>
                    </label>

                    {/* All Signed-in Users Checkbox */}
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={assignedToAll || isPublic}
                        disabled={isPublic} // Always true and disabled if isPublic is true, since public apps are also visible to all signed-in users
                        onChange={(e) => setAssignedToAll(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:bg-slate-100 disabled:text-indigo-400"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-slate-500" />
                          <span>Assign to All Signed-in Users</span>
                        </span>
                        <p className="text-[10px] text-slate-500 font-medium leading-normal">
                          All authenticated staff and developer users will instantly see this application in their library.
                        </p>
                      </div>
                    </label>
                  </div>

                  {/* Individual User Assignments list - only show/enable when not public and not assigned to all */}
                  {(!isPublic && !assignedToAll) ? (
                    <div className="border-t border-slate-200 pt-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5">
                        <UserPlus className="h-4 w-4 text-slate-500" />
                        <span className="text-xs font-bold text-slate-700">Assign to Specific Users</span>
                      </div>
                      
                      {users.length === 0 ? (
                        <p className="text-[11px] text-slate-400 font-medium">No other users registered in directory yet.</p>
                      ) : (
                        <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg bg-white p-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {users.map((u) => {
                              const isSelected = assignedUserEmails.includes(u.email.toLowerCase());
                              return (
                                <label key={u.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => {
                                      const emailLower = u.email.toLowerCase();
                                      if (e.target.checked) {
                                        setAssignedUserEmails([...assignedUserEmails, emailLower]);
                                      } else {
                                        setAssignedUserEmails(assignedUserEmails.filter(em => em !== emailLower));
                                      }
                                    }}
                                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-bold text-slate-800 truncate">{u.name}</div>
                                    <div className="text-[10px] text-slate-400 font-mono font-medium truncate leading-none mt-0.5" title={u.email}>{u.email}</div>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border-t border-slate-150 pt-2.5 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      ✓ Visible to all because {isPublic ? "public access is enabled" : "assign to all is enabled"}.
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Tags & Icons */}
              <div className="space-y-4">
                {/* Tagging section */}
                <div className="bg-slate-50/50 rounded-xl p-3 border border-slate-150 space-y-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      <Tag className="h-3.5 w-3.5 text-slate-400" />
                      <span>Ecosystem Tagging</span>
                    </label>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Select appropriate tags for this application from the registered list below.
                    </p>
                  </div>

                  {/* Current Tags */}
                  {tags.length > 0 && (
                    <div>
                      <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                        Active Tags ({tags.length})
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto pr-1">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-2xs"
                          >
                            <span>{tag}</span>
                            <button
                              type="button"
                              onClick={() => handleToggleTag(tag)}
                              className="hover:bg-indigo-100 rounded-full p-0.5 text-indigo-500 hover:text-indigo-800 transition-colors cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Available Tags in the System */}
                  <div>
                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                      Available System Tags (Click to select)
                    </span>
                    {systemTags.length === 0 ? (
                      <p className="text-[10px] text-slate-400 font-medium">No system tags registered yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                        {systemTags
                          .map(t => t.name.toLowerCase())
                          .filter(t => !tags.includes(t))
                          .map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => handleToggleTag(tag)}
                              className="bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 text-slate-600 hover:text-indigo-700 text-[9px] font-bold uppercase tracking-wider rounded-lg px-2 py-0.5 transition-all cursor-pointer"
                            >
                              <span>+ {tag}</span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Icon Selector Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Application Icon
                    </label>
                    
                    {/* Tabs for Preset vs Custom */}
                    <div className="flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                      <button
                        type="button"
                        onClick={() => {
                          setIconType('preset');
                          if (icon.startsWith('data:')) {
                            setIcon('Globe');
                          }
                        }}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          iconType === 'preset'
                            ? 'bg-white text-indigo-600 shadow-2xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Preset
                      </button>
                      <button
                        type="button"
                        onClick={() => setIconType('custom')}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          iconType === 'custom'
                            ? 'bg-white text-indigo-600 shadow-2xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Upload PNG
                      </button>
                    </div>
                  </div>

                  {iconType === 'preset' ? (
                    <div className="space-y-3">
                      {/* Search and preview */}
                      <div className="flex gap-3">
                        <div className="relative flex-1">
                          <Search className="absolute left-2.5 top-2 text-slate-400 h-3.5 w-3.5" />
                          <input
                            type="text"
                            placeholder="Search preset icons..."
                            value={searchIcon}
                            onChange={(e) => setSearchIcon(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs shrink-0">
                          <span className="text-slate-500">Selected:</span>
                          <div className="flex items-center gap-1 text-indigo-600 font-bold">
                            <LucideIcon name={icon} className="h-3.5 w-3.5" />
                            <span>{icon}</span>
                          </div>
                        </div>
                      </div>

                      {/* Icon list */}
                      <div className="grid grid-cols-4 gap-2 border border-slate-150 rounded-xl p-2.5 max-h-36 overflow-y-auto bg-slate-50/50">
                        {filteredIcons.map((iconName) => (
                          <button
                            key={iconName}
                            type="button"
                            onClick={() => setIcon(iconName)}
                            className={`flex flex-col items-center justify-center p-1.5 rounded-lg border transition-all cursor-pointer ${
                              icon === iconName
                                ? 'border-indigo-500 bg-indigo-50/80 text-indigo-600 font-semibold shadow-xs'
                                : 'border-slate-100 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                            }`}
                          >
                            <LucideIcon name={iconName} className="h-4.5 w-4.5" />
                            <span className="text-[8px] mt-0.5 truncate max-w-full text-center text-slate-500">
                              {iconName}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* PNG Upload Component */}
                      <div className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl bg-slate-50/50">
                        <div className="w-14 h-14 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 shrink-0 shadow-2xs relative group overflow-hidden">
                          {icon && (icon.startsWith('data:') || icon.startsWith('http')) ? (
                            <img
                              src={icon}
                              alt="PNG Icon Preview"
                              className="w-10 h-10 object-contain"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="text-center p-1">
                              <span className="text-[9px] font-bold text-slate-400 block">No PNG</span>
                              <span className="text-[7px] text-slate-300 block">Uploaded</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-700">Custom PNG Icon</p>
                          <p className="text-[9px] text-slate-400 font-medium leading-normal">
                            Upload transparent background PNG. Max: 500KB.
                          </p>
                          
                          <div className="mt-1.5 flex gap-1.5">
                            <label className="bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/20 text-indigo-600 text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition-all cursor-pointer">
                              <span>Select PNG File</span>
                              <input
                                type="file"
                                accept="image/png, image/jpeg, image/webp"
                                onChange={handlePngUpload}
                                className="hidden"
                              />
                            </label>
                            {icon && (icon.startsWith('data:') || icon.startsWith('http')) && (
                              <button
                                type="button"
                                onClick={() => setIcon('Globe')}
                                className="bg-white border border-slate-200 hover:border-red-300 hover:bg-red-50/20 text-red-600 text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition-all cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Background color selection (elegant shades) - Moved here below icon select */}
                <div className="bg-slate-50/50 rounded-xl p-3 border border-slate-150 space-y-3">
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Palette className="h-3.5 w-3.5 text-slate-400 animate-pulse" />
                    <span>App Icon Background Color (Elegant Shades)</span>
                  </label>
                  
                  <div className="grid grid-cols-5 gap-2">
                    {COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setColor(preset.value)}
                        className={`group relative flex flex-col items-center justify-center p-1.5 rounded-lg border transition-all cursor-pointer ${
                          color.toLowerCase() === preset.value.toLowerCase()
                            ? 'border-indigo-600 bg-white ring-2 ring-indigo-600/20 shadow-xs scale-105 font-bold'
                            : 'border-slate-200 bg-white hover:border-slate-400'
                        }`}
                        title={preset.name}
                      >
                        <span 
                          className="w-6 h-6 rounded-full border border-slate-200/50 block shrink-0 shadow-2xs" 
                          style={{ backgroundColor: preset.value }}
                        />
                        <span className="text-[8px] font-bold text-slate-500 mt-1 truncate max-w-full text-center">
                          {preset.name.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Custom Color Selector */}
                  <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      Or Choose Custom Shade:
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer border border-slate-200 p-0.5"
                      />
                      <span className="text-xs font-mono font-bold text-slate-600 uppercase">
                        {color}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="border-t border-slate-100 pt-4 mt-6 flex justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? 'Saving App...' : app ? 'Save Changes' : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
