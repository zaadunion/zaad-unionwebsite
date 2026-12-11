import fs from 'fs';
import path from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  SiteSettings,
  CommitteeMember,
  GalleryImage,
  UnionEvent,
  ContactMessage,
  SectionKey,
  SocialLinks,
} from '../types/union';
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SECTION_ORDER,
} from './defaults';
import { clampText, sanitizeSocialLinks, sanitizeUrl, isValidDateYMD } from './validation';

export interface SupabaseUnionStoreShape {
  settings: SiteSettings;
  draftSettings: SiteSettings | null;
  committee: CommitteeMember[];
  gallery: GalleryImage[];
  events: UnionEvent[];
  messages: ContactMessage[];
}

export interface SupabaseConnectionStatus {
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

interface RawSupabaseConfigFile {
  url?: string;
  publishableKey?: string;
}

const VALID_SECTIONS = new Set<SectionKey>(DEFAULT_SECTION_ORDER);

function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  let val = raw.trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function isValidSupabaseHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254'
    ) {
      return false;
    }
    return host.endsWith('.supabase.co') || host.endsWith('.supabase.in');
  } catch {
    return false;
  }
}

function readSupabaseConfigFile(): RawSupabaseConfigFile {
  try {
    const filePath = path.resolve(process.cwd(), 'supabase-config.json');
    if (!fs.existsSync(filePath)) return {};
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as RawSupabaseConfigFile;
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function getSupabaseConfig(): {
  url: string;
  publishableKey: string;
  secretKey: string;
} {
  const fileCfg = readSupabaseConfigFile();
  const rawUrl =
    cleanEnvValue(process.env.SUPABASE_URL) ||
    cleanEnvValue(process.env.VITE_SUPABASE_URL) ||
    cleanEnvValue(fileCfg.url);
  const url = isValidSupabaseHttpsUrl(rawUrl) ? rawUrl.replace(/\/+$/, '') : '';

  const publishableKey =
    cleanEnvValue(process.env.SUPABASE_PUBLISHABLE_KEY) ||
    cleanEnvValue(process.env.SUPABASE_ANON_KEY) ||
    cleanEnvValue(process.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
    cleanEnvValue(fileCfg.publishableKey);

  const secretKey =
    cleanEnvValue(process.env.SUPABASE_SECRET_KEY) ||
    cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);

  return { url, publishableKey, secretKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, publishableKey, secretKey } = getSupabaseConfig();
  return Boolean(url && (secretKey || publishableKey));
}

function buildClient(key: string): SupabaseClient | null {
  const { url } = getSupabaseConfig();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function getSupabaseReadClient(preferSecret = false): SupabaseClient | null {
  const { publishableKey, secretKey } = getSupabaseConfig();
  if (preferSecret && secretKey) return buildClient(secretKey);
  if (publishableKey) return buildClient(publishableKey);
  if (secretKey) return buildClient(secretKey);
  return null;
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const { secretKey } = getSupabaseConfig();
  if (!secretKey) return null;
  return buildClient(secretKey);
}

export function getSupabaseSchemaSql(): string {
  try {
    const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      return fs.readFileSync(schemaPath, 'utf-8');
    }
  } catch {
    // Fallback below
  }
  return '';
}

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === 'PGRST205' || err.code === '42P01') return true;
  return typeof err.message === 'string' && err.message.includes('schema cache');
}

function mapSettingsRowToSiteSettings(row: Record<string, unknown>): SiteSettings {
  const orderInput = Array.isArray(row.section_order)
    ? (row.section_order as SectionKey[])
    : DEFAULT_SECTION_ORDER;
  const cleanOrder = orderInput.filter((k): k is SectionKey => VALID_SECTIONS.has(k)).slice(0, 8);
  for (const key of DEFAULT_SECTION_ORDER) {
    if (!cleanOrder.includes(key)) cleanOrder.push(key);
  }

  const visRaw =
    row.section_visibility && typeof row.section_visibility === 'object'
      ? (row.section_visibility as Record<string, boolean>)
      : {};

  return {
    unionName: clampText(String(row.union_name || ''), 100) || DEFAULT_SITE_SETTINGS.unionName,
    tagline: clampText(String(row.tagline || ''), 200) || DEFAULT_SITE_SETTINGS.tagline,
    heroDescription: clampText(String(row.hero_description || ''), 600),
    heroBadgeTitle: clampText(String(row.hero_badge_title || ''), 80),
    heroBadgeSubtitle: clampText(String(row.hero_badge_subtitle || ''), 120),
    heroBgImage: sanitizeUrl(String(row.hero_bg_image || '')),
    logoUrl: sanitizeUrl(String(row.logo_url || '')),
    aboutHistory: clampText(String(row.about_history || ''), 1500),
    aboutVision: clampText(String(row.about_vision || ''), 800),
    aboutMission: clampText(String(row.about_mission || ''), 800),
    aboutValues: clampText(String(row.about_values || ''), 800),
    aboutImage: sanitizeUrl(String(row.about_image || '')),
    contactEmail: clampText(String(row.contact_email || ''), 160),
    institutionInfo: clampText(String(row.institution_info || ''), 300),
    socialLinks: sanitizeSocialLinks((row.social_links || {}) as SocialLinks),
    sectionOrder: cleanOrder,
    sectionVisibility: {
      hero: visRaw.hero !== false,
      about: visRaw.about !== false,
      committee: visRaw.committee !== false,
      leaders: visRaw.leaders !== false,
      events: visRaw.events !== false,
      gallery: visRaw.gallery !== false,
      contact: visRaw.contact !== false,
    },
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
  };
}

function mapSiteSettingsToRow(id: 'main' | 'draft', s: SiteSettings): Record<string, unknown> {
  return {
    id,
    union_name: s.unionName,
    tagline: s.tagline,
    hero_description: s.heroDescription,
    hero_badge_title: s.heroBadgeTitle,
    hero_badge_subtitle: s.heroBadgeSubtitle,
    hero_bg_image: s.heroBgImage,
    logo_url: s.logoUrl,
    about_history: s.aboutHistory,
    about_vision: s.aboutVision,
    about_mission: s.aboutMission,
    about_values: s.aboutValues,
    about_image: s.aboutImage,
    contact_email: s.contactEmail,
    institution_info: s.institutionInfo,
    social_links: s.socialLinks || {},
    section_order: s.sectionOrder,
    section_visibility: s.sectionVisibility,
    updated_at: s.updatedAt || new Date().toISOString(),
  };
}

export async function checkSupabaseStatus(): Promise<SupabaseConnectionStatus> {
  const { url, publishableKey, secretKey } = getSupabaseConfig();
  const base: SupabaseConnectionStatus = {
    configured: Boolean(url && (publishableKey || secretKey)),
    projectUrl: url,
    hasPublishableKey: Boolean(publishableKey),
    hasSecretKey: Boolean(secretKey),
    tablesReady: false,
    rowCounts: {
      siteSettings: 0,
      committee: 0,
      gallery: 0,
      events: 0,
      messages: null,
    },
  };

  if (!base.configured) {
    return base;
  }

  const client = getSupabaseReadClient(Boolean(secretKey));
  if (!client) return base;

  try {
    const [settingsRes, committeeRes, galleryRes, eventsRes] = await Promise.all([
      client.from('site_settings').select('id', { count: 'exact' }).limit(1),
      client.from('committee_members').select('id', { count: 'exact' }).limit(1),
      client.from('gallery_images').select('id', { count: 'exact' }).limit(1),
      client.from('events').select('id', { count: 'exact' }).limit(1),
    ]);

    const firstErr =
      settingsRes.error ||
      committeeRes.error ||
      galleryRes.error ||
      eventsRes.error;

    if (firstErr) {
      if (isMissingTableError(firstErr)) {
        return {
          ...base,
          tablesReady: false,
          error: 'Database tables have not been created in Supabase yet. Run the SQL schema in Supabase SQL Editor.',
        };
      }
      if (firstErr.code === '42501') {
        return {
          ...base,
          tablesReady: false,
          error:
            'Tables exist, but PostgreSQL SELECT grants are missing for the anon role. Re-run the updated SQL schema (which includes the GRANT statements) in Supabase SQL Editor.',
        };
      }
      return {
        ...base,
        tablesReady: false,
        error: firstErr.message || firstErr.hint || 'Unable to query Supabase tables.',
      };
    }

    let messagesCount: number | null = null;
    if (secretKey) {
      const msgRes = await client
        .from('contact_messages')
        .select('id', { count: 'exact' })
        .limit(1);
      if (!msgRes.error) {
        messagesCount = msgRes.count ?? 0;
      }
    }

    return {
      ...base,
      tablesReady: true,
      rowCounts: {
        siteSettings: settingsRes.count ?? 0,
        committee: committeeRes.count ?? 0,
        gallery: galleryRes.count ?? 0,
        events: eventsRes.count ?? 0,
        messages: messagesCount,
      },
    };
  } catch (err) {
    return {
      ...base,
      tablesReady: false,
      error: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}

export async function readUnionStoreFromSupabase(options: {
  includePrivate: boolean;
}): Promise<{ store: SupabaseUnionStoreShape | null; tablesReady: boolean; hasMainRow: boolean }> {
  const { secretKey } = getSupabaseConfig();
  const useSecret = options.includePrivate && Boolean(secretKey);
  const client = getSupabaseReadClient(useSecret);
  if (!client) {
    return { store: null, tablesReady: false, hasMainRow: false };
  }

  try {
    const [settingsRes, committeeRes, galleryRes, eventsRes] = await Promise.all([
      client.from('site_settings').select('*'),
      client.from('committee_members').select('*').order('display_order', { ascending: true }),
      client.from('gallery_images').select('*').order('display_order', { ascending: true }),
      client.from('events').select('*').order('event_date', { ascending: false }),
    ]);

    const firstErr =
      settingsRes.error ||
      committeeRes.error ||
      galleryRes.error ||
      eventsRes.error;

    if (firstErr) {
      if (isMissingTableError(firstErr)) {
        return { store: null, tablesReady: false, hasMainRow: false };
      }
      return { store: null, tablesReady: false, hasMainRow: false };
    }

    const settingsRows = (settingsRes.data || []) as Array<Record<string, unknown>>;
    const mainRow = settingsRows.find((r) => r.id === 'main');
    if (!mainRow) {
      return { store: null, tablesReady: true, hasMainRow: false };
    }

    const draftRow = settingsRows.find((r) => r.id === 'draft');

    let messages: ContactMessage[] = [];
    if (useSecret) {
      const msgRes = await client
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (!msgRes.error && Array.isArray(msgRes.data)) {
        messages = (msgRes.data as Array<Record<string, unknown>>).map((m) => ({
          id: String(m.id || ''),
          senderName: clampText(String(m.sender_name || ''), 120),
          senderEmail: clampText(String(m.sender_email || ''), 160),
          subject: clampText(String(m.subject || ''), 180),
          message: clampText(String(m.message || ''), 2500),
          isRead: Boolean(m.is_read),
          createdAt: typeof m.created_at === 'string' ? m.created_at : undefined,
        }));
      }
    }

    const store: SupabaseUnionStoreShape = {
      settings: mapSettingsRowToSiteSettings(mainRow),
      draftSettings: draftRow ? mapSettingsRowToSiteSettings(draftRow) : null,
      committee: ((committeeRes.data || []) as Array<Record<string, unknown>>).map((c) => ({
        id: String(c.id || ''),
        fullName: clampText(String(c.full_name || ''), 120),
        position: clampText(String(c.position || ''), 100),
        isPresident: Boolean(c.is_president),
        biography: clampText(String(c.biography || ''), 1500),
        photoUrl: sanitizeUrl(String(c.photo_url || '')),
        socialLinks: sanitizeSocialLinks((c.social_links || {}) as SocialLinks),
        displayOrder: Number(c.display_order) || 0,
        isPublished: c.is_published !== false,
        createdAt: typeof c.created_at === 'string' ? c.created_at : undefined,
        updatedAt: typeof c.updated_at === 'string' ? c.updated_at : undefined,
      })),
      gallery: ((galleryRes.data || []) as Array<Record<string, unknown>>).map((g) => ({
        id: String(g.id || ''),
        title: clampText(String(g.title || ''), 140),
        category: clampText(String(g.category || ''), 80) || 'General',
        imageUrl: sanitizeUrl(String(g.image_url || '')),
        caption: clampText(String(g.caption || ''), 400),
        displayOrder: Number(g.display_order) || 0,
        isPublished: g.is_published !== false,
        createdAt: typeof g.created_at === 'string' ? g.created_at : undefined,
      })),
      events: ((eventsRes.data || []) as Array<Record<string, unknown>>).map((e) => ({
        id: String(e.id || ''),
        title: clampText(String(e.title || ''), 160),
        eventDate: isValidDateYMD(String(e.event_date || ''))
          ? String(e.event_date)
          : new Date().toISOString().slice(0, 10),
        location: clampText(String(e.location || ''), 180),
        description: clampText(String(e.description || ''), 1500),
        posterUrl: sanitizeUrl(String(e.poster_url || '')),
        status: e.status === 'completed' ? 'completed' : 'upcoming',
        isPublished: e.is_published !== false,
        createdAt: typeof e.created_at === 'string' ? e.created_at : undefined,
        updatedAt: typeof e.updated_at === 'string' ? e.updated_at : undefined,
      })),
      messages,
    };

    return { store, tablesReady: true, hasMainRow: true };
  } catch {
    return { store: null, tablesReady: false, hasMainRow: false };
  }
}

async function replaceTableRows(
  client: SupabaseClient,
  table: string,
  rows: Array<Record<string, unknown>>
): Promise<void> {
  if (rows.length > 0) {
    const { error: upsertErr } = await client.from(table).upsert(rows, { onConflict: 'id' });
    if (upsertErr) throw new Error(upsertErr.message);
  }

  const { data: existingRows, error: selectErr } = await client.from(table).select('id');
  if (selectErr) throw new Error(selectErr.message);

  const keepIds = new Set(rows.map((r) => String(r.id)));
  const idsToRemove = (existingRows || [])
    .map((r) => String((r as { id?: unknown }).id || ''))
    .filter((id) => id && !keepIds.has(id));

  if (idsToRemove.length > 0) {
    const { error: delErr } = await client.from(table).delete().in('id', idsToRemove);
    if (delErr) throw new Error(delErr.message);
  }
}

export async function syncUnionStoreToSupabase(store: SupabaseUnionStoreShape): Promise<void> {
  const client = getSupabaseAdminClient();
  if (!client) {
    throw new Error(
      'SUPABASE_SECRET_KEY is required in Settings -> Secrets for server-side database writes.'
    );
  }

  const settingsRows = [mapSiteSettingsToRow('main', store.settings)];
  if (store.draftSettings) {
    settingsRows.push(mapSiteSettingsToRow('draft', store.draftSettings));
  }
  const { error: settingsErr } = await client
    .from('site_settings')
    .upsert(settingsRows, { onConflict: 'id' });
  if (settingsErr) throw new Error(settingsErr.message);

  if (!store.draftSettings) {
    await client.from('site_settings').delete().eq('id', 'draft');
  }

  const now = new Date().toISOString();

  await replaceTableRows(
    client,
    'committee_members',
    store.committee.map((c) => ({
      id: c.id,
      full_name: c.fullName,
      position: c.position,
      is_president: Boolean(c.isPresident),
      biography: c.biography || '',
      photo_url: c.photoUrl || '',
      social_links: c.socialLinks || {},
      display_order: Number(c.displayOrder) || 0,
      is_published: c.isPublished !== false,
      created_at: c.createdAt || now,
      updated_at: c.updatedAt || now,
    }))
  );

  await replaceTableRows(
    client,
    'gallery_images',
    store.gallery.map((g) => ({
      id: g.id,
      title: g.title,
      category: g.category || 'General',
      image_url: g.imageUrl,
      caption: g.caption || '',
      display_order: Number(g.displayOrder) || 0,
      is_published: g.isPublished !== false,
      created_at: g.createdAt || now,
    }))
  );

  await replaceTableRows(
    client,
    'events',
    store.events.map((e) => ({
      id: e.id,
      title: e.title,
      event_date: e.eventDate,
      location: e.location || '',
      description: e.description || '',
      poster_url: e.posterUrl || '',
      status: e.status === 'completed' ? 'completed' : 'upcoming',
      is_published: e.isPublished !== false,
      created_at: e.createdAt || now,
      updated_at: e.updatedAt || now,
    }))
  );

  await replaceTableRows(
    client,
    'contact_messages',
    store.messages.map((m) => ({
      id: m.id,
      sender_name: m.senderName,
      sender_email: m.senderEmail,
      subject: m.subject,
      message: m.message,
      is_read: Boolean(m.isRead),
      created_at: m.createdAt || now,
    }))
  );
}

export async function insertContactMessageToSupabase(entry: ContactMessage): Promise<boolean> {
  const client = getSupabaseReadClient(true);
  if (!client) return false;
  try {
    const { error } = await client.from('contact_messages').insert({
      id: entry.id,
      sender_name: entry.senderName,
      sender_email: entry.senderEmail,
      subject: entry.subject,
      message: entry.message,
      is_read: false,
      created_at: entry.createdAt || new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}
