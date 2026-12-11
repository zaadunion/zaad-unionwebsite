import {
  SiteSettings,
  CommitteeMember,
  GalleryImage,
  UnionEvent,
  ContactMessage,
} from '@/src/types/union';
import { clampText, sanitizeSocialLinks, sanitizeUrl } from '@/src/lib/validation';

export interface PublicUnionData {
  settings: SiteSettings;
  committee: CommitteeMember[];
  gallery: GalleryImage[];
  events: UnionEvent[];
  isPreviewMode: boolean;
}

export interface SupabaseStatusInfo {
  configured: boolean;
  projectUrl: string;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
  tablesReady: boolean;
  rowCounts: {
    siteSettings: number;
    committee: number;
    gallery: number;
    events: number;
    messages: number | null;
  };
  error?: string;
}

export interface AdminUnionData {
  settings: SiteSettings;
  hasDraft: boolean;
  cloudinaryConfigured?: boolean;
  supabaseStatus?: SupabaseStatusInfo;
  committee: CommitteeMember[];
  gallery: GalleryImage[];
  events: UnionEvent[];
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

export type UploadFolder =
  | 'branding'
  | 'hero'
  | 'about'
  | 'committee'
  | 'gallery'
  | 'events';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function optimizeImageForWeb(file: File): Promise<File> {
  if (file.size <= 350 * 1024) return file;

  return new Promise((resolve) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        0.86
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export function validateImageFile(file: File): string | null {
  const hasValidType = ALLOWED_IMAGE_TYPES.includes(file.type);
  const hasValidExt = /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!hasValidType && !(file.type === '' && hasValidExt)) {
    return 'Invalid format. Only JPG, PNG, and WebP images are supported.';
  }
  if (file.size === 0) {
    return 'Selected image file is empty (0 bytes).';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'File size exceeds the 5 MB limit.';
  }
  return null;
}

export async function uploadUnionImage(
  file: File,
  folder: UploadFolder,
  token: string,
  optimizeWebp = true
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }
  if (!token) {
    throw new Error('You must unlock the Admin Portal to upload images.');
  }

  const fileToSend = optimizeWebp ? await optimizeImageForWeb(file) : file;
  const formData = new FormData();
  formData.append('folder', folder);
  formData.append('file', fileToSend);

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !body.url) {
    throw new Error(body.error || `Image upload failed (HTTP ${res.status}).`);
  }
  return body.url;
}

const COLLECTION_ENDPOINTS: Record<string, string> = {
  committee_members: '/api/admin/committee',
  gallery_images: '/api/admin/gallery',
  events: '/api/admin/events',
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

export async function restoreStoreFromCloudinary(
  token: string
): Promise<{ ok: boolean; restored: boolean; message: string }> {
  const res = await fetch('/api/admin/store/restore-from-cloud', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<{ ok: boolean; restored: boolean; message: string }>(
    res,
    'Failed to restore data from Cloudinary.'
  );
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

export async function fetchSupabaseInfo(
  token: string
): Promise<{ status: SupabaseStatusInfo; schemaSql: string }> {
  const res = await fetch('/api/admin/supabase/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<{ status: SupabaseStatusInfo; schemaSql: string }>(
    res,
    'Failed to load Supabase status.'
  );
}

export async function pushDataToSupabase(
  token: string
): Promise<{ ok: boolean; message: string; status: SupabaseStatusInfo }> {
  const res = await fetch('/api/admin/supabase/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<{ ok: boolean; message: string; status: SupabaseStatusInfo }>(
    res,
    'Failed to sync data to Supabase.'
  );
}

export async function pullDataFromSupabase(
  token: string
): Promise<{ ok: boolean; restored: boolean; message: string; status?: SupabaseStatusInfo }> {
  const res = await fetch('/api/admin/supabase/pull', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<{
    ok: boolean;
    restored: boolean;
    message: string;
    status?: SupabaseStatusInfo;
  }>(res, 'Failed to pull data from Supabase.');
}
