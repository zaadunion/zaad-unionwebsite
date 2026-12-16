import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import dotenv from 'dotenv';
import { v2 as cloudinary } from 'cloudinary';
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_COMMITTEE,
  DEFAULT_EVENTS,
  DEFAULT_GALLERY,
  DEFAULT_SECTION_ORDER,
} from './src/lib/defaults';
import {
  clampText,
  sanitizeSocialLinks,
  sanitizeUrl,
  isValidEmail,
  isValidDateYMD,
} from './src/lib/validation';
import type {
  SiteSettings,
  CommitteeMember,
  GalleryImage,
  UnionEvent,
  ContactMessage,
  SectionKey,
} from './src/types/union';
import {
  isSupabaseConfigured,
  getSupabaseConfig,
  getSupabaseSchemaSql,
  checkSupabaseStatus,
  readUnionStoreFromSupabase,
  syncUnionStoreToSupabase,
  insertContactMessageToSupabase,
} from './src/lib/supabaseServer';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

function resolveWritableDir(preferred: string, fallbackName: string): string {
  if (!process.env.VERCEL) {
    try {
      fs.mkdirSync(preferred, { recursive: true });
      const probe = path.join(preferred, `.write-probe-${process.pid}`);
      fs.writeFileSync(probe, '');
      fs.unlinkSync(probe);
      return preferred;
    } catch {
      // Fall back to os.tmpdir() on read-only filesystems
    }
  }
  const tmp = path.resolve(os.tmpdir(), 'zaad-union', fallbackName);
  fs.mkdirSync(tmp, { recursive: true });
  return tmp;
}

const UPLOADS_DIR = resolveWritableDir(path.resolve(process.cwd(), 'uploads'), 'uploads');
const DATA_DIR = resolveWritableDir(path.resolve(process.cwd(), 'data'), 'data');
const PASSCODE_FILE = path.resolve(DATA_DIR, 'admin-passcode.json');
const UNION_DATA_FILE = path.resolve(DATA_DIR, 'union-data.json');
const BUNDLED_DATA_FILE = path.resolve(process.cwd(), 'data', 'union-data.json');
const ATTACHMENT_SEED_FILE = path.resolve(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'union-data_e08ceb1a.json'
);
const CLOUDINARY_STORE_PUBLIC_ID = 'zaad-union/store/union-data.json';
const CLOUDINARY_PASSCODE_PUBLIC_ID = 'zaad-union/store/admin-passcode.json';
const ALLOWED_MEDIA_PUBLIC_ID_RE =
  /^zaad-union\/(branding|hero|about|committee|leaders|gallery|events)\/[a-zA-Z0-9_-]{1,128}$/;

function resolveSessionSecret(): string {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  const seedParts = [
    process.env.CLOUDINARY_API_SECRET,
    process.env.SUPABASE_SECRET_KEY,
    process.env.ADMIN_PANEL_PASSWORD,
    process.env.VERCEL_PROJECT_ID,
  ]
    .map((v) => (v || '').trim())
    .filter(Boolean);
  if (seedParts.length > 0) {
    return crypto.createHmac('sha256', 'zaad-union-session-key').update(seedParts.join('|')).digest('hex');
  }
  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = resolveSessionSecret();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const ALLOWED_FOLDERS = new Set([
  'branding',
  'hero',
  'about',
  'committee',
  'leaders',
  'gallery',
  'events',
]);

const VALID_SECTIONS = new Set<SectionKey>(DEFAULT_SECTION_ORDER);

for (const folder of ALLOWED_FOLDERS) {
  try {
    fs.mkdirSync(path.join(UPLOADS_DIR, folder), { recursive: true });
  } catch {
    // Non-fatal
  }
}

interface StoredPasscode {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface UnionDataStore {
  settings: SiteSettings;
  draftSettings: SiteSettings | null;
  committee: CommitteeMember[];
  gallery: GalleryImage[];
  events: UnionEvent[];
  messages: ContactMessage[];
}

interface AuthenticatedRequest extends Request {
  adminUid?: string;
}

function cleanSecretValue(raw: string | undefined, expectedPrefix?: string): string {
  if (!raw) return '';
  let val = raw.trim();
  if (expectedPrefix && val.startsWith(`${expectedPrefix}=`)) {
    val = val.slice(expectedPrefix.length + 1).trim();
  }
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function getCloudinaryCredentials(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} {
  let cloudName = cleanSecretValue(process.env.CLOUDINARY_CLOUD_NAME, 'CLOUDINARY_CLOUD_NAME');
  let apiKey = cleanSecretValue(process.env.CLOUDINARY_API_KEY, 'CLOUDINARY_API_KEY');
  let apiSecret = cleanSecretValue(process.env.CLOUDINARY_API_SECRET, 'CLOUDINARY_API_SECRET');

  const parseCloudinaryUri = (uri: string) => {
    try {
      const parsed = new URL(uri);
      if (!cloudName || cloudName.toLowerCase().startsWith('cloudinary://')) {
        if (parsed.hostname) cloudName = parsed.hostname;
      }
      if (!apiKey && parsed.username) apiKey = decodeURIComponent(parsed.username);
      if (!apiSecret && parsed.password) apiSecret = decodeURIComponent(parsed.password);
    } catch {
      // Ignore malformed URI
    }
  };

  if (cloudName.toLowerCase().startsWith('cloudinary://')) {
    parseCloudinaryUri(cloudName);
  } else if (/^https?:\/\/res\.cloudinary\.com\//i.test(cloudName)) {
    try {
      const parsed = new URL(cloudName);
      const firstSeg = parsed.pathname.split('/').filter(Boolean)[0];
      if (firstSeg) cloudName = firstSeg;
    } catch {
      // Ignore malformed URL
    }
  }

  const rawUrl = cleanSecretValue(process.env.CLOUDINARY_URL, 'CLOUDINARY_URL');
  if ((!cloudName || !apiKey || !apiSecret) && rawUrl.toLowerCase().startsWith('cloudinary://')) {
    parseCloudinaryUri(rawUrl);
  }

  // Cloudinary cloud names are lowercase; normalize if no spaces are present
  if (cloudName && !/\s/.test(cloudName)) {
    cloudName = cloudName.toLowerCase();
  }

  return { cloudName, apiKey, apiSecret };
}

function isCloudinaryConfigured(): boolean {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  return Boolean(cloudName && apiKey && apiSecret);
}

function ensureCloudinaryConfigured(): {
  cloud_name: string;
  api_key: string;
  api_secret: string;
  secure: true;
} | null {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) return null;
  const cfg = {
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true as const,
  };
  cloudinary.config(cfg);
  return cfg;
}

function extractSafeCloudinaryError(err: unknown): string {
  let msg = '';
  if (err instanceof Error) {
    msg = err.message;
  } else if (err && typeof err === 'object') {
    const obj = err as { message?: unknown; error?: { message?: unknown } };
    if (typeof obj.message === 'string') msg = obj.message;
    else if (obj.error && typeof obj.error.message === 'string') msg = obj.error.message;
  }
  if (!msg) return '';
  const { apiKey, apiSecret } = getCloudinaryCredentials();
  let safe = msg;
  if (apiSecret) safe = safe.split(apiSecret).join('[redacted]');
  if (apiKey) safe = safe.split(apiKey).join('[redacted]');
  return safe.slice(0, 240);
}

function formatCloudinaryGuidance(detail: string): string {
  const lower = detail.toLowerCase();
  if (lower.includes('cloud_name mismatch')) {
    return 'CLOUDINARY_CLOUD_NAME does not match your CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. Open Cloudinary Console → Programmable Media → API Keys and copy the exact Cloud Name (for example, "dxxxxxxxx", not your display name) into Settings → Secrets.';
  }
  if (lower.includes('invalid signature') || lower.includes('unknown api_key')) {
    return 'Cloudinary API credentials were rejected. Double-check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings → Secrets.';
  }
  return detail;
}

async function uploadPrivateJsonToCloudinary(publicId: string, data: unknown): Promise<void> {
  const cfg = ensureCloudinaryConfigured();
  if (!cfg) return;
  const payload = Buffer.from(JSON.stringify(data, null, 2), 'utf-8');
  const dataUri = `data:application/json;base64,${payload.toString('base64')}`;
  await cloudinary.uploader.upload(dataUri, {
    ...cfg,
    resource_type: 'raw',
    type: 'private',
    public_id: publicId,
    overwrite: true,
    invalidate: true,
  });
}

async function downloadPrivateJsonFromCloudinary<T>(publicId: string): Promise<T | null> {
  const cfg = ensureCloudinaryConfigured();
  if (!cfg) return null;
  try {
    const signedUrl = cloudinary.utils.private_download_url(publicId, '', {
      ...cfg,
      resource_type: 'raw',
      type: 'private',
      expires_at: Math.floor(Date.now() / 1000) + 120,
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(signedUrl, { signal: controller.signal });
      if (!res.ok) return null;
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PANEL_PASSWORD || '').trim();
}

function readStoredPasscode(): StoredPasscode | null {
  if (!fs.existsSync(PASSCODE_FILE)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(PASSCODE_FILE, 'utf-8')) as Partial<StoredPasscode>;
    if (typeof raw.salt === 'string' && typeof raw.hash === 'string' && raw.salt && raw.hash) {
      return {
        salt: raw.salt,
        hash: raw.hash,
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
      };
    }
  } catch {
    return null;
  }
  return null;
}

let passcodeHydrationPromise: Promise<void> | null = null;

async function ensurePasscodeHydrated(): Promise<void> {
  if (fs.existsSync(PASSCODE_FILE) || !isCloudinaryConfigured()) return;
  if (!passcodeHydrationPromise) {
    passcodeHydrationPromise = (async () => {
      const remote = await downloadPrivateJsonFromCloudinary<Partial<StoredPasscode>>(
        CLOUDINARY_PASSCODE_PUBLIC_ID
      );
      if (
        remote &&
        typeof remote.salt === 'string' &&
        typeof remote.hash === 'string' &&
        remote.salt &&
        remote.hash &&
        !fs.existsSync(PASSCODE_FILE)
      ) {
        const record: StoredPasscode = {
          salt: remote.salt,
          hash: remote.hash,
          updatedAt: typeof remote.updatedAt === 'string' ? remote.updatedAt : new Date().toISOString(),
        };
        await fs.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
          mode: 0o600,
        });
      }
    })().finally(() => {
      passcodeHydrationPromise = null;
    });
  }
  await passcodeHydrationPromise;
}

function verifyPasswordMatches(candidate: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const stored = readStoredPasscode();
  if (!stored) return false;
  const derived = crypto.scryptSync(candidate, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createAdminSessionToken(subject: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: subject,
      role: 'admin',
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `zaad.${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string): { sub: string } | null {
  if (!token.startsWith('zaad.') && !token.startsWith('saath.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
    };
    if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) return null;
    return { sub: decoded.sub || 'admin' };
  } catch {
    return null;
  }
}

// Simple in-memory rate limit for password guesses (10 failures per 15 min per IP)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || rec.resetAt <= now) return true;
  return rec.count < 10;
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || rec.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    rec.count += 1;
  }
}

function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing bearer authentication token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifyAdminSessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Invalid or expired admin session. Please log in again.' });
    return;
  }

  req.adminUid = session.sub;
  next();
}

function createInitialUnionStore(): UnionDataStore {
  return {
    settings: { ...DEFAULT_SITE_SETTINGS, updatedAt: new Date().toISOString() },
    draftSettings: null,
    committee: DEFAULT_COMMITTEE.map((c) => ({ ...c })),
    gallery: DEFAULT_GALLERY.map((g) => ({ ...g })),
    events: DEFAULT_EVENTS.map((e) => ({ ...e })),
    messages: [],
  };
}

function stripDeprecatedSettingsFields(
  rawSettings: Partial<SiteSettings> & Record<string, unknown>
): Partial<SiteSettings> {
  const { contactPhone: _removed, ...rest } = rawSettings;
  const cleaned = { ...rest } as Partial<SiteSettings>;
  if (Array.isArray(cleaned.sectionOrder)) {
    cleaned.sectionOrder = cleaned.sectionOrder.filter((k): k is SectionKey =>
      VALID_SECTIONS.has(k)
    );
  }
  if (cleaned.sectionVisibility && typeof cleaned.sectionVisibility === 'object') {
    const vis = cleaned.sectionVisibility as Record<string, boolean>;
    cleaned.sectionVisibility = {
      hero: vis.hero !== false,
      about: vis.about !== false,
      committee: vis.committee !== false,
      leaders: vis.leaders !== false,
      events: vis.events !== false,
      gallery: vis.gallery !== false,
      contact: vis.contact !== false,
    };
  }
  return cleaned;
}

function normalizeUnionStore(raw: Partial<UnionDataStore>): UnionDataStore {
  const cleanSettings = raw.settings
    ? stripDeprecatedSettingsFields(raw.settings as Partial<SiteSettings> & Record<string, unknown>)
    : null;
  const cleanDraft = raw.draftSettings
    ? stripDeprecatedSettingsFields(
        raw.draftSettings as Partial<SiteSettings> & Record<string, unknown>
      )
    : null;
  return {
    settings: cleanSettings
      ? { ...DEFAULT_SITE_SETTINGS, ...cleanSettings }
      : { ...DEFAULT_SITE_SETTINGS },
    draftSettings: cleanDraft ? { ...DEFAULT_SITE_SETTINGS, ...cleanDraft } : null,
    committee: Array.isArray(raw.committee) ? raw.committee : DEFAULT_COMMITTEE,
    gallery: Array.isArray(raw.gallery) ? raw.gallery : DEFAULT_GALLERY,
    events: Array.isArray(raw.events) ? raw.events : DEFAULT_EVENTS,
    messages: Array.isArray(raw.messages) ? raw.messages : [],
  };
}

function sanitizeImportedStore(raw: Partial<UnionDataStore>): UnionDataStore {
  const now = new Date().toISOString();
  const baseSettings = sanitizeSiteSettings(
    (raw.settings || {}) as Partial<SiteSettings>,
    DEFAULT_SITE_SETTINGS
  );
  if (typeof raw.settings?.updatedAt === 'string' && raw.settings.updatedAt) {
    baseSettings.updatedAt = raw.settings.updatedAt;
  }

  const draftSettings =
    raw.draftSettings && typeof raw.draftSettings === 'object'
      ? sanitizeSiteSettings(raw.draftSettings as Partial<SiteSettings>, baseSettings)
      : null;

  const committee: CommitteeMember[] = Array.isArray(raw.committee)
    ? raw.committee
        .filter((c) => c && typeof c === 'object')
        .slice(0, 100)
        .map((c, idx) => {
          const fullName = clampText(c.fullName, 120);
          const position = clampText(c.position, 100);
          const rawId = typeof c.id === 'string' && isValidId(c.id) ? c.id : `cm-${idx + 1}`;
          return {
            id: rawId,
            fullName: fullName || 'Committee Member',
            position: position || 'Member',
            isPresident: Boolean(c.isPresident),
            biography: clampText(c.biography, 1500),
            photoUrl: sanitizeUrl(c.photoUrl),
            socialLinks: sanitizeSocialLinks(c.socialLinks),
            displayOrder: Math.max(0, Math.min(1000, Math.round(Number(c.displayOrder) || 0))),
            isPublished: c.isPublished !== false,
            createdAt: typeof c.createdAt === 'string' && c.createdAt ? c.createdAt : now,
            updatedAt: typeof c.updatedAt === 'string' && c.updatedAt ? c.updatedAt : now,
          };
        })
    : DEFAULT_COMMITTEE.map((c) => ({ ...c }));

  const gallery: GalleryImage[] = Array.isArray(raw.gallery)
    ? raw.gallery
        .filter((g) => g && typeof g === 'object')
        .slice(0, 300)
        .map((g, idx) => ({
          id: typeof g.id === 'string' && isValidId(g.id) ? g.id : `gal-${idx + 1}`,
          title: clampText(g.title, 140) || 'Union Photo',
          category: clampText(g.category, 80) || 'General',
          imageUrl: sanitizeUrl(g.imageUrl),
          caption: clampText(g.caption, 400),
          displayOrder: Math.max(0, Math.min(5000, Math.round(Number(g.displayOrder) || 0))),
          isPublished: g.isPublished !== false,
          createdAt: typeof g.createdAt === 'string' && g.createdAt ? g.createdAt : now,
        }))
        .filter((g) => Boolean(g.imageUrl))
    : DEFAULT_GALLERY.map((g) => ({ ...g }));

  const events: UnionEvent[] = Array.isArray(raw.events)
    ? raw.events
        .filter((e) => e && typeof e === 'object')
        .slice(0, 200)
        .map((e, idx) => ({
          id: typeof e.id === 'string' && isValidId(e.id) ? e.id : `event-${idx + 1}`,
          title: clampText(e.title, 160) || 'Union Event',
          eventDate: isValidDateYMD(String(e.eventDate || ''))
            ? String(e.eventDate)
            : now.slice(0, 10),
          location: clampText(e.location, 180),
          description: clampText(e.description, 1500),
          posterUrl: sanitizeUrl(e.posterUrl),
          status: e.status === 'completed' ? 'completed' : 'upcoming',
          isPublished: e.isPublished !== false,
          createdAt: typeof e.createdAt === 'string' && e.createdAt ? e.createdAt : now,
          updatedAt: typeof e.updatedAt === 'string' && e.updatedAt ? e.updatedAt : now,
        }))
    : DEFAULT_EVENTS.map((e) => ({ ...e }));

  const messages: ContactMessage[] = Array.isArray(raw.messages)
    ? raw.messages
        .filter((m) => m && typeof m === 'object')
        .slice(0, 500)
        .map((m, idx) => ({
          id: typeof m.id === 'string' && isValidId(m.id) ? m.id : `msg-${idx + 1}`,
          senderName: clampText(m.senderName, 120),
          senderEmail: clampText(m.senderEmail, 160),
          subject: clampText(m.subject, 180),
          message: clampText(m.message, 2500),
          isRead: Boolean(m.isRead),
          createdAt: typeof m.createdAt === 'string' && m.createdAt ? m.createdAt : now,
        }))
        .filter((m) => Boolean(m.senderName && m.message))
    : [];

  return {
    settings: baseSettings,
    draftSettings,
    committee,
    gallery,
    events,
    messages,
  };
}

const REMOTE_CLOUDINARY_IMAGE_RE = /^https:\/\/res\.cloudinary\.com\/([a-z0-9_-]+)\/image\/upload\//i;

async function migrateExternalCloudinaryImages(
  store: UnionDataStore
): Promise<{ migratedCount: number; failedCount: number }> {
  const cfg = ensureCloudinaryConfigured();
  if (!cfg) return { migratedCount: 0, failedCount: 0 };

  const targetCloud = cfg.cloud_name.toLowerCase();
  const cache = new Map<string, string>();
  let migratedCount = 0;
  let failedCount = 0;

  const migrateUrl = async (rawUrl: string, folder: string): Promise<string> => {
    const clean = sanitizeUrl(rawUrl);
    if (!clean) return clean;
    const match = REMOTE_CLOUDINARY_IMAGE_RE.exec(clean);
    if (!match) return clean;
    const sourceCloud = match[1].toLowerCase();
    if (sourceCloud === targetCloud) return clean;

    const cached = cache.get(clean);
    if (cached) return cached;

    try {
      const publicIdSlug = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const res = await cloudinary.uploader.upload(clean, {
        ...cfg,
        resource_type: 'image',
        type: 'upload',
        public_id: `zaad-union/${folder}/${publicIdSlug}`,
        overwrite: true,
      });
      if (res?.secure_url) {
        cache.set(clean, res.secure_url);
        migratedCount += 1;
        return res.secure_url;
      }
      failedCount += 1;
      return clean;
    } catch {
      failedCount += 1;
      return clean;
    }
  };

  store.settings.heroBgImage = await migrateUrl(store.settings.heroBgImage, 'hero');
  store.settings.logoUrl = await migrateUrl(store.settings.logoUrl, 'branding');
  store.settings.aboutImage = await migrateUrl(store.settings.aboutImage, 'about');

  if (store.draftSettings) {
    store.draftSettings.heroBgImage = await migrateUrl(store.draftSettings.heroBgImage, 'hero');
    store.draftSettings.logoUrl = await migrateUrl(store.draftSettings.logoUrl, 'branding');
    store.draftSettings.aboutImage = await migrateUrl(store.draftSettings.aboutImage, 'about');
  }

  for (const item of store.committee) {
    item.photoUrl = await migrateUrl(item.photoUrl, 'committee');
  }
  for (const item of store.gallery) {
    item.imageUrl = await migrateUrl(item.imageUrl, 'gallery');
  }
  for (const item of store.events) {
    item.posterUrl = await migrateUrl(item.posterUrl, 'events');
  }

  return { migratedCount, failedCount };
}

let storeQueue: Promise<unknown> = Promise.resolve();
let storeHydrationPromise: Promise<UnionDataStore> | null = null;
let startupCloudSyncPromise: Promise<void> | null = null;
let hasCompletedStartupSync = false;

function getStoreLatestTimestamp(store: Partial<UnionDataStore> | null | undefined): number {
  if (!store) return 0;
  let latest = 0;
  const consider = (val: unknown) => {
    if (typeof val !== 'string' || !val) return;
    const ms = Date.parse(val);
    if (Number.isFinite(ms) && ms > latest) {
      latest = ms;
    }
  };

  consider(store.settings?.updatedAt);
  consider(store.draftSettings?.updatedAt);

  for (const c of store.committee || []) {
    consider(c.updatedAt);
    consider(c.createdAt);
  }
  for (const g of store.gallery || []) {
    consider(g.createdAt);
  }
  for (const e of store.events || []) {
    consider(e.updatedAt);
    consider(e.createdAt);
  }
  for (const m of store.messages || []) {
    consider(m.createdAt);
  }
  return latest;
}

async function readLocalUnionStoreIfPresent(): Promise<UnionDataStore | null> {
  const candidate = fs.existsSync(UNION_DATA_FILE)
    ? UNION_DATA_FILE
    : fs.existsSync(BUNDLED_DATA_FILE)
    ? BUNDLED_DATA_FILE
    : null;
  if (!candidate) return null;
  try {
    const raw = JSON.parse(
      await fs.promises.readFile(candidate, 'utf-8')
    ) as Partial<UnionDataStore>;
    return normalizeUnionStore(raw);
  } catch {
    return null;
  }
}

async function writeUnionStoreAtomic(data: UnionDataStore): Promise<void> {
  const tmpPath = `${UNION_DATA_FILE}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
  await fs.promises.rename(tmpPath, UNION_DATA_FILE);
}

async function loadSeedStoreFromAttachmentOrLocal(): Promise<UnionDataStore | null> {
  for (const filePath of [BUNDLED_DATA_FILE, ATTACHMENT_SEED_FILE, UNION_DATA_FILE]) {
    if (!fs.existsSync(filePath)) continue;
    try {
      const raw = JSON.parse(
        await fs.promises.readFile(filePath, 'utf-8')
      ) as Partial<UnionDataStore>;
      return sanitizeImportedStore(raw);
    } catch {
      continue;
    }
  }
  return null;
}

function syncSeedToNewCloudinaryOnStartup(): Promise<void> {
  if (hasCompletedStartupSync) return Promise.resolve();
  if (startupCloudSyncPromise) return startupCloudSyncPromise;

  startupCloudSyncPromise = (async () => {
    const cfg = ensureCloudinaryConfigured();
    if (!cfg) {
      hasCompletedStartupSync = true;
      return;
    }

    const markerFile = path.resolve(
      DATA_DIR,
      `.cloudinary-synced-${cfg.cloud_name.replace(/[^a-z0-9_-]/gi, '_')}`
    );

    try {
      const cloudStore = await downloadPrivateJsonFromCloudinary<Partial<UnionDataStore>>(
        CLOUDINARY_STORE_PUBLIC_ID
      );
      const localStore = await readLocalUnionStoreIfPresent();

      if (!cloudStore) {
        const sourceStore =
          localStore || (await loadSeedStoreFromAttachmentOrLocal()) || createInitialUnionStore();
        const { migratedCount } = await migrateExternalCloudinaryImages(sourceStore);
        await writeUnionStoreAtomic(sourceStore);
        await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, sourceStore);
        await fs.promises.writeFile(markerFile, new Date().toISOString(), { mode: 0o600 });
        console.log(
          `Synced store to Cloudinary cloud "${cfg.cloud_name}" (migrated ${migratedCount} image(s)).`
        );
        hasCompletedStartupSync = true;
        return;
      }

      const normalizedCloud = normalizeUnionStore(cloudStore);
      const cloudTs = getStoreLatestTimestamp(normalizedCloud);
      const localTs = getStoreLatestTimestamp(localStore);

      if (localStore && localTs > cloudTs) {
        const { migratedCount } = await migrateExternalCloudinaryImages(localStore);
        await writeUnionStoreAtomic(localStore);
        await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, localStore);
        console.log(
          `Uploaded newer local store changes to Cloudinary cloud "${cfg.cloud_name}" (migrated ${migratedCount} image(s)).`
        );
      } else {
        const { migratedCount } = await migrateExternalCloudinaryImages(normalizedCloud);
        await writeUnionStoreAtomic(normalizedCloud);
        if (migratedCount > 0) {
          await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, normalizedCloud);
        }
        if (cloudTs > localTs) {
          console.log(
            `Restored newer union data from Cloudinary cloud "${cfg.cloud_name}".`
          );
        }
      }

      await fs.promises.writeFile(markerFile, new Date().toISOString(), { mode: 0o600 });
      hasCompletedStartupSync = true;
    } catch (err) {
      const detail = extractSafeCloudinaryError(err);
      if (detail) console.warn('Cloudinary startup sync skipped:', detail);
      hasCompletedStartupSync = true;
    }
  })().finally(() => {
    startupCloudSyncPromise = null;
  });

  return startupCloudSyncPromise;
}

async function readLocalOrCloudUnionStore(): Promise<UnionDataStore> {
  if (isCloudinaryConfigured() && !hasCompletedStartupSync) {
    await syncSeedToNewCloudinaryOnStartup();
  }

  if (!fs.existsSync(UNION_DATA_FILE)) {
    if (!storeHydrationPromise) {
      storeHydrationPromise = (async () => {
        const cloudStore = await downloadPrivateJsonFromCloudinary<Partial<UnionDataStore>>(
          CLOUDINARY_STORE_PUBLIC_ID
        );
        if (cloudStore) {
          const normalized = normalizeUnionStore(cloudStore);
          await writeUnionStoreAtomic(normalized).catch(() => undefined);
          return normalized;
        }

        const initial =
          (await loadSeedStoreFromAttachmentOrLocal()) || createInitialUnionStore();
        await migrateExternalCloudinaryImages(initial).catch(() => undefined);
        await writeUnionStoreAtomic(initial).catch(() => undefined);
        await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, initial).catch(
          () => undefined
        );
        return initial;
      })().finally(() => {
        storeHydrationPromise = null;
      });
    }
    return storeHydrationPromise;
  }

  try {
    const raw = JSON.parse(
      await fs.promises.readFile(UNION_DATA_FILE, 'utf-8')
    ) as Partial<UnionDataStore>;
    return normalizeUnionStore(raw);
  } catch {
    return createInitialUnionStore();
  }
}

async function readUnionStore(options?: { includePrivate?: boolean }): Promise<UnionDataStore> {
  const localStore = await readLocalOrCloudUnionStore();

  if (isSupabaseConfigured()) {
    const hasSecretKey = Boolean(getSupabaseConfig().secretKey);
    const includePrivate = Boolean(options?.includePrivate && hasSecretKey);
    const supaRes = await readUnionStoreFromSupabase({ includePrivate });

    if (supaRes.tablesReady && supaRes.hasMainRow && supaRes.store) {
      const merged: UnionDataStore = {
        ...supaRes.store,
        draftSettings: includePrivate ? supaRes.store.draftSettings : localStore.draftSettings,
        messages: includePrivate ? supaRes.store.messages : localStore.messages,
      };
      await writeUnionStoreAtomic(merged).catch(() => undefined);
      return merged;
    }

    if (supaRes.tablesReady && !supaRes.hasMainRow && hasSecretKey) {
      await syncUnionStoreToSupabase(localStore).catch((err) => {
        console.warn('Initial Supabase seed skipped:', err instanceof Error ? err.message : err);
      });
    }
  }

  return localStore;
}

function mutateUnionStore<T>(fn: (store: UnionDataStore) => T | Promise<T>): Promise<T> {
  const run = storeQueue.then(async () => {
    const store = await readUnionStore({ includePrivate: true });
    const result = await fn(store);
    await writeUnionStoreAtomic(store);
    if (getSupabaseConfig().secretKey) {
      const status = await checkSupabaseStatus();
      if (status.tablesReady) {
        await syncUnionStoreToSupabase(store).catch((err) => {
          console.warn('Supabase sync skipped:', err instanceof Error ? err.message : err);
        });
      }
    }
    if (isCloudinaryConfigured()) {
      await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, store).catch((err) => {
        const detail = extractSafeCloudinaryError(err);
        if (detail) console.warn('Cloudinary store backup skipped:', detail);
      });
    }
    return result;
  });
  storeQueue = run.catch(() => undefined);
  return run;
}

function isValidId(id: string): boolean {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

function sanitizeSiteSettings(input: Partial<SiteSettings>, fallback: SiteSettings): SiteSettings {
  const orderInput = Array.isArray(input.sectionOrder) ? input.sectionOrder : fallback.sectionOrder;
  const cleanOrder = orderInput.filter((k): k is SectionKey => VALID_SECTIONS.has(k)).slice(0, 8);
  for (const key of DEFAULT_SECTION_ORDER) {
    if (!cleanOrder.includes(key)) cleanOrder.push(key);
  }

  const visInput =
    input.sectionVisibility && typeof input.sectionVisibility === 'object'
      ? input.sectionVisibility
      : fallback.sectionVisibility;

  return {
    unionName: clampText(input.unionName, 100) || DEFAULT_SITE_SETTINGS.unionName,
    tagline: clampText(input.tagline, 200) || DEFAULT_SITE_SETTINGS.tagline,
    heroDescription: clampText(input.heroDescription, 600),
    heroBadgeTitle: clampText(input.heroBadgeTitle, 80),
    heroBadgeSubtitle: clampText(input.heroBadgeSubtitle, 120),
    heroBgImage: sanitizeUrl(input.heroBgImage),
    logoUrl: sanitizeUrl(input.logoUrl),
    aboutHistory: clampText(input.aboutHistory, 1500),
    aboutVision: clampText(input.aboutVision, 800),
    aboutMission: clampText(input.aboutMission, 800),
    aboutValues: clampText(input.aboutValues, 800),
    aboutImage: sanitizeUrl(input.aboutImage),
    contactEmail: clampText(input.contactEmail, 160),
    institutionInfo: clampText(input.institutionInfo, 300),
    socialLinks: sanitizeSocialLinks(input.socialLinks),
    sectionOrder: cleanOrder,
    sectionVisibility: {
      hero: visInput.hero !== false,
      about: visInput.about !== false,
      committee: visInput.committee !== false,
      leaders: visInput.leaders !== false,
      events: visInput.events !== false,
      gallery: visInput.gallery !== false,
      contact: visInput.contact !== false,
    },
    updatedAt: new Date().toISOString(),
  };
}

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

export async function createExpressApp(): Promise<express.Express> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const resolvePublicOrigin = (req: Request): string => {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim();
    const forwardedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim();
    if (forwardedHost) {
      const proto =
        forwardedProto ||
        (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(forwardedHost) ? 'http' : 'https');
      return `${proto}://${forwardedHost}`;
    }
    const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    return envUrl || `http://localhost:${PORT}`;
  };

  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.get(['/robots.txt', '/api/robots.txt'], (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /admin/',
        'Disallow: /api/',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get(['/sitemap.xml', '/api/sitemap.xml'], async (req, res) => {
    const origin = resolvePublicOrigin(req);
    let lastMod = new Date().toISOString().slice(0, 10);
    try {
      const store = await readUnionStore();
      const latestMs = getStoreLatestTimestamp(store);
      if (latestMs > 0) {
        lastMod = new Date(latestMs).toISOString().slice(0, 10);
      }
    } catch {
      // Fallback to today's date
    }

    const escapeXml = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(`${origin}/`)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      cloudinaryConfigured: isCloudinaryConfigured(),
      supabaseConfigured: isSupabaseConfigured(),
    });
  });

  // --- PUBLIC UNION ENDPOINTS ---
  app.get('/api/union/public', async (_req, res) => {
    try {
      const store = await readUnionStore();
      const committee = store.committee
        .filter((c) => c.isPublished)
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const gallery = store.gallery
        .filter((g) => g.isPublished)
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const events = store.events
        .filter((e) => e.isPublished)
        .sort((a, b) => (b.eventDate || '').localeCompare(a.eventDate || ''));

      res.json({
        settings: store.settings,
        committee,
        gallery,
        events,
        isPreviewMode: false,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load union data.' });
    }
  });

  app.post('/api/union/contact', async (req: Request, res: Response) => {
    try {
      const senderName = clampText(req.body?.senderName, 120);
      const senderEmail = clampText(req.body?.senderEmail, 160);
      const subject = clampText(req.body?.subject, 180);
      const message = clampText(req.body?.message, 2500);

      if (!senderName || !subject || !message) {
        res.status(400).json({ error: 'Name, subject, and message are required.' });
        return;
      }
      if (!isValidEmail(senderEmail)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }

      const entry: ContactMessage = {
        id: `msg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        senderName,
        senderEmail,
        subject,
        message,
        isRead: false,
        createdAt: new Date().toISOString(),
      };

      await mutateUnionStore((store) => {
        store.messages.unshift(entry);
      });

      if (isSupabaseConfigured() && !getSupabaseConfig().secretKey) {
        await insertContactMessageToSupabase(entry).catch(() => false);
      }

      res.status(201).json({ id: entry.id });
    } catch {
      res.status(500).json({ error: 'Unable to save message right now.' });
    }
  });

  // --- ADMIN AUTHENTICATION (SINGLE PASSWORD) ---
  app.get('/api/admin/passcode-status', async (_req, res) => {
    if (getEnvPasscode()) {
      res.json({ configured: true, source: 'env' });
      return;
    }
    await ensurePasscodeHydrated();
    if (readStoredPasscode()) {
      res.json({ configured: true, source: 'claimed' });
      return;
    }
    res.json({ configured: false, source: 'none' });
  });

  app.post('/api/admin/setup-passcode', async (req: Request, res: Response) => {
    try {
      await ensurePasscodeHydrated();
      if (getEnvPasscode() || readStoredPasscode()) {
        res.status(409).json({ error: 'Admin password has already been configured.' });
        return;
      }

      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const confirmPassword =
        typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }
      if (password !== confirmPassword) {
        res.status(400).json({ error: 'Passwords do not match.' });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const hash = crypto.scryptSync(password, salt, 64).toString('hex');
      const record: StoredPasscode = {
        salt,
        hash,
        updatedAt: new Date().toISOString(),
      };

      await fs.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
        flag: 'wx',
        mode: 0o600,
      });
      await uploadPrivateJsonToCloudinary(CLOUDINARY_PASSCODE_PUBLIC_ID, record).catch(
        () => undefined
      );

      const token = createAdminSessionToken('zaad-admin');
      res.status(201).json({ token, expiresInMs: SESSION_TTL_MS });
    } catch (err: unknown) {
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        (err as { code?: string }).code === 'EEXIST'
      ) {
        res.status(409).json({ error: 'Admin password has already been configured.' });
        return;
      }
      res.status(500).json({ error: 'Failed to initialize admin password.' });
    }
  });

  app.post('/api/admin/verify-passcode', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({
        error: 'Too many failed password attempts. Please wait 15 minutes before retrying.',
      });
      return;
    }

    await ensurePasscodeHydrated();
    if (!getEnvPasscode() && !readStoredPasscode()) {
      res.status(400).json({ error: 'Admin password has not been created yet.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || password.length > 128 || !verifyPasswordMatches(password)) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    loginAttempts.delete(ip);
    const token = createAdminSessionToken('zaad-admin');
    res.json({ token, expiresInMs: SESSION_TTL_MS });
  });

  app.post(
    '/api/admin/change-passcode',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        if (getEnvPasscode()) {
          res.status(400).json({
            error:
              'ADMIN_PANEL_PASSWORD is set via environment secrets and overrides dashboard passwords.',
          });
          return;
        }

        await ensurePasscodeHydrated();
        const existing = readStoredPasscode();
        const currentPassword =
          typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
        const newPassword =
          typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
        const confirmPassword =
          typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

        if (newPassword.length < 8 || newPassword.length > 128) {
          res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
          return;
        }
        if (newPassword !== confirmPassword) {
          res.status(400).json({ error: 'New passwords do not match.' });
          return;
        }

        if (existing) {
          if (!currentPassword || !verifyPasswordMatches(currentPassword)) {
            res.status(401).json({ error: 'Current admin password is incorrect.' });
            return;
          }
        }

        const salt = crypto.randomBytes(16).toString('hex');
        const hash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
        const record: StoredPasscode = {
          salt,
          hash,
          updatedAt: new Date().toISOString(),
        };

        await fs.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
          mode: 0o600,
        });
        await uploadPrivateJsonToCloudinary(CLOUDINARY_PASSCODE_PUBLIC_ID, record).catch(
          () => undefined
        );
        const token = createAdminSessionToken(req.adminUid || 'zaad-admin');
        res.json({ updated: true, token, expiresInMs: SESSION_TTL_MS });
      } catch {
        res.status(500).json({ error: 'Failed to update admin password.' });
      }
    }
  );

  // --- PROTECTED ADMIN CMS ENDPOINTS ---
  app.get('/api/admin/preview', requireAdminAuth, async (_req, res) => {
    try {
      const store = await readUnionStore();
      const settings = store.draftSettings || store.settings;
      res.json({
        settings,
        committee: store.committee
          .filter((c) => c.isPublished)
          .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        gallery: store.gallery
          .filter((g) => g.isPublished)
          .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        events: store.events
          .filter((e) => e.isPublished)
          .sort((a, b) => (b.eventDate || '').localeCompare(a.eventDate || '')),
        isPreviewMode: Boolean(store.draftSettings),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load draft preview.' });
    }
  });

  app.get('/api/admin/union', requireAdminAuth, async (_req, res) => {
    try {
      const [store, supabaseStatus] = await Promise.all([
        readUnionStore({ includePrivate: true }),
        checkSupabaseStatus(),
      ]);
      const committee = [...store.committee].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const gallery = [...store.gallery].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const events = [...store.events].sort((a, b) =>
        (b.eventDate || '').localeCompare(a.eventDate || '')
      );
      const messages = [...store.messages].sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      );

      res.json({
        settings: store.draftSettings || store.settings,
        hasDraft: Boolean(store.draftSettings),
        cloudinaryConfigured: isCloudinaryConfigured(),
        supabaseStatus,
        committee,
        gallery,
        events,
        messages,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load admin data.' });
    }
  });

  app.get('/api/admin/supabase/status', requireAdminAuth, async (_req, res) => {
    try {
      const status = await checkSupabaseStatus();
      res.json({
        status,
        schemaSql: getSupabaseSchemaSql(),
      });
    } catch {
      res.status(500).json({ error: 'Failed to inspect Supabase connection.' });
    }
  });

  app.post('/api/admin/supabase/sync', requireAdminAuth, async (_req, res) => {
    try {
      const status = await checkSupabaseStatus();
      if (!status.configured) {
        res.status(400).json({ error: 'Supabase project URL and key are not configured.' });
        return;
      }
      if (!status.tablesReady) {
        res.status(400).json({
          error:
            'Supabase tables are not created yet. Copy and run the SQL schema in your Supabase SQL Editor first.',
        });
        return;
      }
      if (!status.hasSecretKey) {
        res.status(400).json({
          error:
            'Add SUPABASE_SECRET_KEY in Settings -> Secrets so the server can write database records to Supabase.',
        });
        return;
      }

      const localStore = await readLocalOrCloudUnionStore();
      await syncUnionStoreToSupabase(localStore);
      const updatedStatus = await checkSupabaseStatus();
      res.json({
        ok: true,
        message: 'Synced all union database tables to Supabase.',
        status: updatedStatus,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to sync database to Supabase.',
      });
    }
  });

  app.post('/api/admin/supabase/pull', requireAdminAuth, async (_req, res) => {
    try {
      const status = await checkSupabaseStatus();
      if (!status.configured || !status.tablesReady) {
        res.status(400).json({ error: 'Supabase tables are not ready yet.' });
        return;
      }
      const resData = await readUnionStoreFromSupabase({
        includePrivate: status.hasSecretKey,
      });
      if (!resData.hasMainRow || !resData.store) {
        res.json({
          ok: true,
          restored: false,
          message: 'No records found in Supabase yet. Click Push Website Data to seed your tables.',
        });
        return;
      }
      const localStore = await readLocalOrCloudUnionStore();
      const merged: UnionDataStore = {
        ...resData.store,
        draftSettings: status.hasSecretKey ? resData.store.draftSettings : localStore.draftSettings,
        messages: status.hasSecretKey ? resData.store.messages : localStore.messages,
      };
      await writeUnionStoreAtomic(merged);
      if (isCloudinaryConfigured()) {
        await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, merged).catch(
          () => undefined
        );
      }
      res.json({
        ok: true,
        restored: true,
        message: 'Pulled latest database records from Supabase.',
        status: await checkSupabaseStatus(),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to pull from Supabase.',
      });
    }
  });

  app.get('/api/admin/storage-status', requireAdminAuth, (_req, res) => {
    res.json({
      provider: 'cloudinary',
      configured: isCloudinaryConfigured(),
    });
  });

  app.post(
    '/api/admin/store/restore-from-cloud',
    requireAdminAuth,
    async (_req: Request, res: Response) => {
      try {
        const cfg = ensureCloudinaryConfigured();
        if (!cfg) {
          res.status(503).json({
            error:
              'Cloudinary cloud storage is not connected. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings → Secrets.',
          });
          return;
        }
        const cloudStore = await downloadPrivateJsonFromCloudinary<Partial<UnionDataStore>>(
          CLOUDINARY_STORE_PUBLIC_ID
        );
        if (!cloudStore) {
          res.json({
            ok: true,
            restored: false,
            message: 'No saved data backup was found on this Cloudinary account yet.',
          });
          return;
        }
        const normalized = normalizeUnionStore(cloudStore);
        await writeUnionStoreAtomic(normalized);
        res.json({
          ok: true,
          restored: true,
          message: 'Restored saved photos and texts from Cloudinary.',
        });
      } catch (err) {
        const detail = extractSafeCloudinaryError(err);
        res.status(502).json({
          error: detail ? formatCloudinaryGuidance(detail) : 'Failed to restore from Cloudinary.',
        });
      }
    }
  );

  app.get('/api/admin/store/export', requireAdminAuth, async (_req, res) => {
    try {
      const store = await readUnionStore();
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="union-data.json"');
      res.send(JSON.stringify(store, null, 2));
    } catch {
      res.status(500).json({ error: 'Failed to export union backup.' });
    }
  });

  app.post('/api/admin/store/import', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const cfg = ensureCloudinaryConfigured();
      if (!cfg) {
        res.status(503).json({
          error:
            'Cloudinary cloud storage is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings → Secrets.',
        });
        return;
      }

      const rawInput = req.body?.store && typeof req.body.store === 'object'
        ? (req.body.store as Partial<UnionDataStore>)
        : req.body?.migrateCurrentOnly
        ? await readUnionStore()
        : null;

      if (!rawInput) {
        res.status(400).json({ error: 'Provide a valid union-data JSON backup to import.' });
        return;
      }

      const nextStore = sanitizeImportedStore(rawInput);
      const { migratedCount, failedCount } = await migrateExternalCloudinaryImages(nextStore);

      await mutateUnionStore((store) => {
        store.settings = nextStore.settings;
        store.draftSettings = nextStore.draftSettings;
        store.committee = nextStore.committee;
        store.gallery = nextStore.gallery;
        store.events = nextStore.events;
        store.messages = nextStore.messages;
      });

      const markerFile = path.resolve(
        DATA_DIR,
        `.cloudinary-synced-${cfg.cloud_name.replace(/[^a-z0-9_-]/gi, '_')}`
      );
      await fs.promises.writeFile(markerFile, new Date().toISOString(), { mode: 0o600 });

      res.json({
        ok: true,
        migratedCount,
        failedCount,
      });
    } catch (err) {
      const detail = extractSafeCloudinaryError(err);
      res.status(502).json({
        error: detail ? formatCloudinaryGuidance(detail) : 'Failed to sync backup to Cloudinary.',
      });
    }
  });

  app.put('/api/admin/settings/:target', requireAdminAuth, async (req: Request, res: Response) => {
    const target = req.params.target;
    if (target !== 'main' && target !== 'draft') {
      res.status(400).json({ error: 'Invalid settings target.' });
      return;
    }
    try {
      const saved = await mutateUnionStore((store) => {
        const clean = sanitizeSiteSettings(req.body || {}, store.settings);
        if (target === 'main') {
          store.settings = clean;
          store.draftSettings = null;
        } else {
          store.draftSettings = clean;
        }
        return clean;
      });
      res.json(saved);
    } catch {
      res.status(500).json({ error: 'Failed to save site settings.' });
    }
  });

  // Committee CRUD
  app.post('/api/admin/committee', requireAdminAuth, async (req: Request, res: Response) => {
    const fullName = clampText(req.body?.fullName, 120);
    const position = clampText(req.body?.position, 100);
    if (!fullName || !position) {
      res.status(400).json({ error: 'Full name and position are required.' });
      return;
    }
    const now = new Date().toISOString();
    const record: CommitteeMember = {
      id: `cm-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      fullName,
      position,
      isPresident: Boolean(req.body?.isPresident),
      biography: clampText(req.body?.biography, 1500),
      photoUrl: sanitizeUrl(req.body?.photoUrl),
      socialLinks: sanitizeSocialLinks(req.body?.socialLinks),
      displayOrder: Math.max(0, Math.min(1000, Math.round(Number(req.body?.displayOrder) || 0))),
      isPublished: req.body?.isPublished !== false,
      createdAt: now,
      updatedAt: now,
    };
    await mutateUnionStore((store) => {
      store.committee.push(record);
    });
    res.status(201).json(record);
  });

  app.put('/api/admin/committee/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid committee member ID.' });
      return;
    }
    const fullName = clampText(req.body?.fullName, 120);
    const position = clampText(req.body?.position, 100);
    if (!fullName || !position) {
      res.status(400).json({ error: 'Full name and position are required.' });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const idx = store.committee.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      const next: CommitteeMember = {
        ...store.committee[idx],
        fullName,
        position,
        isPresident: Boolean(req.body?.isPresident),
        biography: clampText(req.body?.biography, 1500),
        photoUrl: sanitizeUrl(req.body?.photoUrl),
        socialLinks: sanitizeSocialLinks(req.body?.socialLinks),
        displayOrder: Math.max(0, Math.min(1000, Math.round(Number(req.body?.displayOrder) || 0))),
        isPublished: req.body?.isPublished !== false,
        updatedAt: new Date().toISOString(),
      };
      store.committee[idx] = next;
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Committee member not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/committee/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid committee member ID.' });
      return;
    }
    await mutateUnionStore((store) => {
      store.committee = store.committee.filter((c) => c.id !== id);
    });
    res.json({ deleted: true });
  });

  // Gallery CRUD
  app.post('/api/admin/gallery', requireAdminAuth, async (req: Request, res: Response) => {
    const title = clampText(req.body?.title, 140);
    const imageUrl = sanitizeUrl(req.body?.imageUrl);
    if (!title || !imageUrl) {
      res.status(400).json({ error: 'Title and image URL are required.' });
      return;
    }
    const record: GalleryImage = {
      id: `gal-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      title,
      category: clampText(req.body?.category, 80) || 'General',
      imageUrl,
      caption: clampText(req.body?.caption, 400),
      displayOrder: Math.max(0, Math.min(5000, Math.round(Number(req.body?.displayOrder) || 0))),
      isPublished: req.body?.isPublished !== false,
      createdAt: new Date().toISOString(),
    };
    await mutateUnionStore((store) => {
      store.gallery.push(record);
    });
    res.status(201).json(record);
  });

  app.put('/api/admin/gallery/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid gallery image ID.' });
      return;
    }
    const title = clampText(req.body?.title, 140);
    const imageUrl = sanitizeUrl(req.body?.imageUrl);
    if (!title || !imageUrl) {
      res.status(400).json({ error: 'Title and image URL are required.' });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const idx = store.gallery.findIndex((g) => g.id === id);
      if (idx === -1) return null;
      const next: GalleryImage = {
        ...store.gallery[idx],
        title,
        category: clampText(req.body?.category, 80) || 'General',
        imageUrl,
        caption: clampText(req.body?.caption, 400),
        displayOrder: Math.max(0, Math.min(5000, Math.round(Number(req.body?.displayOrder) || 0))),
        isPublished: req.body?.isPublished !== false,
      };
      store.gallery[idx] = next;
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Gallery image not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/gallery/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid gallery image ID.' });
      return;
    }
    await mutateUnionStore((store) => {
      store.gallery = store.gallery.filter((g) => g.id !== id);
    });
    res.json({ deleted: true });
  });

  // Events CRUD
  app.post('/api/admin/events', requireAdminAuth, async (req: Request, res: Response) => {
    const title = clampText(req.body?.title, 160);
    const eventDate = clampText(req.body?.eventDate, 10);
    if (!title || !isValidDateYMD(eventDate)) {
      res.status(400).json({ error: 'Valid event title and YYYY-MM-DD date are required.' });
      return;
    }
    const now = new Date().toISOString();
    const record: UnionEvent = {
      id: `ev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      title,
      eventDate,
      location: clampText(req.body?.location, 180),
      description: clampText(req.body?.description, 1500),
      posterUrl: sanitizeUrl(req.body?.posterUrl),
      status: req.body?.status === 'completed' ? 'completed' : 'upcoming',
      isPublished: req.body?.isPublished !== false,
      createdAt: now,
      updatedAt: now,
    };
    await mutateUnionStore((store) => {
      store.events.unshift(record);
    });
    res.status(201).json(record);
  });

  app.put('/api/admin/events/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid event ID.' });
      return;
    }
    const title = clampText(req.body?.title, 160);
    const eventDate = clampText(req.body?.eventDate, 10);
    if (!title || !isValidDateYMD(eventDate)) {
      res.status(400).json({ error: 'Valid event title and YYYY-MM-DD date are required.' });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const idx = store.events.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      const next: UnionEvent = {
        ...store.events[idx],
        title,
        eventDate,
        location: clampText(req.body?.location, 180),
        description: clampText(req.body?.description, 1500),
        posterUrl: sanitizeUrl(req.body?.posterUrl),
        status: req.body?.status === 'completed' ? 'completed' : 'upcoming',
        isPublished: req.body?.isPublished !== false,
        updatedAt: new Date().toISOString(),
      };
      store.events[idx] = next;
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/events/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid event ID.' });
      return;
    }
    await mutateUnionStore((store) => {
      store.events = store.events.filter((e) => e.id !== id);
    });
    res.json({ deleted: true });
  });

  // Messages
  app.patch('/api/admin/messages/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidId(id) || typeof req.body?.isRead !== 'boolean') {
      res.status(400).json({ error: 'Invalid message ID or read status.' });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const msg = store.messages.find((m) => m.id === id);
      if (!msg) return null;
      msg.isRead = req.body.isRead;
      return msg;
    });
    if (!updated) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/messages/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid message ID.' });
      return;
    }
    await mutateUnionStore((store) => {
      store.messages = store.messages.filter((m) => m.id !== id);
    });
    res.json({ deleted: true });
  });

  // Serve uploaded images safely
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      fallthrough: false,
    })
  );

  // Admin: Upload validated image (JPG, PNG, WebP) to Cloudinary
  app.post(
    '/api/upload',
    requireAdminAuth,
    upload.single('file'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const cfg = ensureCloudinaryConfigured();
        if (!cfg) {
          res.status(503).json({
            error:
              'Cloudinary cloud storage is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings → Secrets.',
          });
          return;
        }

        const folder = typeof req.body?.folder === 'string' ? req.body.folder.trim() : 'gallery';
        if (!ALLOWED_FOLDERS.has(folder)) {
          res.status(400).json({ error: 'Invalid upload category folder.' });
          return;
        }

        if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
          res.status(400).json({ error: 'No image file provided.' });
          return;
        }

        const ext = detectImageExtension(req.file.buffer);
        if (!ext) {
          res.status(400).json({
            error: 'Unsupported file content. Only valid JPG, PNG, and WebP images are accepted.',
          });
          return;
        }

        const mimeType = ext === 'jpg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : 'image/webp';
        const dataUri = `data:${mimeType};base64,${req.file.buffer.toString('base64')}`;
        const publicIdSlug = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
        const fullPublicId = `zaad-union/${folder}/${publicIdSlug}`;

        const cloudResult = await cloudinary.uploader.upload(dataUri, {
          ...cfg,
          resource_type: 'image',
          type: 'upload',
          public_id: fullPublicId,
          overwrite: true,
        });

        const finalExt = cloudResult.format || ext;
        res.status(201).json({
          url: cloudResult.secure_url,
          publicId: cloudResult.public_id,
          folder,
          filename: `${publicIdSlug}.${finalExt}`,
          size: cloudResult.bytes || req.file.buffer.length,
          storage: 'cloudinary',
        });
      } catch (err) {
        const detail = extractSafeCloudinaryError(err);
        const guidance = detail ? formatCloudinaryGuidance(detail) : '';
        res.status(502).json({
          error: guidance
            ? `Cloudinary upload failed: ${guidance}`
            : 'Failed to upload image to Cloudinary.',
        });
      }
    }
  );

  // Admin: List all uploaded Cloudinary media assets across categories
  app.get('/api/media', requireAdminAuth, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const cfg = ensureCloudinaryConfigured();
      if (!cfg) {
        res.json({ configured: false, items: [] });
        return;
      }

      const items: Array<{
        url: string;
        publicId: string;
        folder: string;
        filename: string;
        size: number;
        modifiedAt: string;
      }> = [];

      const result = (await cloudinary.api.resources({
        ...cfg,
        resource_type: 'image',
        type: 'upload',
        prefix: 'zaad-union/',
        max_results: 500,
      })) as {
        resources?: Array<{
          public_id?: string;
          secure_url?: string;
          format?: string;
          bytes?: number;
          created_at?: string;
        }>;
      };

      for (const r of result.resources || []) {
        const publicId = String(r.public_id || '');
        if (!ALLOWED_MEDIA_PUBLIC_ID_RE.test(publicId)) continue;
        const parts = publicId.split('/');
        const folder = parts[1] || 'gallery';
        const baseName = parts[2] || publicId;
        const ext = r.format ? `.${r.format}` : '';
        items.push({
          url: String(r.secure_url || ''),
          publicId,
          folder,
          filename: ext && !baseName.endsWith(ext) ? `${baseName}${ext}` : baseName,
          size: Number(r.bytes) || 0,
          modifiedAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
        });
      }

      items.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
      res.json({ configured: true, items });
    } catch (err) {
      const detail = extractSafeCloudinaryError(err);
      res.json({
        configured: false,
        error: detail
          ? formatCloudinaryGuidance(detail)
          : 'Unable to connect to Cloudinary with the current credentials.',
        items: [],
      });
    }
  });

  // Admin: Delete a Cloudinary media asset by query/body publicId
  app.delete('/api/media', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const cfg = ensureCloudinaryConfigured();
      if (!cfg) {
        res.status(503).json({ error: 'Cloudinary cloud storage is not configured.' });
        return;
      }
      const publicId =
        typeof req.query?.publicId === 'string'
          ? req.query.publicId.trim()
          : typeof req.body?.publicId === 'string'
          ? req.body.publicId.trim()
          : '';

      if (!ALLOWED_MEDIA_PUBLIC_ID_RE.test(publicId)) {
        res.status(400).json({ error: 'Invalid Cloudinary asset publicId.' });
        return;
      }

      await cloudinary.uploader.destroy(publicId, {
        ...cfg,
        resource_type: 'image',
        invalidate: true,
      });
      res.json({ deleted: true, publicId });
    } catch (err) {
      const detail = extractSafeCloudinaryError(err);
      res.status(502).json({
        error: detail
          ? `Cloudinary delete failed: ${detail}`
          : 'Failed to delete Cloudinary asset.',
      });
    }
  });

  // Admin: Delete media asset by folder/filename (Cloudinary + any local fallback cleanup)
  app.delete(
    '/api/media/:folder/:filename',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const folder = String(req.params.folder || '');
        const filename = String(req.params.filename || '');

        if (!ALLOWED_FOLDERS.has(folder) || !/^[a-zA-Z0-9_.-]+\.(jpg|png|webp)$/.test(filename)) {
          res.status(400).json({ error: 'Invalid folder or filename.' });
          return;
        }

        const slug = filename.replace(/\.(jpg|png|webp)$/, '');
        const publicId = `zaad-union/${folder}/${slug}`;
        const cfg = ensureCloudinaryConfigured();
        if (cfg && ALLOWED_MEDIA_PUBLIC_ID_RE.test(publicId)) {
          await cloudinary.uploader
            .destroy(publicId, { ...cfg, resource_type: 'image', invalidate: true })
            .catch(() => undefined);
        }

        const targetPath = path.resolve(UPLOADS_DIR, folder, filename);
        if (targetPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
          await fs.promises.unlink(targetPath);
        }
        res.json({ deleted: true });
      } catch {
        res.status(500).json({ error: 'Failed to delete media file.' });
      }
    }
  );

  // Multer & API error handler
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });

  return app;
}

async function startServer() {
  const app = await createExpressApp();
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vitePkg = ['v', 'i', 't', 'e'].join('');
    const { createServer: createViteServer } = (await import(
      /* @vite-ignore */ vitePkg
    )) as typeof import('vite');
    const appHost = (() => {
      try {
        return process.env.APP_URL ? new URL(process.env.APP_URL).hostname : '';
      } catch {
        return '';
      }
    })();
    const allowedHosts = Array.from(
      new Set(['.run.app', 'localhost', '127.0.0.1', ...(appHost ? [appHost] : [])])
    );
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ZAAD Students Union server running on http://0.0.0.0:${PORT}`);
    void syncSeedToNewCloudinaryOnStartup();
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  });
}
