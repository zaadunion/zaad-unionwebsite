// server.ts
import express from "express";
import http from "http";
import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import dotenv from "dotenv";
import { v2 as cloudinary } from "cloudinary";

// src/lib/defaults.ts
var DEFAULT_SECTION_ORDER = [
  "hero",
  "achievements",
  "about",
  "committee",
  "leaders",
  "events",
  "gallery",
  "contact"
];
var DEFAULT_SECTION_VISIBILITY = {
  hero: true,
  achievements: true,
  about: true,
  committee: true,
  leaders: true,
  events: true,
  gallery: true,
  contact: true
};
var DEFAULT_SITE_SETTINGS = {
  unionName: "ZAAD Students Union",
  tagline: "Zeal for Academic Advancement of Da'wa",
  heroDescription: "An official student union under SA'ADA at Islamic Da'wa Academy, advancing scholarly rigor, purposeful da'wa, literary culture, and student welfare across every wing.",
  heroBadgeTitle: "Islamic Da'wa Academy",
  heroBadgeSubtitle: "Union under SA'ADA",
  heroBgImage: "/assets/aistudio/ZAAD_UNIONingrutaion_36fd60a2.png",
  logoUrl: "",
  aboutHistory: "Established under SA'ADA at Islamic Da'wa Academy, ZAAD (Zeal for Academic Advancement of Da'wa) unites students in cultivating academic depth, constructive dialogue, and dedicated service.",
  aboutVision: "To nurture principled scholars and thoughtful leaders at Islamic Da'wa Academy who advance knowledge, character, and purposeful da'wa.",
  aboutMission: "To foster scholarly inquiry, organize impactful academic and cultural forums under SA'ADA, and support every student's intellectual and spiritual growth.",
  aboutValues: "Sincerity, Academic Excellence, Scholarly Brotherhood, Service, and Integrity.",
  aboutImage: "/src/assets/images/about_union_collab_1795580680023.jpg",
  contactEmail: "contact@zaad-saada.org",
  institutionInfo: "SA'ADA \xB7 Islamic Da'wa Academy",
  socialLinks: {
    instagram: "",
    twitter: "",
    linkedin: "",
    youtube: ""
  },
  sectionOrder: DEFAULT_SECTION_ORDER,
  sectionVisibility: DEFAULT_SECTION_VISIBILITY
};
var DEFAULT_ACHIEVEMENTS = [
  {
    id: "ach-1",
    metricValue: "100%",
    title: "Student Representation",
    description: "Active representation across all classes and wings under SA'ADA.",
    category: "Governance",
    displayOrder: 1,
    isPublished: true
  },
  {
    id: "ach-2",
    metricValue: "12+",
    title: "Academic Circles",
    description: "Study circles, research seminars, and scholarly mentorship sessions.",
    category: "Academics",
    displayOrder: 2,
    isPublished: true
  },
  {
    id: "ach-3",
    metricValue: "08+",
    title: "Da'wa & Literary Programs",
    description: "Oratory platforms, literary showcases, and community outreach drives.",
    category: "Da'wa & Culture",
    displayOrder: 3,
    isPublished: true
  },
  {
    id: "ach-4",
    metricValue: "24/7",
    title: "Student Welfare Desk",
    description: "Dedicated peer support connecting academy students with union leadership.",
    category: "Welfare",
    displayOrder: 4,
    isPublished: true
  }
];
var DEFAULT_COMMITTEE = [
  {
    id: "cm-president",
    fullName: "Union President",
    position: "President",
    isPresident: true,
    biography: "Presides over the ZAAD executive council under SA'ADA and represents the student body across academic and institutional forums at Islamic Da'wa Academy.",
    photoUrl: "/assets/aistudio/WhatsApp_Image_2026-11-24_at_11.03.51_AM__1__55dc6938.jpeg",
    socialLinks: {},
    displayOrder: 1,
    isPublished: true
  },
  {
    id: "cm-vp",
    fullName: "Vice President",
    position: "Vice President",
    isPresident: false,
    biography: "Supports executive governance, coordinates inter-wing academic initiatives, and oversees student welfare programs across the academy.",
    photoUrl: "",
    socialLinks: {},
    displayOrder: 2,
    isPublished: true
  },
  {
    id: "cm-gs",
    fullName: "General Secretary",
    position: "General Secretary",
    isPresident: false,
    biography: "Coordinates ZAAD administration, official records, council agendas, and collaboration with SA'ADA leadership.",
    photoUrl: "",
    socialLinks: {},
    displayOrder: 3,
    isPublished: true
  },
  {
    id: "cm-js",
    fullName: "Joint Secretary",
    position: "Joint Secretary",
    isPresident: false,
    biography: "Facilitates program logistics, student communications, and outreach across class representatives at Islamic Da'wa Academy.",
    photoUrl: "",
    socialLinks: {},
    displayOrder: 4,
    isPublished: true
  },
  {
    id: "cm-treasurer",
    fullName: "Treasurer",
    position: "Treasurer",
    isPresident: false,
    biography: "Manages union allocations, program budgets, and transparent financial stewardship for all ZAAD activities.",
    photoUrl: "",
    socialLinks: {},
    displayOrder: 5,
    isPublished: true
  }
];
var DEFAULT_LEADERS = [
  {
    id: "leader-1",
    fullName: "Academic Wing Convener",
    position: "Academic Secretary",
    departmentClass: "Academic Wing \xB7 Islamic Da'wa Academy",
    description: "Coordinates study circles, scholarly workshops, and academic mentorship for students.",
    photoUrl: "",
    socialLinks: {},
    displayOrder: 1,
    isPublished: true
  },
  {
    id: "leader-2",
    fullName: "Da'wa & Literary Convener",
    position: "Da'wa & Literary Secretary",
    departmentClass: "Da'wa Wing \xB7 SA'ADA",
    description: "Organizes oratory forums, Islamic discourse sessions, and literary publications.",
    photoUrl: "",
    socialLinks: {},
    displayOrder: 2,
    isPublished: true
  },
  {
    id: "leader-3",
    fullName: "Cultural & Welfare Lead",
    position: "Welfare & Cultural Coordinator",
    departmentClass: "Campus Life \xB7 Islamic Da'wa Academy",
    description: "Leads student welfare initiatives, campus programs, and community engagement.",
    photoUrl: "",
    socialLinks: {},
    displayOrder: 3,
    isPublished: true
  }
];
var DEFAULT_EVENTS = [
  {
    id: "event-1",
    title: "ZAAD Annual Academic & Da'wa Summit",
    eventDate: "2026-12-10",
    location: "Main Auditorium, Islamic Da'wa Academy",
    description: "Flagship gathering under SA'ADA uniting student leaders, faculty mentors, and academic coordinators to chart the term's scholarly roadmap.",
    posterUrl: "/src/assets/images/event_leadership_summit_1795580680114.jpg",
    status: "upcoming",
    isPublished: true
  },
  {
    id: "event-2",
    title: "ZAAD Union Inauguration Ceremony",
    eventDate: "2026-10-15",
    location: "Academy Conference Hall",
    description: "Formal induction of the ZAAD executive committee under SA'ADA at Islamic Da'wa Academy.",
    posterUrl: "/src/assets/images/about_union_collab_1795580680023.jpg",
    status: "completed",
    isPublished: true
  }
];
var DEFAULT_GALLERY = [
  {
    id: "gal-1",
    title: "Islamic Da'wa Academy Pavilion",
    category: "Campus",
    imageUrl: "/src/assets/images/hero_union_campus_1795580680577.jpg",
    caption: "Academy grounds and collaborative student learning spaces.",
    displayOrder: 1,
    isPublished: true
  },
  {
    id: "gal-2",
    title: "ZAAD Executive Council Session",
    category: "Meetings",
    imageUrl: "/src/assets/images/about_union_collab_1795580680023.jpg",
    caption: "Committee strategy and planning session under SA'ADA.",
    displayOrder: 2,
    isPublished: true
  },
  {
    id: "gal-3",
    title: "ZAAD Inauguration Emblem",
    category: "Events",
    imageUrl: "/src/assets/images/event_leadership_summit_1795580680114.jpg",
    caption: "Official visual highlight for ZAAD Students Union under SA'ADA.",
    displayOrder: 3,
    isPublished: true
  }
];

// src/lib/validation.ts
function sanitizeUrl(url) {
  if (!url) return "";
  const trimmed = url.trim().slice(0, 500);
  if (trimmed === "") return "";
  if (trimmed.startsWith("/") || trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return "";
}
function sanitizeSocialLinks(links) {
  return {
    instagram: sanitizeUrl(links?.instagram).slice(0, 300),
    twitter: sanitizeUrl(links?.twitter).slice(0, 300),
    linkedin: sanitizeUrl(links?.linkedin).slice(0, 300),
    youtube: sanitizeUrl(links?.youtube).slice(0, 300)
  };
}
function clampText(val, maxLen) {
  return (val || "").trim().slice(0, maxLen);
}
function isValidEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) && email.trim().length <= 160;
}
function isValidDateYMD(dateStr) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim());
}

// server.ts
dotenv.config();
var PORT = Number(process.env.PORT) || 3e3;
function resolveWritableDir(preferred, fallbackName) {
  try {
    fs.mkdirSync(preferred, { recursive: true });
    return preferred;
  } catch {
    const tmp = path.resolve(os.tmpdir(), "zaad-union", fallbackName);
    fs.mkdirSync(tmp, { recursive: true });
    return tmp;
  }
}
var UPLOADS_DIR = resolveWritableDir(path.resolve(process.cwd(), "uploads"), "uploads");
var DATA_DIR = resolveWritableDir(path.resolve(process.cwd(), "data"), "data");
var PASSCODE_FILE = path.resolve(DATA_DIR, "admin-passcode.json");
var UNION_DATA_FILE = path.resolve(DATA_DIR, "union-data.json");
var ATTACHMENT_SEED_FILE = path.resolve(
  process.cwd(),
  "public",
  "assets",
  "aistudio",
  "union-data_e08ceb1a.json"
);
var CLOUDINARY_STORE_PUBLIC_ID = "zaad-union/store/union-data.json";
var CLOUDINARY_PASSCODE_PUBLIC_ID = "zaad-union/store/admin-passcode.json";
var ALLOWED_MEDIA_PUBLIC_ID_RE = /^zaad-union\/(branding|hero|about|committee|leaders|gallery|events)\/[a-zA-Z0-9_-]{1,128}$/;
var SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString("hex");
var SESSION_TTL_MS = 8 * 60 * 60 * 1e3;
var ALLOWED_FOLDERS = /* @__PURE__ */ new Set([
  "branding",
  "hero",
  "about",
  "committee",
  "leaders",
  "gallery",
  "events"
]);
var VALID_SECTIONS = new Set(DEFAULT_SECTION_ORDER);
for (const folder of ALLOWED_FOLDERS) {
  try {
    fs.mkdirSync(path.join(UPLOADS_DIR, folder), { recursive: true });
  } catch {
  }
}
function cleanSecretValue(raw, expectedPrefix) {
  if (!raw) return "";
  let val = raw.trim();
  if (expectedPrefix && val.startsWith(`${expectedPrefix}=`)) {
    val = val.slice(expectedPrefix.length + 1).trim();
  }
  if (val.startsWith('"') && val.endsWith('"') && val.length >= 2 || val.startsWith("'") && val.endsWith("'") && val.length >= 2) {
    val = val.slice(1, -1).trim();
  }
  return val;
}
function getCloudinaryCredentials() {
  let cloudName = cleanSecretValue(process.env.CLOUDINARY_CLOUD_NAME, "CLOUDINARY_CLOUD_NAME");
  let apiKey = cleanSecretValue(process.env.CLOUDINARY_API_KEY, "CLOUDINARY_API_KEY");
  let apiSecret = cleanSecretValue(process.env.CLOUDINARY_API_SECRET, "CLOUDINARY_API_SECRET");
  const parseCloudinaryUri = (uri) => {
    try {
      const parsed = new URL(uri);
      if (!cloudName || cloudName.toLowerCase().startsWith("cloudinary://")) {
        if (parsed.hostname) cloudName = parsed.hostname;
      }
      if (!apiKey && parsed.username) apiKey = decodeURIComponent(parsed.username);
      if (!apiSecret && parsed.password) apiSecret = decodeURIComponent(parsed.password);
    } catch {
    }
  };
  if (cloudName.toLowerCase().startsWith("cloudinary://")) {
    parseCloudinaryUri(cloudName);
  } else if (/^https?:\/\/res\.cloudinary\.com\//i.test(cloudName)) {
    try {
      const parsed = new URL(cloudName);
      const firstSeg = parsed.pathname.split("/").filter(Boolean)[0];
      if (firstSeg) cloudName = firstSeg;
    } catch {
    }
  }
  const rawUrl = cleanSecretValue(process.env.CLOUDINARY_URL, "CLOUDINARY_URL");
  if ((!cloudName || !apiKey || !apiSecret) && rawUrl.toLowerCase().startsWith("cloudinary://")) {
    parseCloudinaryUri(rawUrl);
  }
  if (cloudName && !/\s/.test(cloudName)) {
    cloudName = cloudName.toLowerCase();
  }
  return { cloudName, apiKey, apiSecret };
}
function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  return Boolean(cloudName && apiKey && apiSecret);
}
function ensureCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) return null;
  const cfg = {
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
  };
  cloudinary.config(cfg);
  return cfg;
}
function extractSafeCloudinaryError(err) {
  let msg = "";
  if (err instanceof Error) {
    msg = err.message;
  } else if (err && typeof err === "object") {
    const obj = err;
    if (typeof obj.message === "string") msg = obj.message;
    else if (obj.error && typeof obj.error.message === "string") msg = obj.error.message;
  }
  if (!msg) return "";
  const { apiKey, apiSecret } = getCloudinaryCredentials();
  let safe = msg;
  if (apiSecret) safe = safe.split(apiSecret).join("[redacted]");
  if (apiKey) safe = safe.split(apiKey).join("[redacted]");
  return safe.slice(0, 240);
}
function formatCloudinaryGuidance(detail) {
  const lower = detail.toLowerCase();
  if (lower.includes("cloud_name mismatch")) {
    return 'CLOUDINARY_CLOUD_NAME does not match your CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. Open Cloudinary Console \u2192 Programmable Media \u2192 API Keys and copy the exact Cloud Name (for example, "dxxxxxxxx", not your display name) into Settings \u2192 Secrets.';
  }
  if (lower.includes("invalid signature") || lower.includes("unknown api_key")) {
    return "Cloudinary API credentials were rejected. Double-check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings \u2192 Secrets.";
  }
  return detail;
}
async function uploadPrivateJsonToCloudinary(publicId, data) {
  const cfg = ensureCloudinaryConfigured();
  if (!cfg) return;
  const payload = Buffer.from(JSON.stringify(data, null, 2), "utf-8");
  const dataUri = `data:application/json;base64,${payload.toString("base64")}`;
  await cloudinary.uploader.upload(dataUri, {
    ...cfg,
    resource_type: "raw",
    type: "private",
    public_id: publicId,
    overwrite: true,
    invalidate: true
  });
}
async function downloadPrivateJsonFromCloudinary(publicId) {
  const cfg = ensureCloudinaryConfigured();
  if (!cfg) return null;
  try {
    const signedUrl = cloudinary.utils.private_download_url(publicId, "", {
      ...cfg,
      resource_type: "raw",
      type: "private",
      expires_at: Math.floor(Date.now() / 1e3) + 120
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6e3);
    try {
      const res = await fetch(signedUrl, { signal: controller.signal });
      if (!res.ok) return null;
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}
function getEnvPasscode() {
  return (process.env.ADMIN_PANEL_PASSWORD || "").trim();
}
function readStoredPasscode() {
  if (!fs.existsSync(PASSCODE_FILE)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(PASSCODE_FILE, "utf-8"));
    if (typeof raw.salt === "string" && typeof raw.hash === "string" && raw.salt && raw.hash) {
      return {
        salt: raw.salt,
        hash: raw.hash,
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : ""
      };
    }
  } catch {
    return null;
  }
  return null;
}
var passcodeHydrationPromise = null;
async function ensurePasscodeHydrated() {
  if (fs.existsSync(PASSCODE_FILE) || !isCloudinaryConfigured()) return;
  if (!passcodeHydrationPromise) {
    passcodeHydrationPromise = (async () => {
      const remote = await downloadPrivateJsonFromCloudinary(
        CLOUDINARY_PASSCODE_PUBLIC_ID
      );
      if (remote && typeof remote.salt === "string" && typeof remote.hash === "string" && remote.salt && remote.hash && !fs.existsSync(PASSCODE_FILE)) {
        const record = {
          salt: remote.salt,
          hash: remote.hash,
          updatedAt: typeof remote.updatedAt === "string" ? remote.updatedAt : (/* @__PURE__ */ new Date()).toISOString()
        };
        await fs.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
          mode: 384
        });
      }
    })().finally(() => {
      passcodeHydrationPromise = null;
    });
  }
  await passcodeHydrationPromise;
}
function verifyPasswordMatches(candidate) {
  const envPass = getEnvPasscode();
  if (envPass) {
    const a = crypto.createHash("sha256").update(candidate).digest();
    const b = crypto.createHash("sha256").update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const stored = readStoredPasscode();
  if (!stored) return false;
  const derived = crypto.scryptSync(candidate, stored.salt, 64);
  const expected = Buffer.from(stored.hash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
function createAdminSessionToken(subject) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: subject,
      role: "admin",
      exp: Date.now() + SESSION_TTL_MS
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `zaad.${payload}.${sig}`;
}
function verifyAdminSessionToken(token) {
  if (!token.startsWith("zaad.") && !token.startsWith("saath.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (typeof decoded.exp !== "number" || decoded.exp <= Date.now()) return null;
    return { sub: decoded.sub || "admin" };
  } catch {
    return null;
  }
}
var loginAttempts = /* @__PURE__ */ new Map();
function checkRateLimit(ip) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || rec.resetAt <= now) return true;
  return rec.count < 10;
}
function recordFailedAttempt(ip) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || rec.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1e3 });
  } else {
    rec.count += 1;
  }
}
function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing bearer authentication token." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const session = verifyAdminSessionToken(token);
  if (!session) {
    res.status(401).json({ error: "Invalid or expired admin session. Please log in again." });
    return;
  }
  req.adminUid = session.sub;
  next();
}
function createInitialUnionStore() {
  return {
    settings: { ...DEFAULT_SITE_SETTINGS, updatedAt: (/* @__PURE__ */ new Date()).toISOString() },
    draftSettings: null,
    committee: DEFAULT_COMMITTEE.map((c) => ({ ...c })),
    leaders: DEFAULT_LEADERS.map((l) => ({ ...l })),
    gallery: DEFAULT_GALLERY.map((g) => ({ ...g })),
    events: DEFAULT_EVENTS.map((e) => ({ ...e })),
    achievements: DEFAULT_ACHIEVEMENTS.map((a) => ({ ...a })),
    messages: []
  };
}
function stripDeprecatedSettingsFields(rawSettings) {
  const { contactPhone: _removed, ...rest } = rawSettings;
  return rest;
}
function normalizeUnionStore(raw) {
  const cleanSettings = raw.settings ? stripDeprecatedSettingsFields(raw.settings) : null;
  const cleanDraft = raw.draftSettings ? stripDeprecatedSettingsFields(
    raw.draftSettings
  ) : null;
  return {
    settings: cleanSettings ? { ...DEFAULT_SITE_SETTINGS, ...cleanSettings } : { ...DEFAULT_SITE_SETTINGS },
    draftSettings: cleanDraft ? { ...DEFAULT_SITE_SETTINGS, ...cleanDraft } : null,
    committee: Array.isArray(raw.committee) ? raw.committee : DEFAULT_COMMITTEE,
    leaders: Array.isArray(raw.leaders) ? raw.leaders : DEFAULT_LEADERS,
    gallery: Array.isArray(raw.gallery) ? raw.gallery : DEFAULT_GALLERY,
    events: Array.isArray(raw.events) ? raw.events : DEFAULT_EVENTS,
    achievements: Array.isArray(raw.achievements) ? raw.achievements : DEFAULT_ACHIEVEMENTS,
    messages: Array.isArray(raw.messages) ? raw.messages : []
  };
}
function sanitizeImportedStore(raw) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const baseSettings = sanitizeSiteSettings(
    raw.settings || {},
    DEFAULT_SITE_SETTINGS
  );
  if (typeof raw.settings?.updatedAt === "string" && raw.settings.updatedAt) {
    baseSettings.updatedAt = raw.settings.updatedAt;
  }
  const draftSettings = raw.draftSettings && typeof raw.draftSettings === "object" ? sanitizeSiteSettings(raw.draftSettings, baseSettings) : null;
  const committee = Array.isArray(raw.committee) ? raw.committee.filter((c) => c && typeof c === "object").slice(0, 100).map((c, idx) => {
    const fullName = clampText(c.fullName, 120);
    const position = clampText(c.position, 100);
    const rawId = typeof c.id === "string" && isValidId(c.id) ? c.id : `cm-${idx + 1}`;
    return {
      id: rawId,
      fullName: fullName || "Committee Member",
      position: position || "Member",
      isPresident: Boolean(c.isPresident),
      biography: clampText(c.biography, 1500),
      photoUrl: sanitizeUrl(c.photoUrl),
      socialLinks: sanitizeSocialLinks(c.socialLinks),
      displayOrder: Math.max(0, Math.min(1e3, Math.round(Number(c.displayOrder) || 0))),
      isPublished: c.isPublished !== false,
      createdAt: typeof c.createdAt === "string" && c.createdAt ? c.createdAt : now,
      updatedAt: typeof c.updatedAt === "string" && c.updatedAt ? c.updatedAt : now
    };
  }) : DEFAULT_COMMITTEE.map((c) => ({ ...c }));
  const leaders = Array.isArray(raw.leaders) ? raw.leaders.filter((l) => l && typeof l === "object").slice(0, 200).map((l, idx) => ({
    id: typeof l.id === "string" && isValidId(l.id) ? l.id : `leader-${idx + 1}`,
    fullName: clampText(l.fullName, 120) || "Union Leader",
    position: clampText(l.position, 100) || "Representative",
    departmentClass: clampText(l.departmentClass, 120),
    description: clampText(l.description, 800),
    photoUrl: sanitizeUrl(l.photoUrl),
    socialLinks: sanitizeSocialLinks(l.socialLinks),
    displayOrder: Math.max(0, Math.min(5e3, Math.round(Number(l.displayOrder) || 0))),
    isPublished: l.isPublished !== false,
    createdAt: typeof l.createdAt === "string" && l.createdAt ? l.createdAt : now,
    updatedAt: typeof l.updatedAt === "string" && l.updatedAt ? l.updatedAt : now
  })) : DEFAULT_LEADERS.map((l) => ({ ...l }));
  const gallery = Array.isArray(raw.gallery) ? raw.gallery.filter((g) => g && typeof g === "object").slice(0, 300).map((g, idx) => ({
    id: typeof g.id === "string" && isValidId(g.id) ? g.id : `gal-${idx + 1}`,
    title: clampText(g.title, 140) || "Union Photo",
    category: clampText(g.category, 80) || "General",
    imageUrl: sanitizeUrl(g.imageUrl),
    caption: clampText(g.caption, 400),
    displayOrder: Math.max(0, Math.min(5e3, Math.round(Number(g.displayOrder) || 0))),
    isPublished: g.isPublished !== false,
    createdAt: typeof g.createdAt === "string" && g.createdAt ? g.createdAt : now
  })).filter((g) => Boolean(g.imageUrl)) : DEFAULT_GALLERY.map((g) => ({ ...g }));
  const events = Array.isArray(raw.events) ? raw.events.filter((e) => e && typeof e === "object").slice(0, 200).map((e, idx) => ({
    id: typeof e.id === "string" && isValidId(e.id) ? e.id : `event-${idx + 1}`,
    title: clampText(e.title, 160) || "Union Event",
    eventDate: isValidDateYMD(String(e.eventDate || "")) ? String(e.eventDate) : now.slice(0, 10),
    location: clampText(e.location, 180),
    description: clampText(e.description, 1500),
    posterUrl: sanitizeUrl(e.posterUrl),
    status: e.status === "completed" ? "completed" : "upcoming",
    isPublished: e.isPublished !== false,
    createdAt: typeof e.createdAt === "string" && e.createdAt ? e.createdAt : now,
    updatedAt: typeof e.updatedAt === "string" && e.updatedAt ? e.updatedAt : now
  })) : DEFAULT_EVENTS.map((e) => ({ ...e }));
  const achievements = Array.isArray(raw.achievements) ? raw.achievements.filter((a) => a && typeof a === "object").slice(0, 100).map((a, idx) => ({
    id: typeof a.id === "string" && isValidId(a.id) ? a.id : `ach-${idx + 1}`,
    metricValue: clampText(a.metricValue, 24) || "1",
    title: clampText(a.title, 120) || "Milestone",
    description: clampText(a.description, 400),
    category: clampText(a.category, 60) || "Milestone",
    displayOrder: Math.max(0, Math.min(500, Math.round(Number(a.displayOrder) || 0))),
    isPublished: a.isPublished !== false,
    createdAt: typeof a.createdAt === "string" && a.createdAt ? a.createdAt : now
  })) : DEFAULT_ACHIEVEMENTS.map((a) => ({ ...a }));
  const messages = Array.isArray(raw.messages) ? raw.messages.filter((m) => m && typeof m === "object").slice(0, 500).map((m, idx) => ({
    id: typeof m.id === "string" && isValidId(m.id) ? m.id : `msg-${idx + 1}`,
    senderName: clampText(m.senderName, 120),
    senderEmail: clampText(m.senderEmail, 160),
    subject: clampText(m.subject, 180),
    message: clampText(m.message, 2500),
    isRead: Boolean(m.isRead),
    createdAt: typeof m.createdAt === "string" && m.createdAt ? m.createdAt : now
  })).filter((m) => Boolean(m.senderName && m.message)) : [];
  return {
    settings: baseSettings,
    draftSettings,
    committee,
    leaders,
    gallery,
    events,
    achievements,
    messages
  };
}
var REMOTE_CLOUDINARY_IMAGE_RE = /^https:\/\/res\.cloudinary\.com\/([a-z0-9_-]+)\/image\/upload\//i;
async function migrateExternalCloudinaryImages(store) {
  const cfg = ensureCloudinaryConfigured();
  if (!cfg) return { migratedCount: 0, failedCount: 0 };
  const targetCloud = cfg.cloud_name.toLowerCase();
  const cache = /* @__PURE__ */ new Map();
  let migratedCount = 0;
  let failedCount = 0;
  const migrateUrl = async (rawUrl, folder) => {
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
        resource_type: "image",
        type: "upload",
        public_id: `zaad-union/${folder}/${publicIdSlug}`,
        overwrite: true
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
  store.settings.heroBgImage = await migrateUrl(store.settings.heroBgImage, "hero");
  store.settings.logoUrl = await migrateUrl(store.settings.logoUrl, "branding");
  store.settings.aboutImage = await migrateUrl(store.settings.aboutImage, "about");
  if (store.draftSettings) {
    store.draftSettings.heroBgImage = await migrateUrl(store.draftSettings.heroBgImage, "hero");
    store.draftSettings.logoUrl = await migrateUrl(store.draftSettings.logoUrl, "branding");
    store.draftSettings.aboutImage = await migrateUrl(store.draftSettings.aboutImage, "about");
  }
  for (const item of store.committee) {
    item.photoUrl = await migrateUrl(item.photoUrl, "committee");
  }
  for (const item of store.leaders) {
    item.photoUrl = await migrateUrl(item.photoUrl, "leaders");
  }
  for (const item of store.gallery) {
    item.imageUrl = await migrateUrl(item.imageUrl, "gallery");
  }
  for (const item of store.events) {
    item.posterUrl = await migrateUrl(item.posterUrl, "events");
  }
  return { migratedCount, failedCount };
}
var storeQueue = Promise.resolve();
var storeHydrationPromise = null;
async function writeUnionStoreAtomic(data) {
  const tmpPath = `${UNION_DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2), { mode: 384 });
  await fs.promises.rename(tmpPath, UNION_DATA_FILE);
}
async function loadSeedStoreFromAttachmentOrLocal() {
  for (const filePath of [ATTACHMENT_SEED_FILE, UNION_DATA_FILE]) {
    if (!fs.existsSync(filePath)) continue;
    try {
      const raw = JSON.parse(
        await fs.promises.readFile(filePath, "utf-8")
      );
      return sanitizeImportedStore(raw);
    } catch {
      continue;
    }
  }
  return null;
}
async function syncSeedToNewCloudinaryOnStartup() {
  const cfg = ensureCloudinaryConfigured();
  if (!cfg) return;
  const markerFile = path.resolve(
    DATA_DIR,
    `.cloudinary-synced-${cfg.cloud_name.replace(/[^a-z0-9_-]/gi, "_")}`
  );
  if (fs.existsSync(markerFile)) return;
  try {
    const cloudStore = await downloadPrivateJsonFromCloudinary(
      CLOUDINARY_STORE_PUBLIC_ID
    );
    if (!cloudStore) {
      const sourceStore = await loadSeedStoreFromAttachmentOrLocal() || createInitialUnionStore();
      const { migratedCount: migratedCount2 } = await migrateExternalCloudinaryImages(sourceStore);
      await writeUnionStoreAtomic(sourceStore);
      await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, sourceStore);
      await fs.promises.writeFile(markerFile, (/* @__PURE__ */ new Date()).toISOString(), { mode: 384 });
      console.log(
        `Synced store to Cloudinary cloud "${cfg.cloud_name}" (migrated ${migratedCount2} image(s)).`
      );
      return;
    }
    const normalized = sanitizeImportedStore(cloudStore);
    const { migratedCount } = await migrateExternalCloudinaryImages(normalized);
    if (migratedCount > 0) {
      await writeUnionStoreAtomic(normalized);
      await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, normalized);
      console.log(
        `Migrated ${migratedCount} external image(s) to Cloudinary cloud "${cfg.cloud_name}".`
      );
    }
    await fs.promises.writeFile(markerFile, (/* @__PURE__ */ new Date()).toISOString(), { mode: 384 });
  } catch (err) {
    const detail = extractSafeCloudinaryError(err);
    if (detail) console.warn("Cloudinary startup sync skipped:", detail);
  }
}
async function readUnionStore() {
  if (!fs.existsSync(UNION_DATA_FILE)) {
    if (!storeHydrationPromise) {
      storeHydrationPromise = (async () => {
        const cloudStore = await downloadPrivateJsonFromCloudinary(
          CLOUDINARY_STORE_PUBLIC_ID
        );
        if (cloudStore) {
          const normalized = normalizeUnionStore(cloudStore);
          await writeUnionStoreAtomic(normalized);
          return normalized;
        }
        const initial = await loadSeedStoreFromAttachmentOrLocal() || createInitialUnionStore();
        await migrateExternalCloudinaryImages(initial).catch(() => void 0);
        await writeUnionStoreAtomic(initial);
        await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, initial).catch(
          () => void 0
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
      await fs.promises.readFile(UNION_DATA_FILE, "utf-8")
    );
    return normalizeUnionStore(raw);
  } catch {
    return createInitialUnionStore();
  }
}
function mutateUnionStore(fn) {
  const run = storeQueue.then(async () => {
    const store = await readUnionStore();
    const result = await fn(store);
    await writeUnionStoreAtomic(store);
    if (isCloudinaryConfigured()) {
      await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, store).catch((err) => {
        const detail = extractSafeCloudinaryError(err);
        if (detail) console.warn("Cloudinary store backup skipped:", detail);
      });
    }
    return result;
  });
  storeQueue = run.catch(() => void 0);
  return run;
}
function isValidId(id) {
  return typeof id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}
function sanitizeSiteSettings(input, fallback) {
  const orderInput = Array.isArray(input.sectionOrder) ? input.sectionOrder : fallback.sectionOrder;
  const cleanOrder = orderInput.filter((k) => VALID_SECTIONS.has(k)).slice(0, 8);
  for (const key of DEFAULT_SECTION_ORDER) {
    if (!cleanOrder.includes(key)) cleanOrder.push(key);
  }
  const visInput = input.sectionVisibility && typeof input.sectionVisibility === "object" ? input.sectionVisibility : fallback.sectionVisibility;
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
      achievements: visInput.achievements !== false,
      about: visInput.about !== false,
      committee: visInput.committee !== false,
      leaders: visInput.leaders !== false,
      events: visInput.events !== false,
      gallery: visInput.gallery !== false,
      contact: visInput.contact !== false
    },
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function detectImageExtension(buffer) {
  if (buffer.length < 12) return null;
  if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) {
    return "jpg";
  }
  if (buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71 && buffer[4] === 13 && buffer[5] === 10 && buffer[6] === 26 && buffer[7] === 10) {
    return "png";
  }
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return "webp";
  }
  return null;
}
var upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
});
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.get("/api/union/public", async (_req, res) => {
    try {
      const store = await readUnionStore();
      const committee = store.committee.filter((c) => c.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const leaders = store.leaders.filter((l) => l.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const gallery = store.gallery.filter((g) => g.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const achievements = store.achievements.filter((a) => a.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const events = store.events.filter((e) => e.isPublished).sort((a, b) => (b.eventDate || "").localeCompare(a.eventDate || ""));
      res.json({
        settings: store.settings,
        committee,
        leaders,
        gallery,
        events,
        achievements,
        isPreviewMode: false
      });
    } catch {
      res.status(500).json({ error: "Failed to load union data." });
    }
  });
  app.post("/api/union/contact", async (req, res) => {
    try {
      const senderName = clampText(req.body?.senderName, 120);
      const senderEmail = clampText(req.body?.senderEmail, 160);
      const subject = clampText(req.body?.subject, 180);
      const message = clampText(req.body?.message, 2500);
      if (!senderName || !subject || !message) {
        res.status(400).json({ error: "Name, subject, and message are required." });
        return;
      }
      if (!isValidEmail(senderEmail)) {
        res.status(400).json({ error: "Please provide a valid email address." });
        return;
      }
      const entry = {
        id: `msg-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
        senderName,
        senderEmail,
        subject,
        message,
        isRead: false,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await mutateUnionStore((store) => {
        store.messages.unshift(entry);
      });
      res.status(201).json({ id: entry.id });
    } catch {
      res.status(500).json({ error: "Unable to save message right now." });
    }
  });
  app.get("/api/admin/passcode-status", async (_req, res) => {
    if (getEnvPasscode()) {
      res.json({ configured: true, source: "env" });
      return;
    }
    await ensurePasscodeHydrated();
    if (readStoredPasscode()) {
      res.json({ configured: true, source: "claimed" });
      return;
    }
    res.json({ configured: false, source: "none" });
  });
  app.post("/api/admin/setup-passcode", async (req, res) => {
    try {
      await ensurePasscodeHydrated();
      if (getEnvPasscode() || readStoredPasscode()) {
        res.status(409).json({ error: "Admin password has already been configured." });
        return;
      }
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      const confirmPassword = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: "Password must be between 8 and 128 characters." });
        return;
      }
      if (password !== confirmPassword) {
        res.status(400).json({ error: "Passwords do not match." });
        return;
      }
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = crypto.scryptSync(password, salt, 64).toString("hex");
      const record = {
        salt,
        hash,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await fs.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
        flag: "wx",
        mode: 384
      });
      await uploadPrivateJsonToCloudinary(CLOUDINARY_PASSCODE_PUBLIC_ID, record).catch(
        () => void 0
      );
      const token = createAdminSessionToken("zaad-admin");
      res.status(201).json({ token, expiresInMs: SESSION_TTL_MS });
    } catch (err) {
      if (err && typeof err === "object" && "code" in err && err.code === "EEXIST") {
        res.status(409).json({ error: "Admin password has already been configured." });
        return;
      }
      res.status(500).json({ error: "Failed to initialize admin password." });
    }
  });
  app.post("/api/admin/verify-passcode", async (req, res) => {
    const ip = req.ip || "unknown";
    if (!checkRateLimit(ip)) {
      res.status(429).json({
        error: "Too many failed password attempts. Please wait 15 minutes before retrying."
      });
      return;
    }
    await ensurePasscodeHydrated();
    if (!getEnvPasscode() && !readStoredPasscode()) {
      res.status(400).json({ error: "Admin password has not been created yet." });
      return;
    }
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password || password.length > 128 || !verifyPasswordMatches(password)) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: "Incorrect admin password." });
      return;
    }
    loginAttempts.delete(ip);
    const token = createAdminSessionToken("zaad-admin");
    res.json({ token, expiresInMs: SESSION_TTL_MS });
  });
  app.post(
    "/api/admin/change-passcode",
    requireAdminAuth,
    async (req, res) => {
      try {
        if (getEnvPasscode()) {
          res.status(400).json({
            error: "ADMIN_PANEL_PASSWORD is set via environment secrets and overrides dashboard passwords."
          });
          return;
        }
        await ensurePasscodeHydrated();
        const existing = readStoredPasscode();
        const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
        const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
        const confirmPassword = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
        if (newPassword.length < 8 || newPassword.length > 128) {
          res.status(400).json({ error: "New password must be between 8 and 128 characters." });
          return;
        }
        if (newPassword !== confirmPassword) {
          res.status(400).json({ error: "New passwords do not match." });
          return;
        }
        if (existing) {
          if (!currentPassword || !verifyPasswordMatches(currentPassword)) {
            res.status(401).json({ error: "Current admin password is incorrect." });
            return;
          }
        }
        const salt = crypto.randomBytes(16).toString("hex");
        const hash = crypto.scryptSync(newPassword, salt, 64).toString("hex");
        const record = {
          salt,
          hash,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        await fs.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
          mode: 384
        });
        await uploadPrivateJsonToCloudinary(CLOUDINARY_PASSCODE_PUBLIC_ID, record).catch(
          () => void 0
        );
        const token = createAdminSessionToken(req.adminUid || "zaad-admin");
        res.json({ updated: true, token, expiresInMs: SESSION_TTL_MS });
      } catch {
        res.status(500).json({ error: "Failed to update admin password." });
      }
    }
  );
  app.get("/api/admin/preview", requireAdminAuth, async (_req, res) => {
    try {
      const store = await readUnionStore();
      const settings = store.draftSettings || store.settings;
      res.json({
        settings,
        committee: store.committee.filter((c) => c.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        leaders: store.leaders.filter((l) => l.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        gallery: store.gallery.filter((g) => g.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        events: store.events.filter((e) => e.isPublished).sort((a, b) => (b.eventDate || "").localeCompare(a.eventDate || "")),
        achievements: store.achievements.filter((a) => a.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        isPreviewMode: Boolean(store.draftSettings)
      });
    } catch {
      res.status(500).json({ error: "Failed to load draft preview." });
    }
  });
  app.get("/api/admin/union", requireAdminAuth, async (_req, res) => {
    try {
      const store = await readUnionStore();
      const committee = [...store.committee].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const leaders = [...store.leaders].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const gallery = [...store.gallery].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const achievements = [...store.achievements].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const events = [...store.events].sort(
        (a, b) => (b.eventDate || "").localeCompare(a.eventDate || "")
      );
      const messages = [...store.messages].sort(
        (a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")
      );
      res.json({
        settings: store.draftSettings || store.settings,
        hasDraft: Boolean(store.draftSettings),
        cloudinaryConfigured: isCloudinaryConfigured(),
        committee,
        leaders,
        gallery,
        events,
        achievements,
        messages
      });
    } catch {
      res.status(500).json({ error: "Failed to load admin data." });
    }
  });
  app.get("/api/admin/storage-status", requireAdminAuth, (_req, res) => {
    res.json({
      provider: "cloudinary",
      configured: isCloudinaryConfigured()
    });
  });
  app.get("/api/admin/store/export", requireAdminAuth, async (_req, res) => {
    try {
      const store = await readUnionStore();
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="union-data.json"');
      res.send(JSON.stringify(store, null, 2));
    } catch {
      res.status(500).json({ error: "Failed to export union backup." });
    }
  });
  app.post("/api/admin/store/import", requireAdminAuth, async (req, res) => {
    try {
      const cfg = ensureCloudinaryConfigured();
      if (!cfg) {
        res.status(503).json({
          error: "Cloudinary cloud storage is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings \u2192 Secrets."
        });
        return;
      }
      const rawInput = req.body?.store && typeof req.body.store === "object" ? req.body.store : req.body?.migrateCurrentOnly ? await readUnionStore() : null;
      if (!rawInput) {
        res.status(400).json({ error: "Provide a valid union-data JSON backup to import." });
        return;
      }
      const nextStore = sanitizeImportedStore(rawInput);
      const { migratedCount, failedCount } = await migrateExternalCloudinaryImages(nextStore);
      await mutateUnionStore((store) => {
        store.settings = nextStore.settings;
        store.draftSettings = nextStore.draftSettings;
        store.committee = nextStore.committee;
        store.leaders = nextStore.leaders;
        store.gallery = nextStore.gallery;
        store.events = nextStore.events;
        store.achievements = nextStore.achievements;
        store.messages = nextStore.messages;
      });
      const markerFile = path.resolve(
        DATA_DIR,
        `.cloudinary-synced-${cfg.cloud_name.replace(/[^a-z0-9_-]/gi, "_")}`
      );
      await fs.promises.writeFile(markerFile, (/* @__PURE__ */ new Date()).toISOString(), { mode: 384 });
      res.json({
        ok: true,
        migratedCount,
        failedCount
      });
    } catch (err) {
      const detail = extractSafeCloudinaryError(err);
      res.status(502).json({
        error: detail ? formatCloudinaryGuidance(detail) : "Failed to sync backup to Cloudinary."
      });
    }
  });
  app.put("/api/admin/settings/:target", requireAdminAuth, async (req, res) => {
    const target = req.params.target;
    if (target !== "main" && target !== "draft") {
      res.status(400).json({ error: "Invalid settings target." });
      return;
    }
    try {
      const saved = await mutateUnionStore((store) => {
        const clean = sanitizeSiteSettings(req.body || {}, store.settings);
        if (target === "main") {
          store.settings = clean;
          store.draftSettings = null;
        } else {
          store.draftSettings = clean;
        }
        return clean;
      });
      res.json(saved);
    } catch {
      res.status(500).json({ error: "Failed to save site settings." });
    }
  });
  app.post("/api/admin/committee", requireAdminAuth, async (req, res) => {
    const fullName = clampText(req.body?.fullName, 120);
    const position = clampText(req.body?.position, 100);
    if (!fullName || !position) {
      res.status(400).json({ error: "Full name and position are required." });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const record = {
      id: `cm-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      fullName,
      position,
      isPresident: Boolean(req.body?.isPresident),
      biography: clampText(req.body?.biography, 1500),
      photoUrl: sanitizeUrl(req.body?.photoUrl),
      socialLinks: sanitizeSocialLinks(req.body?.socialLinks),
      displayOrder: Math.max(0, Math.min(1e3, Math.round(Number(req.body?.displayOrder) || 0))),
      isPublished: req.body?.isPublished !== false,
      createdAt: now,
      updatedAt: now
    };
    await mutateUnionStore((store) => {
      store.committee.push(record);
    });
    res.status(201).json(record);
  });
  app.put("/api/admin/committee/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid committee member ID." });
      return;
    }
    const fullName = clampText(req.body?.fullName, 120);
    const position = clampText(req.body?.position, 100);
    if (!fullName || !position) {
      res.status(400).json({ error: "Full name and position are required." });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const idx = store.committee.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      const next = {
        ...store.committee[idx],
        fullName,
        position,
        isPresident: Boolean(req.body?.isPresident),
        biography: clampText(req.body?.biography, 1500),
        photoUrl: sanitizeUrl(req.body?.photoUrl),
        socialLinks: sanitizeSocialLinks(req.body?.socialLinks),
        displayOrder: Math.max(0, Math.min(1e3, Math.round(Number(req.body?.displayOrder) || 0))),
        isPublished: req.body?.isPublished !== false,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      store.committee[idx] = next;
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: "Committee member not found." });
      return;
    }
    res.json(updated);
  });
  app.delete("/api/admin/committee/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid committee member ID." });
      return;
    }
    await mutateUnionStore((store) => {
      store.committee = store.committee.filter((c) => c.id !== id);
    });
    res.json({ deleted: true });
  });
  app.post("/api/admin/leaders", requireAdminAuth, async (req, res) => {
    const fullName = clampText(req.body?.fullName, 120);
    const position = clampText(req.body?.position, 100);
    if (!fullName || !position) {
      res.status(400).json({ error: "Full name and position are required." });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const record = {
      id: `ld-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      fullName,
      position,
      departmentClass: clampText(req.body?.departmentClass, 120),
      description: clampText(req.body?.description, 800),
      photoUrl: sanitizeUrl(req.body?.photoUrl),
      socialLinks: sanitizeSocialLinks(req.body?.socialLinks),
      displayOrder: Math.max(0, Math.min(5e3, Math.round(Number(req.body?.displayOrder) || 0))),
      isPublished: req.body?.isPublished !== false,
      createdAt: now,
      updatedAt: now
    };
    await mutateUnionStore((store) => {
      store.leaders.push(record);
    });
    res.status(201).json(record);
  });
  app.put("/api/admin/leaders/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid leader ID." });
      return;
    }
    const fullName = clampText(req.body?.fullName, 120);
    const position = clampText(req.body?.position, 100);
    if (!fullName || !position) {
      res.status(400).json({ error: "Full name and position are required." });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const idx = store.leaders.findIndex((l) => l.id === id);
      if (idx === -1) return null;
      const next = {
        ...store.leaders[idx],
        fullName,
        position,
        departmentClass: clampText(req.body?.departmentClass, 120),
        description: clampText(req.body?.description, 800),
        photoUrl: sanitizeUrl(req.body?.photoUrl),
        socialLinks: sanitizeSocialLinks(req.body?.socialLinks),
        displayOrder: Math.max(0, Math.min(5e3, Math.round(Number(req.body?.displayOrder) || 0))),
        isPublished: req.body?.isPublished !== false,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      store.leaders[idx] = next;
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: "Leader not found." });
      return;
    }
    res.json(updated);
  });
  app.delete("/api/admin/leaders/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid leader ID." });
      return;
    }
    await mutateUnionStore((store) => {
      store.leaders = store.leaders.filter((l) => l.id !== id);
    });
    res.json({ deleted: true });
  });
  app.post("/api/admin/gallery", requireAdminAuth, async (req, res) => {
    const title = clampText(req.body?.title, 140);
    const imageUrl = sanitizeUrl(req.body?.imageUrl);
    if (!title || !imageUrl) {
      res.status(400).json({ error: "Title and image URL are required." });
      return;
    }
    const record = {
      id: `gal-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      title,
      category: clampText(req.body?.category, 80) || "General",
      imageUrl,
      caption: clampText(req.body?.caption, 400),
      displayOrder: Math.max(0, Math.min(5e3, Math.round(Number(req.body?.displayOrder) || 0))),
      isPublished: req.body?.isPublished !== false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await mutateUnionStore((store) => {
      store.gallery.push(record);
    });
    res.status(201).json(record);
  });
  app.put("/api/admin/gallery/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid gallery image ID." });
      return;
    }
    const title = clampText(req.body?.title, 140);
    const imageUrl = sanitizeUrl(req.body?.imageUrl);
    if (!title || !imageUrl) {
      res.status(400).json({ error: "Title and image URL are required." });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const idx = store.gallery.findIndex((g) => g.id === id);
      if (idx === -1) return null;
      const next = {
        ...store.gallery[idx],
        title,
        category: clampText(req.body?.category, 80) || "General",
        imageUrl,
        caption: clampText(req.body?.caption, 400),
        displayOrder: Math.max(0, Math.min(5e3, Math.round(Number(req.body?.displayOrder) || 0))),
        isPublished: req.body?.isPublished !== false
      };
      store.gallery[idx] = next;
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: "Gallery image not found." });
      return;
    }
    res.json(updated);
  });
  app.delete("/api/admin/gallery/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid gallery image ID." });
      return;
    }
    await mutateUnionStore((store) => {
      store.gallery = store.gallery.filter((g) => g.id !== id);
    });
    res.json({ deleted: true });
  });
  app.post("/api/admin/events", requireAdminAuth, async (req, res) => {
    const title = clampText(req.body?.title, 160);
    const eventDate = clampText(req.body?.eventDate, 10);
    if (!title || !isValidDateYMD(eventDate)) {
      res.status(400).json({ error: "Valid event title and YYYY-MM-DD date are required." });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const record = {
      id: `ev-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      title,
      eventDate,
      location: clampText(req.body?.location, 180),
      description: clampText(req.body?.description, 1500),
      posterUrl: sanitizeUrl(req.body?.posterUrl),
      status: req.body?.status === "completed" ? "completed" : "upcoming",
      isPublished: req.body?.isPublished !== false,
      createdAt: now,
      updatedAt: now
    };
    await mutateUnionStore((store) => {
      store.events.unshift(record);
    });
    res.status(201).json(record);
  });
  app.put("/api/admin/events/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid event ID." });
      return;
    }
    const title = clampText(req.body?.title, 160);
    const eventDate = clampText(req.body?.eventDate, 10);
    if (!title || !isValidDateYMD(eventDate)) {
      res.status(400).json({ error: "Valid event title and YYYY-MM-DD date are required." });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const idx = store.events.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      const next = {
        ...store.events[idx],
        title,
        eventDate,
        location: clampText(req.body?.location, 180),
        description: clampText(req.body?.description, 1500),
        posterUrl: sanitizeUrl(req.body?.posterUrl),
        status: req.body?.status === "completed" ? "completed" : "upcoming",
        isPublished: req.body?.isPublished !== false,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      store.events[idx] = next;
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: "Event not found." });
      return;
    }
    res.json(updated);
  });
  app.delete("/api/admin/events/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid event ID." });
      return;
    }
    await mutateUnionStore((store) => {
      store.events = store.events.filter((e) => e.id !== id);
    });
    res.json({ deleted: true });
  });
  app.post("/api/admin/achievements", requireAdminAuth, async (req, res) => {
    const metricValue = clampText(req.body?.metricValue, 24);
    const title = clampText(req.body?.title, 120);
    if (!metricValue || !title) {
      res.status(400).json({ error: "Metric value and title are required." });
      return;
    }
    const record = {
      id: `ach-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      metricValue,
      title,
      description: clampText(req.body?.description, 400),
      category: clampText(req.body?.category, 60) || "Milestone",
      displayOrder: Math.max(0, Math.min(500, Math.round(Number(req.body?.displayOrder) || 0))),
      isPublished: req.body?.isPublished !== false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await mutateUnionStore((store) => {
      store.achievements.push(record);
    });
    res.status(201).json(record);
  });
  app.put("/api/admin/achievements/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid achievement ID." });
      return;
    }
    const metricValue = clampText(req.body?.metricValue, 24);
    const title = clampText(req.body?.title, 120);
    if (!metricValue || !title) {
      res.status(400).json({ error: "Metric value and title are required." });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const idx = store.achievements.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      const next = {
        ...store.achievements[idx],
        metricValue,
        title,
        description: clampText(req.body?.description, 400),
        category: clampText(req.body?.category, 60) || "Milestone",
        displayOrder: Math.max(0, Math.min(500, Math.round(Number(req.body?.displayOrder) || 0))),
        isPublished: req.body?.isPublished !== false
      };
      store.achievements[idx] = next;
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: "Achievement not found." });
      return;
    }
    res.json(updated);
  });
  app.delete("/api/admin/achievements/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid achievement ID." });
      return;
    }
    await mutateUnionStore((store) => {
      store.achievements = store.achievements.filter((a) => a.id !== id);
    });
    res.json({ deleted: true });
  });
  app.patch("/api/admin/messages/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id) || typeof req.body?.isRead !== "boolean") {
      res.status(400).json({ error: "Invalid message ID or read status." });
      return;
    }
    const updated = await mutateUnionStore((store) => {
      const msg = store.messages.find((m) => m.id === id);
      if (!msg) return null;
      msg.isRead = req.body.isRead;
      return msg;
    });
    if (!updated) {
      res.status(404).json({ error: "Message not found." });
      return;
    }
    res.json(updated);
  });
  app.delete("/api/admin/messages/:id", requireAdminAuth, async (req, res) => {
    const id = String(req.params.id || "");
    if (!isValidId(id)) {
      res.status(400).json({ error: "Invalid message ID." });
      return;
    }
    await mutateUnionStore((store) => {
      store.messages = store.messages.filter((m) => m.id !== id);
    });
    res.json({ deleted: true });
  });
  app.use(
    "/uploads",
    express.static(UPLOADS_DIR, {
      maxAge: "7d",
      fallthrough: false
    })
  );
  app.post(
    "/api/upload",
    requireAdminAuth,
    upload.single("file"),
    async (req, res) => {
      try {
        const cfg = ensureCloudinaryConfigured();
        if (!cfg) {
          res.status(503).json({
            error: "Cloudinary cloud storage is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings \u2192 Secrets."
          });
          return;
        }
        const folder = typeof req.body?.folder === "string" ? req.body.folder.trim() : "gallery";
        if (!ALLOWED_FOLDERS.has(folder)) {
          res.status(400).json({ error: "Invalid upload category folder." });
          return;
        }
        if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
          res.status(400).json({ error: "No image file provided." });
          return;
        }
        const ext = detectImageExtension(req.file.buffer);
        if (!ext) {
          res.status(400).json({
            error: "Unsupported file content. Only valid JPG, PNG, and WebP images are accepted."
          });
          return;
        }
        const mimeType = ext === "jpg" ? "image/jpeg" : ext === "png" ? "image/png" : "image/webp";
        const dataUri = `data:${mimeType};base64,${req.file.buffer.toString("base64")}`;
        const publicIdSlug = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
        const fullPublicId = `zaad-union/${folder}/${publicIdSlug}`;
        const cloudResult = await cloudinary.uploader.upload(dataUri, {
          ...cfg,
          resource_type: "image",
          type: "upload",
          public_id: fullPublicId,
          overwrite: true
        });
        const finalExt = cloudResult.format || ext;
        res.status(201).json({
          url: cloudResult.secure_url,
          publicId: cloudResult.public_id,
          folder,
          filename: `${publicIdSlug}.${finalExt}`,
          size: cloudResult.bytes || req.file.buffer.length,
          storage: "cloudinary"
        });
      } catch (err) {
        const detail = extractSafeCloudinaryError(err);
        const guidance = detail ? formatCloudinaryGuidance(detail) : "";
        res.status(502).json({
          error: guidance ? `Cloudinary upload failed: ${guidance}` : "Failed to upload image to Cloudinary."
        });
      }
    }
  );
  app.get("/api/media", requireAdminAuth, async (_req, res) => {
    try {
      const cfg = ensureCloudinaryConfigured();
      if (!cfg) {
        res.json({ configured: false, items: [] });
        return;
      }
      const items = [];
      const result = await cloudinary.api.resources({
        ...cfg,
        resource_type: "image",
        type: "upload",
        prefix: "zaad-union/",
        max_results: 500
      });
      for (const r of result.resources || []) {
        const publicId = String(r.public_id || "");
        if (!ALLOWED_MEDIA_PUBLIC_ID_RE.test(publicId)) continue;
        const parts = publicId.split("/");
        const folder = parts[1] || "gallery";
        const baseName = parts[2] || publicId;
        const ext = r.format ? `.${r.format}` : "";
        items.push({
          url: String(r.secure_url || ""),
          publicId,
          folder,
          filename: ext && !baseName.endsWith(ext) ? `${baseName}${ext}` : baseName,
          size: Number(r.bytes) || 0,
          modifiedAt: typeof r.created_at === "string" ? r.created_at : (/* @__PURE__ */ new Date()).toISOString()
        });
      }
      items.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
      res.json({ configured: true, items });
    } catch (err) {
      const detail = extractSafeCloudinaryError(err);
      res.json({
        configured: false,
        error: detail ? formatCloudinaryGuidance(detail) : "Unable to connect to Cloudinary with the current credentials.",
        items: []
      });
    }
  });
  app.delete("/api/media", requireAdminAuth, async (req, res) => {
    try {
      const cfg = ensureCloudinaryConfigured();
      if (!cfg) {
        res.status(503).json({ error: "Cloudinary cloud storage is not configured." });
        return;
      }
      const publicId = typeof req.query?.publicId === "string" ? req.query.publicId.trim() : typeof req.body?.publicId === "string" ? req.body.publicId.trim() : "";
      if (!ALLOWED_MEDIA_PUBLIC_ID_RE.test(publicId)) {
        res.status(400).json({ error: "Invalid Cloudinary asset publicId." });
        return;
      }
      await cloudinary.uploader.destroy(publicId, {
        ...cfg,
        resource_type: "image",
        invalidate: true
      });
      res.json({ deleted: true, publicId });
    } catch (err) {
      const detail = extractSafeCloudinaryError(err);
      res.status(502).json({
        error: detail ? `Cloudinary delete failed: ${detail}` : "Failed to delete Cloudinary asset."
      });
    }
  });
  app.delete(
    "/api/media/:folder/:filename",
    requireAdminAuth,
    async (req, res) => {
      try {
        const folder = String(req.params.folder || "");
        const filename = String(req.params.filename || "");
        if (!ALLOWED_FOLDERS.has(folder) || !/^[a-zA-Z0-9_.-]+\.(jpg|png|webp)$/.test(filename)) {
          res.status(400).json({ error: "Invalid folder or filename." });
          return;
        }
        const slug = filename.replace(/\.(jpg|png|webp)$/, "");
        const publicId = `zaad-union/${folder}/${slug}`;
        const cfg = ensureCloudinaryConfigured();
        if (cfg && ALLOWED_MEDIA_PUBLIC_ID_RE.test(publicId)) {
          await cloudinary.uploader.destroy(publicId, { ...cfg, resource_type: "image", invalidate: true }).catch(() => void 0);
        }
        const targetPath = path.resolve(UPLOADS_DIR, folder, filename);
        if (targetPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
          await fs.promises.unlink(targetPath);
        }
        res.json({ deleted: true });
      } catch {
        res.status(500).json({ error: "Failed to delete media file." });
      }
    }
  );
  app.use((err, _req, res, next) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });
  const httpServer = http.createServer(app);
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const appHost = (() => {
      try {
        return process.env.APP_URL ? new URL(process.env.APP_URL).hostname : "";
      } catch {
        return "";
      }
    })();
    const allowedHosts = Array.from(
      /* @__PURE__ */ new Set([".run.app", "localhost", "127.0.0.1", ...appHost ? [appHost] : []])
    );
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === "true" ? false : { server: httpServer }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`ZAAD Students Union server running on http://0.0.0.0:${PORT}`);
    void syncSeedToNewCloudinaryOnStartup();
  });
}
startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
  process.exit(1);
});
