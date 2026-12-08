import {
  SiteSettings,
  CommitteeMember,
  Leader,
  GalleryImage,
  UnionEvent,
  Achievement,
  ContactMessage,
} from '@/src/types/union';
import { clampText, sanitizeSocialLinks, sanitizeUrl } from '@/src/lib/validation';

export interface PublicUnionData {
  settings: SiteSettings;
  committee: CommitteeMember[];
  leaders: Leader[];
  gallery: GalleryImage[];
  events: UnionEvent[];
  achievements: Achievement[];
  isPreviewMode: boolean;
}

export interface AdminUnionData {
  settings: SiteSettings;
  hasDraft: boolean;
  cloudinaryConfigured?: boolean;
  committee: CommitteeMember[];
  leaders: Leader[];
  gallery: GalleryImage[];
  events: UnionEvent[];
  achievements: Achievement[];
  messages: ContactMessage[];
}

async function parseJsonOrThrow<T>(res: Response, fallbackMsg: string): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || fallbackMsg);
  }
  return data;
}

export async function fetchPublicUnionData(
  previewMode = false,
  adminSessionToken?: string | null
): Promise<PublicUnionData> {
  if (previewMode && adminSessionToken) {
    const previewRes = await fetch('/api/admin/preview', {
      headers: { Authorization: `Bearer ${adminSessionToken}` },
    });
    if (previewRes.ok) {
      return (await previewRes.json()) as PublicUnionData;
    }
  }

  const res = await fetch('/api/union/public');
  return parseJsonOrThrow<PublicUnionData>(res, 'Unable to load union data.');
}

export async function submitContactMessage(payload: {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}): Promise<void> {
  const res = await fetch('/api/union/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      senderName: clampText(payload.senderName, 120),
      senderEmail: clampText(payload.senderEmail, 160),
      subject: clampText(payload.subject, 180),
      message: clampText(payload.message, 2500),
    }),
  });
  await parseJsonOrThrow(res, 'Unable to send message.');
}

export async function fetchAllAdminData(token: string): Promise<AdminUnionData> {
  const res = await fetch('/api/admin/union', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<AdminUnionData>(res, 'Unable to load admin workspace.');
}

export async function saveSettingsDoc(
  target: 'main' | 'draft',
  settings: SiteSettings,
  token: string
): Promise<SiteSettings> {
  const res = await fetch(`/api/admin/settings/${target}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...settings,
      unionName: clampText(settings.unionName, 100) || 'ZAAD Students Union',
      tagline: clampText(settings.tagline, 200) || "Zeal for Academic Advancement of Da'wa",
      heroDescription: clampText(settings.heroDescription, 600),
      heroBadgeTitle: clampText(settings.heroBadgeTitle, 80),
      heroBadgeSubtitle: clampText(settings.heroBadgeSubtitle, 120),
      heroBgImage: sanitizeUrl(settings.heroBgImage),
      logoUrl: sanitizeUrl(settings.logoUrl),
      aboutHistory: clampText(settings.aboutHistory, 1500),
      aboutVision: clampText(settings.aboutVision, 800),
      aboutMission: clampText(settings.aboutMission, 800),
      aboutValues: clampText(settings.aboutValues, 800),
      aboutImage: sanitizeUrl(settings.aboutImage),
      contactEmail: clampText(settings.contactEmail, 160),
      institutionInfo: clampText(settings.institutionInfo, 300),
      socialLinks: sanitizeSocialLinks(settings.socialLinks),
    }),
  });
  return parseJsonOrThrow<SiteSettings>(res, 'Failed to save settings.');
}

export async function upsertCommitteeMember(
  id: string | null,
  data: Omit<CommitteeMember, 'id' | 'createdAt' | 'updatedAt'>,
  token: string
): Promise<string> {
  const url = id ? `/api/admin/committee/${id}` : '/api/admin/committee';
  const res = await fetch(url, {
    method: id ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...data,
      fullName: clampText(data.fullName, 120),
      position: clampText(data.position, 100),
      biography: clampText(data.biography, 1500),
      photoUrl: sanitizeUrl(data.photoUrl),
      socialLinks: sanitizeSocialLinks(data.socialLinks),
    }),
  });
  const saved = await parseJsonOrThrow<CommitteeMember>(res, 'Failed to save committee member.');
  return saved.id;
}

export async function upsertLeader(
  id: string | null,
  data: Omit<Leader, 'id' | 'createdAt' | 'updatedAt'>,
  token: string
): Promise<string> {
  const url = id ? `/api/admin/leaders/${id}` : '/api/admin/leaders';
  const res = await fetch(url, {
    method: id ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...data,
      fullName: clampText(data.fullName, 120),
      position: clampText(data.position, 100),
      departmentClass: clampText(data.departmentClass, 120),
      description: clampText(data.description, 800),
      photoUrl: sanitizeUrl(data.photoUrl),
      socialLinks: sanitizeSocialLinks(data.socialLinks),
    }),
  });
  const saved = await parseJsonOrThrow<Leader>(res, 'Failed to save leader.');
  return saved.id;
}

export async function upsertGalleryImage(
  id: string | null,
  data: Omit<GalleryImage, 'id' | 'createdAt'>,
  token: string
): Promise<string> {
  const url = id ? `/api/admin/gallery/${id}` : '/api/admin/gallery';
  const res = await fetch(url, {
    method: id ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...data,
      title: clampText(data.title, 140),
      category: clampText(data.category, 80) || 'General',
      imageUrl: sanitizeUrl(data.imageUrl),
      caption: clampText(data.caption, 400),
    }),
  });
  const saved = await parseJsonOrThrow<GalleryImage>(res, 'Failed to save gallery image.');
  return saved.id;
}

export async function upsertEvent(
  id: string | null,
  data: Omit<UnionEvent, 'id' | 'createdAt' | 'updatedAt'>,
  token: string
): Promise<string> {
  const url = id ? `/api/admin/events/${id}` : '/api/admin/events';
  const res = await fetch(url, {
    method: id ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...data,
      title: clampText(data.title, 160),
      eventDate: clampText(data.eventDate, 10),
      location: clampText(data.location, 180),
      description: clampText(data.description, 1500),
      posterUrl: sanitizeUrl(data.posterUrl),
    }),
  });
  const saved = await parseJsonOrThrow<UnionEvent>(res, 'Failed to save event.');
  return saved.id;
}

export async function upsertAchievement(
  id: string | null,
  data: Omit<Achievement, 'id' | 'createdAt'>,
  token: string
): Promise<string> {
  const url = id ? `/api/admin/achievements/${id}` : '/api/admin/achievements';
  const res = await fetch(url, {
    method: id ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...data,
      metricValue: clampText(data.metricValue, 24),
      title: clampText(data.title, 120),
      description: clampText(data.description, 400),
      category: clampText(data.category, 60) || 'Milestone',
    }),
  });
  const saved = await parseJsonOrThrow<Achievement>(res, 'Failed to save achievement.');
  return saved.id;
}

const COLLECTION_ENDPOINTS: Record<string, string> = {
  committee_members: '/api/admin/committee',
  leaders: '/api/admin/leaders',
  gallery_images: '/api/admin/gallery',
  events: '/api/admin/events',
  achievements: '/api/admin/achievements',
  contact_messages: '/api/admin/messages',
};

export async function removeDocument(
  colName: string,
  id: string,
  token: string
): Promise<void> {
  const endpoint = COLLECTION_ENDPOINTS[colName];
  if (!endpoint) throw new Error(`Unsupported collection: ${colName}`);
  const res = await fetch(`${endpoint}/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonOrThrow(res, 'Failed to delete item.');
}

export async function markMessageRead(
  id: string,
  isRead: boolean,
  token: string
): Promise<void> {
  const res = await fetch(`/api/admin/messages/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ isRead }),
  });
  await parseJsonOrThrow(res, 'Failed to update message status.');
}

export async function importOrMigrateUnionStore(
  payload: { store?: unknown; migrateCurrentOnly?: boolean },
  token: string
): Promise<{ ok: boolean; migratedCount: number; failedCount: number }> {
  const res = await fetch('/api/admin/store/import', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{ ok: boolean; migratedCount: number; failedCount: number }>(
    res,
    'Failed to sync backup to Cloudinary.'
  );
}

export async function exportUnionBackup(token: string): Promise<Blob> {
  const res = await fetch('/api/admin/store/export', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Failed to export backup.');
  }
  return res.blob();
}
