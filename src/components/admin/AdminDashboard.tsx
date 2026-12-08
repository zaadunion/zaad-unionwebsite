import { useState, useEffect, useCallback, useRef } from 'react';
import {
  LayoutDashboard,
  Settings,
  Users,
  Award,
  Image as ImageIcon,
  CalendarDays,
  MessageSquare,
  ShieldCheck,
  LogOut,
  Eye,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Search,
  CheckCircle2,
  Menu,
  X,
  Loader2,
  UploadCloud,
  Copy,
  MailOpen,
  Lock,
  Download,
  RefreshCw,
} from 'lucide-react';
import {
  fetchAllAdminData,
  saveSettingsDoc,
  upsertCommitteeMember,
  upsertGalleryImage,
  upsertEvent,
  upsertAchievement,
  removeDocument,
  markMessageRead,
  importOrMigrateUnionStore,
  exportUnionBackup,
} from '@/src/lib/unionStore';
import {
  SiteSettings,
  CommitteeMember,
  GalleryImage,
  UnionEvent,
  Achievement,
  ContactMessage,
  SectionKey,
} from '@/src/types/union';
import { DEFAULT_SITE_SETTINGS } from '@/src/lib/defaults';
import { MediaUploader } from '@/src/components/MediaUploader';
import { isValidDateYMD, sanitizeUrl } from '@/src/lib/validation';

type TabId =
  | 'overview'
  | 'settings'
  | 'committee'
  | 'gallery'
  | 'events'
  | 'achievements'
  | 'messages'
  | 'admins';

interface MediaAssetItem {
  url: string;
  publicId?: string;
  folder: string;
  filename: string;
  size: number;
  modifiedAt: string;
}

interface AdminDashboardProps {
  adminSessionToken: string;
  onSessionTokenUpdated: (token: string) => void;
  onNavigate: (path: string) => void;
  onSignedOut: () => void;
}

export function AdminDashboard({
  adminSessionToken,
  onSessionTokenUpdated,
  onNavigate,
  onSignedOut,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<TabId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Data States
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [hasDraft, setHasDraft] = useState(false);
  const [committee, setCommittee] = useState<CommitteeMember[]>([]);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [events, setEvents] = useState<UnionEvent[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetItem[]>([]);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState<boolean | null>(null);
  const [cloudinaryError, setCloudinaryError] = useState<string | null>(null);

  // Batch gallery upload ref
  const batchInputRef = useRef<HTMLInputElement>(null);
  const [batchCategory, setBatchCategory] = useState('Events');
  const [batchUploading, setBatchUploading] = useState(false);

  const [passcodeSource, setPasscodeSource] = useState<'env' | 'claimed' | 'none'>('none');

  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [updatingPasscode, setUpdatingPasscode] = useState(false);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadMediaLibrary = useCallback(async () => {
    try {
      const res = await fetch('/api/media', {
        headers: { Authorization: `Bearer ${adminSessionToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          configured?: boolean;
          error?: string;
          items?: MediaAssetItem[];
        };
        if (typeof data.configured === 'boolean') {
          setCloudinaryConfigured(data.configured);
        }
        setCloudinaryError(data.error || null);
        setMediaAssets(data.items || []);
      }
    } catch {
      // Non-fatal
    }
  }, [adminSessionToken]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      try {
        const statusRes = await fetch('/api/admin/passcode-status');
        if (statusRes.ok) {
          const st = (await statusRes.json()) as { source?: 'env' | 'claimed' | 'none' };
          if (st.source) setPasscodeSource(st.source);
        }
      } catch {
        // Non-fatal
      }

      const data = await fetchAllAdminData(adminSessionToken);
      setSettings(data.settings);
      setHasDraft(data.hasDraft);
      if (typeof data.cloudinaryConfigured === 'boolean') {
        setCloudinaryConfigured(data.cloudinaryConfigured);
      }
      setCommittee(data.committee);
      setGallery(data.gallery);
      setEvents(data.events);
      setAchievements(data.achievements);
      setMessages(data.messages);

      await loadMediaLibrary();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    } finally {
      setLoading(false);
    }
  }, [adminSessionToken, loadMediaLibrary]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleLogout = () => {
    onSignedOut();
  };

  const handleChangePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError(null);
    if (newPassInput.length < 8) {
      setPasscodeError('New admin password must be at least 8 characters.');
      return;
    }
    if (newPassInput !== confirmPassInput) {
      setPasscodeError('New passwords do not match.');
      return;
    }

    setUpdatingPasscode(true);
    try {
      const res = await fetch('/api/admin/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminSessionToken}`,
        },
        body: JSON.stringify({
          currentPassword: currentPassInput,
          newPassword: newPassInput,
          confirmPassword: confirmPassInput,
        }),
      });
      const body = (await res.json()) as { token?: string; error?: string };
      if (!res.ok) {
        setPasscodeError(body.error || 'Failed to update admin password.');
        return;
      }
      if (body.token) {
        onSessionTokenUpdated(body.token);
      }
      setPasscodeSource('claimed');
      setCurrentPassInput('');
      setNewPassInput('');
      setConfirmPassInput('');
      notify('Admin panel password saved.');
    } catch {
      setPasscodeError('Network error while updating admin password.');
    } finally {
      setUpdatingPasscode(false);
    }
  };

  // --- SITE SETTINGS ---
  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      await saveSettingsDoc('draft', settings, adminSessionToken);
      setHasDraft(true);
      notify('Draft saved. Use Preview Draft to review before publishing.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishLive = async () => {
    setSaving(true);
    try {
      await saveSettingsDoc('main', settings, adminSessionToken);
      setHasDraft(false);
      notify('Changes published live to the public website.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish live.');
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...settings.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setSettings({ ...settings, sectionOrder: next });
  };

  // --- COMMITTEE ---
  const [newMember, setNewMember] = useState({
    fullName: '',
    position: '',
    isPresident: false,
    biography: '',
    photoUrl: '',
    socialLinks: { instagram: '', linkedin: '', twitter: '' },
    displayOrder: 1,
    isPublished: true,
  });

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id = await upsertCommitteeMember(
        null,
        {
          ...newMember,
          displayOrder: committee.length + 1,
        },
        adminSessionToken
      );
      setCommittee([
        ...committee,
        { id, ...newMember, displayOrder: committee.length + 1 },
      ]);
      setNewMember({
        fullName: '',
        position: '',
        isPresident: false,
        biography: '',
        photoUrl: '',
        socialLinks: { instagram: '', linkedin: '', twitter: '' },
        displayOrder: committee.length + 2,
        isPublished: true,
      });
      notify('Committee member added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add member.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMember = async (m: CommitteeMember) => {
    setSaving(true);
    try {
      await upsertCommitteeMember(m.id, m, adminSessionToken);
      notify(`Saved ${m.fullName}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMember = async (id: string) => {
    await removeDocument('committee_members', id, adminSessionToken);
    setCommittee(committee.filter((c) => c.id !== id));
    notify('Committee member removed.');
  };

  // --- GALLERY & MULTI-UPLOAD ---
  const [newPhoto, setNewPhoto] = useState({
    title: '',
    category: 'Events',
    caption: '',
    imageUrl: '',
    displayOrder: 1,
    isPublished: true,
  });

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhoto.imageUrl) {
      notify('Please upload an image first.');
      return;
    }
    setSaving(true);
    try {
      const id = await upsertGalleryImage(
        null,
        {
          ...newPhoto,
          displayOrder: gallery.length + 1,
        },
        adminSessionToken
      );
      setGallery([...gallery, { id, ...newPhoto, displayOrder: gallery.length + 1 }]);
      setNewPhoto({
        title: '',
        category: 'Events',
        caption: '',
        imageUrl: '',
        displayOrder: gallery.length + 2,
        isPublished: true,
      });
      await loadMediaLibrary();
      notify('Photo published to gallery.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add gallery photo.');
    } finally {
      setSaving(false);
    }
  };

  const handleBatchGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setBatchUploading(true);
    try {
      let uploadedCount = 0;
      const created: GalleryImage[] = [];

      for (const file of files) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) continue;
        if (file.size > 5 * 1024 * 1024) continue;

        const formData = new FormData();
        formData.append('folder', 'gallery');
        formData.append('file', file);

        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminSessionToken}` },
          body: formData,
        });

        const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!res.ok) {
          notify(
            body.error ||
              (res.status === 503
                ? 'Cloudinary secrets are missing. Add them in Settings → Secrets first.'
                : `Upload failed (HTTP ${res.status}).`)
          );
          break;
        }
        if (body.url) {
          uploadedCount++;
          const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120);
          const item = {
            title: cleanTitle || 'Union Photo',
            category: batchCategory.trim() || 'Events',
            imageUrl: body.url,
            caption: '',
            displayOrder: gallery.length + uploadedCount,
            isPublished: true,
          };
          const id = await upsertGalleryImage(null, item, adminSessionToken);
          created.push({ id, ...item });
        }
      }

      if (created.length) {
        setGallery([...gallery, ...created]);
        await loadMediaLibrary();
        notify(`Uploaded ${created.length} gallery image(s) to Cloudinary.`);
      } else if (files.every((f) => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024)) {
        notify('No valid JPG/PNG/WebP images under 5MB were selected.');
      }
    } finally {
      setBatchUploading(false);
      if (batchInputRef.current) batchInputRef.current.value = '';
    }
  };

  const handleDeleteGallery = async (id: string) => {
    await removeDocument('gallery_images', id, adminSessionToken);
    setGallery(gallery.filter((g) => g.id !== id));
    notify('Gallery photo removed.');
  };

  const handleDeleteMediaFile = async (asset: MediaAssetItem) => {
    const deleteUrl = asset.publicId
      ? `/api/media?publicId=${encodeURIComponent(asset.publicId)}`
      : `/api/media/${asset.folder}/${asset.filename}`;
    const res = await fetch(deleteUrl, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminSessionToken}` },
    });
    if (res.ok) {
      setMediaAssets(
        mediaAssets.filter((m) =>
          asset.publicId ? m.publicId !== asset.publicId : m.url !== asset.url
        )
      );
      notify(`Deleted ${asset.filename} from Cloudinary.`);
    } else {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      notify(errBody.error || `Failed to delete ${asset.filename}.`);
    }
  };

  const [syncingBackup, setSyncingBackup] = useState(false);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const handleExportBackup = async () => {
    try {
      const blob = await exportUnionBackup(adminSessionToken);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `union-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Backup JSON downloaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export backup.');
    }
  };

  const handleMigrateCurrentStore = async () => {
    setSyncingBackup(true);
    try {
      const res = await importOrMigrateUnionStore({ migrateCurrentOnly: true }, adminSessionToken);
      await loadAll();
      notify(
        res.migratedCount > 0
          ? `Synced to Cloudinary and migrated ${res.migratedCount} image(s).`
          : 'Synced current website data to connected Cloudinary.'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to sync to Cloudinary.');
    } finally {
      setSyncingBackup(false);
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSyncingBackup(true);
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText) as unknown;
      const res = await importOrMigrateUnionStore({ store: parsed }, adminSessionToken);
      await loadAll();
      notify(
        res.migratedCount > 0
          ? `Imported backup & migrated ${res.migratedCount} image(s) to Cloudinary.`
          : 'Imported backup JSON to connected Cloudinary.'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid JSON backup or upload failed.');
    } finally {
      setSyncingBackup(false);
      if (backupInputRef.current) backupInputRef.current.value = '';
    }
  };

  // --- EVENTS ---
  const [newEvent, setNewEvent] = useState({
    title: '',
    eventDate: new Date().toISOString().slice(0, 10),
    location: '',
    description: '',
    posterUrl: '',
    status: 'upcoming' as 'upcoming' | 'completed',
    isPublished: true,
  });

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDateYMD(newEvent.eventDate)) {
      notify('Date must be in YYYY-MM-DD format.');
      return;
    }
    setSaving(true);
    try {
      const id = await upsertEvent(null, newEvent, adminSessionToken);
      setEvents([{ id, ...newEvent }, ...events]);
      setNewEvent({
        title: '',
        eventDate: new Date().toISOString().slice(0, 10),
        location: '',
        description: '',
        posterUrl: '',
        status: 'upcoming',
        isPublished: true,
      });
      notify('Event published.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish event.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEvent = async (ev: UnionEvent) => {
    if (!isValidDateYMD(ev.eventDate)) {
      notify('Date must be in YYYY-MM-DD format.');
      return;
    }
    setSaving(true);
    try {
      await upsertEvent(ev.id, ev, adminSessionToken);
      notify(`Saved ${ev.title}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    await removeDocument('events', id, adminSessionToken);
    setEvents(events.filter((ev) => ev.id !== id));
    notify('Event deleted.');
  };

  // --- ACHIEVEMENTS ---
  const [newAch, setNewAch] = useState({
    metricValue: '',
    title: '',
    description: '',
    category: 'Milestone',
    displayOrder: 1,
    isPublished: true,
  });

  const handleAddAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id = await upsertAchievement(
        null,
        {
          ...newAch,
          displayOrder: achievements.length + 1,
        },
        adminSessionToken
      );
      setAchievements([
        ...achievements,
        { id, ...newAch, displayOrder: achievements.length + 1 },
      ]);
      setNewAch({
        metricValue: '',
        title: '',
        description: '',
        category: 'Milestone',
        displayOrder: achievements.length + 2,
        isPublished: true,
      });
      notify('Achievement added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add achievement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAchievement = async (id: string) => {
    await removeDocument('achievements', id, adminSessionToken);
    setAchievements(achievements.filter((a) => a.id !== id));
    notify('Achievement removed.');
  };

  const unreadMessages = messages.filter((m) => !m.isRead).length;
  const qLower = searchQuery.toLowerCase();

  const navItems: Array<{ id: TabId; label: string; icon: React.ElementType }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'settings', label: 'Content & Layout', icon: Settings },
    { id: 'committee', label: 'President & Committee', icon: Users },
    { id: 'gallery', label: 'Media & Gallery', icon: ImageIcon },
    { id: 'events', label: 'Events', icon: CalendarDays },
    { id: 'achievements', label: 'Achievements', icon: Award },
    { id: 'messages', label: `Messages (${unreadMessages})`, icon: MessageSquare },
    { id: 'admins', label: 'Admin Password', icon: ShieldCheck },
  ];

  return (
    <div className="flex min-h-screen bg-[#071124] text-white">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-saath-gradient px-5 py-3 text-sm font-semibold text-white shadow-2xl">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-white/10 bg-[#09152B] p-5 flex flex-col justify-between transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="mb-7 flex items-center justify-between">
            <div>
              <p className="font-display text-base font-extrabold text-saath-gradient">
                ZAAD ADMIN
              </p>
              <p className="text-[11px] text-[#BDBDBD]">Full Access</p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden rounded-lg p-1 text-[#BDBDBD] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-saath-gradient text-white'
                    : 'text-[#BDBDBD] hover:bg-[#303030]/40 hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-8 space-y-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex w-full items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-xs font-medium text-[#51C4E5] hover:bg-[#303030]/40 transition"
          >
            <Eye className="h-4 w-4" /> View Live Website
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium text-red-400 hover:bg-red-500/10 transition"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#071124]/95 px-4 py-3.5 sm:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-white/10 p-2 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm text-[#BDBDBD]">
              Admin <span aria-hidden="true">/</span>{' '}
              <span className="font-semibold text-white capitalize">
                {navItems.find((n) => n.id === tab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#BDBDBD]" />
              <input
                placeholder="Search records..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-44 sm:w-56 rounded-xl border border-white/10 bg-[#0C1B36] py-2 pl-8 pr-3 text-xs text-white placeholder:text-[#BDBDBD]/60 focus:border-[#51C4E5] focus:outline-none"
              />
            </div>

            {tab === 'settings' && (
              <button
                type="button"
                disabled={saving}
                onClick={handlePublishLive}
                className="inline-flex items-center gap-1.5 rounded-xl bg-saath-gradient px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Publish Live
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">

          {loading ? (
            <div className="flex h-64 items-center justify-center gap-3 text-sm text-[#BDBDBD]">
              <Loader2 className="h-5 w-5 animate-spin text-[#51C4E5]" />
              Loading union workspace...
            </div>
          ) : (
            <>
              {/* 1. OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-8 max-w-6xl">
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[
                      { label: 'Committee Members', value: committee.length },
                      { label: 'Achievements', value: achievements.length },
                      { label: 'Gallery Images', value: gallery.length },
                      { label: 'Total Events', value: events.length },
                    ].map((stat) => (
                      <div key={stat.label} className="glass-panel rounded-2xl p-5">
                        <p className="text-xs text-[#BDBDBD]">{stat.label}</p>
                        <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#51C4E5]">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold">Recent Contact Messages</h2>
                        <button
                          type="button"
                          onClick={() => setTab('messages')}
                          className="text-xs font-semibold text-[#51C4E5] hover:underline"
                        >
                          Open Inbox
                        </button>
                      </div>

                      {messages.length === 0 ? (
                        <p className="text-xs text-[#BDBDBD]">
                          No messages submitted from the contact form yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-white/10">
                          {messages.slice(0, 5).map((m) => (
                            <div
                              key={m.id}
                              className="flex items-center justify-between gap-4 py-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-white truncate">
                                  {m.subject}
                                  {!m.isRead ? ' · New' : ''}
                                </p>
                                <p className="text-[#BDBDBD] truncate">
                                  {m.senderName} · {m.senderEmail}
                                </p>
                              </div>
                              <span className="font-mono-tabular text-[#BDBDBD] shrink-0">
                                {m.createdAt ? new Date(m.createdAt).toLocaleDateString() : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
                      <h2 className="text-base font-bold">Workspace Status</h2>
                      <div className="space-y-2.5 text-xs text-[#BDBDBD]">
                        <div className="flex justify-between">
                          <span>Union Name</span>
                          <span className="font-semibold text-white">{settings.unionName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Unread Messages</span>
                          <span className="font-mono-tabular font-semibold text-[#51C4E5]">
                            {unreadMessages}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Uploaded Media Files</span>
                          <span className="font-mono-tabular font-semibold text-white">
                            {mediaAssets.length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Cloud Photo Storage</span>
                          <span
                            className={`font-semibold ${
                              cloudinaryConfigured ? 'text-[#51C4E5]' : 'text-amber-300'
                            }`}
                          >
                            {cloudinaryConfigured
                              ? 'Cloudinary Connected'
                              : cloudinaryError
                              ? 'Credential Mismatch'
                              : 'Setup Required'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Unpublished Draft</span>
                          <span className="font-semibold text-white">
                            {hasDraft ? 'Saved (Ready to Preview)' : 'None'}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setTab('settings')}
                          className="rounded-xl bg-saath-gradient px-4 py-2 text-xs font-semibold text-white"
                        >
                          Edit Homepage Content
                        </button>
                        {hasDraft && (
                          <button
                            type="button"
                            onClick={() => onNavigate('/?preview=1')}
                            className="rounded-xl border border-[#51C4E5]/40 px-4 py-2 text-xs font-semibold text-[#51C4E5]"
                          >
                            Preview Draft
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. CONTENT & LAYOUT */}
              {tab === 'settings' && (
                <div className="space-y-6 max-w-4xl">
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#0C1B36] p-4">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveDraft}
                      className="rounded-xl border border-[#51C4E5]/50 px-4 py-2 text-xs font-semibold text-[#51C4E5] hover:bg-[#327DBB]/20 transition"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('/?preview=1')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#303030]/40 px-4 py-2 text-xs font-semibold text-white hover:border-[#51C4E5] transition"
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview Changes
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handlePublishLive}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-saath-gradient px-5 py-2 text-xs font-semibold text-white hover:opacity-90 transition"
                    >
                      <Save className="h-3.5 w-3.5" /> Publish Live
                    </button>
                  </div>

                  {/* Branding & Hero */}
                  <div className="glass-panel rounded-2xl p-6 space-y-4">
                    <h2 className="text-base font-bold text-[#51C4E5]">
                      Branding &amp; Hero Section
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs text-[#BDBDBD]">Union Heading</label>
                        <input
                          maxLength={100}
                          value={settings.unionName}
                          onChange={(e) => setSettings({ ...settings, unionName: e.target.value })}
                          className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#BDBDBD]">Tagline</label>
                        <input
                          maxLength={200}
                          value={settings.tagline}
                          onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                          className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#BDBDBD]">
                          Hero Right Highlight Title
                        </label>
                        <input
                          maxLength={80}
                          value={settings.heroBadgeTitle}
                          onChange={(e) =>
                            setSettings({ ...settings, heroBadgeTitle: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#BDBDBD]">
                          Hero Right Subtitle
                        </label>
                        <input
                          maxLength={120}
                          value={settings.heroBadgeSubtitle}
                          onChange={(e) =>
                            setSettings({ ...settings, heroBadgeSubtitle: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-[#BDBDBD]">Hero Description</label>
                      <textarea
                        rows={3}
                        maxLength={600}
                        value={settings.heroDescription}
                        onChange={(e) =>
                          setSettings({ ...settings, heroDescription: e.target.value })
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <MediaUploader
                        label="Website Logo"
                        folder="branding"
                        currentUrl={settings.logoUrl}
                        adminSessionToken={adminSessionToken}
                        onUploaded={(url) => setSettings({ ...settings, logoUrl: url })}
                      />
                      <MediaUploader
                        label="Hero Featured Image"
                        folder="hero"
                        currentUrl={settings.heroBgImage}
                        adminSessionToken={adminSessionToken}
                        onUploaded={(url) => setSettings({ ...settings, heroBgImage: url })}
                      />
                    </div>
                  </div>

                  {/* About Us */}
                  <div className="glass-panel rounded-2xl p-6 space-y-4">
                    <h2 className="text-base font-bold text-[#51C4E5]">About Our Union</h2>
                    <MediaUploader
                      label="About Section Image"
                      folder="about"
                      currentUrl={settings.aboutImage}
                      adminSessionToken={adminSessionToken}
                      onUploaded={(url) => setSettings({ ...settings, aboutImage: url })}
                    />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs text-[#BDBDBD]">Union History</label>
                        <textarea
                          rows={3}
                          maxLength={1500}
                          value={settings.aboutHistory}
                          onChange={(e) =>
                            setSettings({ ...settings, aboutHistory: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#BDBDBD]">Our Vision</label>
                        <textarea
                          rows={3}
                          maxLength={800}
                          value={settings.aboutVision}
                          onChange={(e) =>
                            setSettings({ ...settings, aboutVision: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#BDBDBD]">Our Mission</label>
                        <textarea
                          rows={3}
                          maxLength={800}
                          value={settings.aboutMission}
                          onChange={(e) =>
                            setSettings({ ...settings, aboutMission: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#BDBDBD]">Our Values</label>
                        <textarea
                          rows={3}
                          maxLength={800}
                          value={settings.aboutValues}
                          onChange={(e) =>
                            setSettings({ ...settings, aboutValues: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Contact & Social */}
                  <div className="glass-panel rounded-2xl p-6 space-y-4">
                    <h2 className="text-base font-bold text-[#51C4E5]">
                      Contact Details &amp; Social Media
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        placeholder="Contact Email"
                        maxLength={160}
                        value={settings.contactEmail}
                        onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                      <input
                        placeholder="Institution / Campus Location"
                        maxLength={300}
                        value={settings.institutionInfo}
                        onChange={(e) =>
                          setSettings({ ...settings, institutionInfo: e.target.value })
                        }
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {(['instagram', 'twitter', 'linkedin', 'youtube'] as const).map((net) => (
                        <input
                          key={net}
                          placeholder={`${net} URL (https://...)`}
                          maxLength={300}
                          value={settings.socialLinks?.[net] || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              socialLinks: { ...settings.socialLinks, [net]: e.target.value },
                            })
                          }
                          className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-xs"
                        />
                      ))}
                    </div>
                  </div>

                  {/* Section Order & Visibility */}
                  <div className="glass-panel rounded-2xl p-6 space-y-3">
                    <h2 className="text-base font-bold text-[#51C4E5]">
                      Section Order &amp; Visibility
                    </h2>
                    <p className="text-xs text-[#BDBDBD]">
                      Reorder homepage sections or toggle their public visibility, then click Publish Live.
                    </p>
                    <div className="space-y-2 pt-2">
                      {settings.sectionOrder.map((sec: SectionKey, idx: number) => (
                        <div
                          key={sec}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-[#071124] px-4 py-2.5"
                        >
                          <span className="text-sm font-semibold capitalize">
                            {sec === 'leaders' ? 'Marquee Ribbon' : sec}
                          </span>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-2 text-xs text-[#BDBDBD] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={settings.sectionVisibility[sec] !== false}
                                onChange={(e) =>
                                  setSettings({
                                    ...settings,
                                    sectionVisibility: {
                                      ...settings.sectionVisibility,
                                      [sec]: e.target.checked,
                                    },
                                  })
                                }
                                className="accent-[#51C4E5]"
                              />
                              Visible
                            </label>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, -1)}
                              aria-label={`Move ${sec} up`}
                              className="rounded-lg p-1 hover:bg-[#303030] hover:text-[#51C4E5]"
                            >
                              <ArrowUp className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, 1)}
                              aria-label={`Move ${sec} down`}
                              className="rounded-lg p-1 hover:bg-[#303030] hover:text-[#51C4E5]"
                            >
                              <ArrowDown className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. PRESIDENT & CORE COMMITTEE */}
              {tab === 'committee' && (
                <div className="space-y-6 max-w-4xl">
                  <form onSubmit={handleAddMember} className="glass-panel rounded-2xl p-6 space-y-4">
                    <h2 className="text-base font-bold text-[#51C4E5]">
                      Add President or Core Committee Member
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        required
                        maxLength={120}
                        placeholder="Full Name"
                        value={newMember.fullName}
                        onChange={(e) => setNewMember({ ...newMember, fullName: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                      <input
                        required
                        maxLength={100}
                        placeholder="Position / Designation"
                        value={newMember.position}
                        onChange={(e) => setNewMember({ ...newMember, position: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap gap-6 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMember.isPresident}
                          onChange={(e) =>
                            setNewMember({ ...newMember, isPresident: e.target.checked })
                          }
                          className="accent-[#51C4E5]"
                        />
                        Spotlight as Union President
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMember.isPublished}
                          onChange={(e) =>
                            setNewMember({ ...newMember, isPublished: e.target.checked })
                          }
                          className="accent-[#51C4E5]"
                        />
                        Published on site
                      </label>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={1500}
                      placeholder="Short Biography"
                      value={newMember.biography}
                      onChange={(e) => setNewMember({ ...newMember, biography: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                    />
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        placeholder="Instagram URL"
                        value={newMember.socialLinks.instagram}
                        onChange={(e) =>
                          setNewMember({
                            ...newMember,
                            socialLinks: { ...newMember.socialLinks, instagram: e.target.value },
                          })
                        }
                        className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-xs"
                      />
                      <input
                        placeholder="LinkedIn URL"
                        value={newMember.socialLinks.linkedin}
                        onChange={(e) =>
                          setNewMember({
                            ...newMember,
                            socialLinks: { ...newMember.socialLinks, linkedin: e.target.value },
                          })
                        }
                        className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-xs"
                      />
                      <input
                        placeholder="Twitter/X URL"
                        value={newMember.socialLinks.twitter}
                        onChange={(e) =>
                          setNewMember({
                            ...newMember,
                            socialLinks: { ...newMember.socialLinks, twitter: e.target.value },
                          })
                        }
                        className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-xs"
                      />
                    </div>
                    <MediaUploader
                      label="Member Photograph"
                      folder="committee"
                      currentUrl={newMember.photoUrl}
                      adminSessionToken={adminSessionToken}
                      onUploaded={(url) => setNewMember({ ...newMember, photoUrl: url })}
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-saath-gradient px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" /> Add Committee Member
                    </button>
                  </form>

                  <div className="space-y-4">
                    {committee
                      .filter(
                        (c) =>
                          c.fullName.toLowerCase().includes(qLower) ||
                          c.position.toLowerCase().includes(qLower)
                      )
                      .map((m) => (
                        <div key={m.id} className="glass-panel rounded-2xl p-5 space-y-4">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <input
                              value={m.fullName}
                              onChange={(e) =>
                                setCommittee(
                                  committee.map((x) =>
                                    x.id === m.id ? { ...x, fullName: e.target.value } : x
                                  )
                                )
                              }
                              className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm"
                            />
                            <input
                              value={m.position}
                              onChange={(e) =>
                                setCommittee(
                                  committee.map((x) =>
                                    x.id === m.id ? { ...x, position: e.target.value } : x
                                  )
                                )
                              }
                              className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm"
                            />
                            <input
                              type="number"
                              min={0}
                              value={m.displayOrder}
                              onChange={(e) =>
                                setCommittee(
                                  committee.map((x) =>
                                    x.id === m.id
                                      ? { ...x, displayOrder: Number(e.target.value) || 0 }
                                      : x
                                  )
                                )
                              }
                              className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm font-mono-tabular"
                              title="Display Order"
                            />
                          </div>

                          <div className="flex flex-wrap gap-5 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={m.isPresident}
                                onChange={(e) =>
                                  setCommittee(
                                    committee.map((x) =>
                                      x.id === m.id ? { ...x, isPresident: e.target.checked } : x
                                    )
                                  )
                                }
                                className="accent-[#51C4E5]"
                              />
                              President Spotlight
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={m.isPublished}
                                onChange={(e) =>
                                  setCommittee(
                                    committee.map((x) =>
                                      x.id === m.id ? { ...x, isPublished: e.target.checked } : x
                                    )
                                  )
                                }
                                className="accent-[#51C4E5]"
                              />
                              Published
                            </label>
                          </div>

                          <textarea
                            rows={2}
                            value={m.biography}
                            onChange={(e) =>
                              setCommittee(
                                committee.map((x) =>
                                  x.id === m.id ? { ...x, biography: e.target.value } : x
                                )
                              )
                            }
                            className="w-full rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm"
                          />

                          <MediaUploader
                            label="Profile Photo"
                            folder="committee"
                            currentUrl={m.photoUrl}
                            adminSessionToken={adminSessionToken}
                            onUploaded={(url) =>
                              setCommittee(
                                committee.map((x) => (x.id === m.id ? { ...x, photoUrl: url } : x))
                              )
                            }
                          />

                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={() => handleSaveMember(m)}
                              className="rounded-xl bg-[#327DBB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#51C4E5] transition"
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMember(m.id)}
                              className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="h-4 w-4" /> Delete
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* 4. MEDIA & GALLERY */}
              {tab === 'gallery' && (
                <div className="space-y-8 max-w-5xl">
                  {/* Multi-File Batch Upload */}
                  <div className="glass-panel rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-bold text-[#51C4E5]">
                          Batch Gallery Upload
                        </h2>
                        <p className="text-xs text-[#BDBDBD]">
                          Select multiple JPG, PNG, or WebP photos to publish together under one event category.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          placeholder="Category (e.g., Events)"
                          value={batchCategory}
                          onChange={(e) => setBatchCategory(e.target.value)}
                          className="rounded-xl border border-white/10 bg-[#071124] px-3 py-2 text-xs"
                        />
                        <input
                          ref={batchInputRef}
                          type="file"
                          multiple
                          accept=".jpg,.jpeg,.png,.webp"
                          onChange={handleBatchGalleryUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={batchUploading}
                          onClick={() => batchInputRef.current?.click()}
                          className="inline-flex items-center gap-2 rounded-xl bg-saath-gradient px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                        >
                          {batchUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UploadCloud className="h-4 w-4" />
                          )}
                          Upload Multiple Photos
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Single Photo Add with Caption */}
                  <form onSubmit={handleAddPhoto} className="glass-panel rounded-2xl p-6 space-y-4">
                    <h2 className="text-base font-bold text-[#51C4E5]">
                      Add Single Gallery Entry
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        required
                        maxLength={140}
                        placeholder="Photo Title"
                        value={newPhoto.title}
                        onChange={(e) => setNewPhoto({ ...newPhoto, title: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                      <input
                        required
                        maxLength={80}
                        placeholder="Category (e.g., Campus, Events)"
                        value={newPhoto.category}
                        onChange={(e) => setNewPhoto({ ...newPhoto, category: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                    </div>
                    <input
                      maxLength={400}
                      placeholder="Caption (optional)"
                      value={newPhoto.caption}
                      onChange={(e) => setNewPhoto({ ...newPhoto, caption: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                    />
                    <MediaUploader
                      label="Gallery Photograph"
                      folder="gallery"
                      currentUrl={newPhoto.imageUrl}
                      adminSessionToken={adminSessionToken}
                      onUploaded={(url) => setNewPhoto({ ...newPhoto, imageUrl: url })}
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-saath-gradient px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" /> Publish Photo
                    </button>
                  </form>

                  {/* Published Gallery Grid */}
                  <div>
                    <h3 className="mb-3 text-sm font-bold text-white">
                      Gallery Items ({gallery.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {gallery
                        .filter(
                          (g) =>
                            g.title.toLowerCase().includes(qLower) ||
                            g.category.toLowerCase().includes(qLower)
                        )
                        .map((img) => (
                          <div key={img.id} className="glass-panel overflow-hidden rounded-2xl">
                            <img
                              src={sanitizeUrl(img.imageUrl)}
                              alt={img.title}
                              referrerPolicy="no-referrer"
                              className="h-40 w-full object-cover"
                            />
                            <div className="flex items-center justify-between gap-3 p-4 text-xs">
                              <div className="min-w-0">
                                <p className="font-bold text-white truncate">{img.title}</p>
                                <p className="text-[#51C4E5]">{img.category}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteGallery(img.id)}
                                className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10 shrink-0"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Dedicated Uploaded Media File Manager */}
                  <div className="glass-panel rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-base font-bold text-[#51C4E5]">
                        Cloudinary Media Storage ({mediaAssets.length})
                      </h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`mr-2 text-xs font-medium ${
                            cloudinaryConfigured ? 'text-[#51C4E5]' : 'text-amber-300'
                          }`}
                        >
                          {cloudinaryConfigured
                            ? 'Connected to Cloudinary'
                            : cloudinaryError
                            ? 'Credentials Mismatch'
                            : 'Credentials Missing'}
                        </span>
                        <button
                          type="button"
                          onClick={handleExportBackup}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/90 hover:border-[#51C4E5]"
                        >
                          <Download className="h-3.5 w-3.5" /> Export JSON
                        </button>
                        <button
                          type="button"
                          disabled={syncingBackup || cloudinaryConfigured === false}
                          onClick={() => backupInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/90 hover:border-[#51C4E5] disabled:opacity-50"
                        >
                          <UploadCloud className="h-3.5 w-3.5" /> Import JSON
                        </button>
                        <button
                          type="button"
                          disabled={syncingBackup || cloudinaryConfigured === false}
                          onClick={handleMigrateCurrentStore}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#327DBB]/25 border border-[#51C4E5]/30 px-3 py-1.5 text-xs font-semibold text-[#51C4E5] hover:bg-[#327DBB]/40 disabled:opacity-50"
                        >
                          {syncingBackup ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          Sync &amp; Migrate
                        </button>
                        <input
                          ref={backupInputRef}
                          type="file"
                          accept="application/json,.json"
                          className="hidden"
                          onChange={handleImportBackupFile}
                        />
                      </div>
                    </div>

                    {cloudinaryConfigured === false ? (
                      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200 leading-relaxed">
                        {cloudinaryError || (
                          <>
                            Add <code className="text-white">CLOUDINARY_CLOUD_NAME</code>,{' '}
                            <code className="text-white">CLOUDINARY_API_KEY</code>, and{' '}
                            <code className="text-white">CLOUDINARY_API_SECRET</code> in{' '}
                            <strong>Settings → Secrets</strong> so all uploaded photos and CMS
                            records persist permanently in Cloudinary.
                          </>
                        )}
                      </div>
                    ) : mediaAssets.length === 0 ? (
                      <p className="text-xs text-[#BDBDBD]">
                        No custom files uploaded to Cloudinary yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                        {mediaAssets.map((asset) => (
                          <div
                            key={asset.publicId || asset.url}
                            className="overflow-hidden rounded-xl border border-white/10 bg-[#071124]"
                          >
                            <img
                              src={sanitizeUrl(asset.url)}
                              alt={asset.filename}
                              referrerPolicy="no-referrer"
                              className="h-28 w-full object-cover"
                            />
                            <div className="p-2.5 text-[11px] space-y-1.5">
                              <p className="truncate font-semibold text-white">{asset.filename}</p>
                              <p className="text-[#BDBDBD] font-mono-tabular">
                                {asset.folder} · {Math.round(asset.size / 1024)} KB
                              </p>
                              <div className="flex items-center justify-between pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard?.writeText(asset.url);
                                    notify('Cloudinary image URL copied.');
                                  }}
                                  className="inline-flex items-center gap-1 text-[#51C4E5] hover:underline"
                                >
                                  <Copy className="h-3 w-3" /> Copy
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMediaFile(asset)}
                                  className="text-red-400 hover:text-red-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 6. EVENTS */}
              {tab === 'events' && (
                <div className="space-y-6 max-w-4xl">
                  <form onSubmit={handleAddEvent} className="glass-panel rounded-2xl p-6 space-y-4">
                    <h2 className="text-base font-bold text-[#51C4E5]">Create New Event</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <input
                        required
                        maxLength={160}
                        placeholder="Event Title"
                        value={newEvent.title}
                        onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                      <input
                        required
                        type="date"
                        value={newEvent.eventDate}
                        onChange={(e) => setNewEvent({ ...newEvent, eventDate: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm font-mono-tabular"
                      />
                      <select
                        value={newEvent.status}
                        onChange={(e) =>
                          setNewEvent({
                            ...newEvent,
                            status: e.target.value as 'upcoming' | 'completed',
                          })
                        }
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                    <input
                      maxLength={180}
                      placeholder="Location / Venue"
                      value={newEvent.location}
                      onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                    />
                    <textarea
                      rows={3}
                      maxLength={1500}
                      placeholder="Event Description"
                      value={newEvent.description}
                      onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                    />
                    <MediaUploader
                      label="Event Poster"
                      folder="events"
                      currentUrl={newEvent.posterUrl}
                      adminSessionToken={adminSessionToken}
                      onUploaded={(url) => setNewEvent({ ...newEvent, posterUrl: url })}
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-saath-gradient px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" /> Publish Event
                    </button>
                  </form>

                  <div className="space-y-4">
                    {events
                      .filter((ev) => ev.title.toLowerCase().includes(qLower))
                      .map((ev) => (
                        <div key={ev.id} className="glass-panel rounded-2xl p-5 space-y-3">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <input
                              value={ev.title}
                              onChange={(e) =>
                                setEvents(
                                  events.map((x) =>
                                    x.id === ev.id ? { ...x, title: e.target.value } : x
                                  )
                                )
                              }
                              className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm"
                            />
                            <input
                              type="date"
                              value={ev.eventDate}
                              onChange={(e) =>
                                setEvents(
                                  events.map((x) =>
                                    x.id === ev.id ? { ...x, eventDate: e.target.value } : x
                                  )
                                )
                              }
                              className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm font-mono-tabular"
                            />
                            <select
                              value={ev.status}
                              onChange={(e) =>
                                setEvents(
                                  events.map((x) =>
                                    x.id === ev.id
                                      ? { ...x, status: e.target.value as 'upcoming' | 'completed' }
                                      : x
                                  )
                                )
                              }
                              className="rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm"
                            >
                              <option value="upcoming">Upcoming</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                          <input
                            value={ev.location}
                            onChange={(e) =>
                              setEvents(
                                events.map((x) =>
                                  x.id === ev.id ? { ...x, location: e.target.value } : x
                                )
                              )
                            }
                            className="w-full rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm"
                          />
                          <textarea
                            rows={2}
                            value={ev.description}
                            onChange={(e) =>
                              setEvents(
                                events.map((x) =>
                                  x.id === ev.id ? { ...x, description: e.target.value } : x
                                )
                              )
                            }
                            className="w-full rounded-xl border border-white/10 bg-[#071124] p-2.5 text-sm"
                          />
                          <MediaUploader
                            label="Event Poster"
                            folder="events"
                            currentUrl={ev.posterUrl}
                            adminSessionToken={adminSessionToken}
                            onUploaded={(url) =>
                              setEvents(
                                events.map((x) =>
                                  x.id === ev.id ? { ...x, posterUrl: url } : x
                                )
                              )
                            }
                          />
                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={() => handleSaveEvent(ev)}
                              className="rounded-xl bg-[#327DBB] px-4 py-2 text-xs font-semibold text-white"
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev.id)}
                              className="inline-flex items-center gap-1 text-xs text-red-400"
                            >
                              <Trash2 className="h-4 w-4" /> Delete
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* 7. ACHIEVEMENTS */}
              {tab === 'achievements' && (
                <div className="space-y-6 max-w-4xl">
                  <form
                    onSubmit={handleAddAchievement}
                    className="glass-panel rounded-2xl p-6 space-y-4"
                  >
                    <h2 className="text-base font-bold text-[#51C4E5]">
                      Add Achievement / Metric Card
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        required
                        maxLength={24}
                        placeholder="Metric Value (e.g., 100%, 15+)"
                        value={newAch.metricValue}
                        onChange={(e) => setNewAch({ ...newAch, metricValue: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm font-mono-tabular"
                      />
                      <input
                        required
                        maxLength={120}
                        placeholder="Title"
                        value={newAch.title}
                        onChange={(e) => setNewAch({ ...newAch, title: e.target.value })}
                        className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                      />
                    </div>
                    <input
                      maxLength={400}
                      placeholder="Short Description"
                      value={newAch.description}
                      onChange={(e) => setNewAch({ ...newAch, description: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-saath-gradient px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" /> Add Achievement
                    </button>
                  </form>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {achievements.map((a) => (
                      <div
                        key={a.id}
                        className="glass-panel flex items-start justify-between gap-4 rounded-2xl p-5"
                      >
                        <div>
                          <p className="font-mono-tabular text-2xl font-bold text-[#51C4E5]">
                            {a.metricValue}
                          </p>
                          <p className="mt-1 text-sm font-bold text-white">{a.title}</p>
                          <p className="mt-1 text-xs text-[#BDBDBD]">{a.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAchievement(a.id)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. MESSAGES */}
              {tab === 'messages' && (
                <div className="space-y-4 max-w-4xl">
                  {messages.length === 0 ? (
                    <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#BDBDBD]">
                      No messages received yet.
                    </div>
                  ) : (
                    messages
                      .filter(
                        (m) =>
                          m.subject.toLowerCase().includes(qLower) ||
                          m.senderName.toLowerCase().includes(qLower) ||
                          m.senderEmail.toLowerCase().includes(qLower)
                      )
                      .map((m) => (
                        <div key={m.id} className="glass-panel rounded-2xl p-5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-bold text-white">
                              <span>{m.subject}</span>
                              {!m.isRead && (
                                <span className="text-xs font-semibold text-[#51C4E5]">· Unread</span>
                              )}
                            </div>
                            <span className="font-mono-tabular text-xs text-[#BDBDBD]">
                              {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
                            </span>
                          </div>
                          <p className="text-xs text-[#BDBDBD]">
                            From: <strong className="text-white">{m.senderName}</strong> ·{' '}
                            {m.senderEmail}
                          </p>
                          <p className="text-sm leading-relaxed text-white/90 pt-1">{m.message}</p>
                          <div className="flex items-center gap-4 pt-2 text-xs">
                            <button
                              type="button"
                              onClick={async () => {
                                await markMessageRead(m.id, !m.isRead, adminSessionToken);
                                setMessages(
                                  messages.map((x) =>
                                    x.id === m.id ? { ...x, isRead: !m.isRead } : x
                                  )
                                );
                              }}
                              className="inline-flex items-center gap-1 text-[#51C4E5] hover:underline"
                            >
                              <MailOpen className="h-3.5 w-3.5" />
                              {m.isRead ? 'Mark Unread' : 'Mark Read'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await removeDocument('contact_messages', m.id, adminSessionToken);
                                setMessages(messages.filter((x) => x.id !== m.id));
                                notify('Message deleted.');
                              }}
                              className="inline-flex items-center gap-1 text-red-400 hover:underline"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              )}

              {/* 9. ADMIN PASSWORD */}
              {tab === 'admins' && (
                <div className="space-y-6 max-w-4xl">
                  <div className="glass-panel rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-[#51C4E5] flex items-center gap-2">
                        <Lock className="h-4 w-4" />
                        Admin Password
                      </h2>
                      <span className="text-[11px] font-medium text-[#BDBDBD]">
                        {passcodeSource === 'env'
                          ? 'Managed via Secrets'
                          : passcodeSource === 'claimed'
                          ? 'Password Active'
                          : 'Not Set'}
                      </span>
                    </div>

                    {passcodeSource === 'env' ? (
                      <p className="text-xs text-[#BDBDBD] leading-relaxed">
                        The Admin Password is currently configured via the{' '}
                        <code className="text-white">ADMIN_PANEL_PASSWORD</code> environment secret.
                        Update or remove that secret in Settings → Secrets to manage the password
                        from this dashboard.
                      </p>
                    ) : (
                      <form onSubmit={handleChangePasscode} className="space-y-4">
                        <p className="text-xs text-[#BDBDBD] leading-relaxed">
                          {passcodeSource === 'claimed'
                            ? 'Update the master password required to unlock the ZAAD Admin Portal.'
                            : 'Create a master Admin Password (minimum 8 characters) to lock and unlock the ZAAD Admin Portal.'}
                        </p>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          {passcodeSource === 'claimed' && (
                            <input
                              type="password"
                              required
                              maxLength={128}
                              placeholder="Current Admin Password"
                              value={currentPassInput}
                              onChange={(e) => setCurrentPassInput(e.target.value)}
                              className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                            />
                          )}
                          <input
                            type="password"
                            required
                            minLength={8}
                            maxLength={128}
                            placeholder="New Password (min 8 chars)"
                            value={newPassInput}
                            onChange={(e) => setNewPassInput(e.target.value)}
                            className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                          />
                          <input
                            type="password"
                            required
                            minLength={8}
                            maxLength={128}
                            placeholder="Confirm New Password"
                            value={confirmPassInput}
                            onChange={(e) => setConfirmPassInput(e.target.value)}
                            className="rounded-xl border border-white/10 bg-[#071124] p-3 text-sm"
                          />
                        </div>

                        {passcodeError && (
                          <p className="text-xs text-red-400">{passcodeError}</p>
                        )}

                        <button
                          type="submit"
                          disabled={updatingPasscode}
                          className="inline-flex items-center gap-2 rounded-xl bg-saath-gradient px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition"
                        >
                          {updatingPasscode ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Lock className="h-4 w-4" />
                          )}
                          {passcodeSource === 'claimed'
                            ? 'Update Admin Password'
                            : 'Create Admin Password'}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
