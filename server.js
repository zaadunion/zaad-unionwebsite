// server.ts
import express from "express";
import http from "http";
import fs2 from "fs";
import os from "os";
import path2 from "path";
import crypto from "crypto";
import multer from "multer";
import dotenv from "dotenv";
import { v2 as cloudinary } from "cloudinary";

// src/lib/defaults.ts
var DEFAULT_SECTION_ORDER = [
  "hero",
  "about",
  "committee",
  "leaders",
  "events",
  "gallery",
  "contact"
];
var DEFAULT_SECTION_VISIBILITY = {
  hero: true,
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
  logoUrl: "/src/assets/images/zaad-emblem.png",
  aboutHistory: "Established under SA'ADA at Islamic Da'wa Academy, ZAAD (Zeal for Academic Advancement of Da'wa) unites students in cultivating academic depth, constructive dialogue, and dedicated service.",
  aboutVision: "To nurture principled scholars and thoughtful leaders at Islamic Da'wa Academy who advance knowledge, character, and purposeful da'wa.",
  aboutMission: "To foster scholarly inquiry, organize impactful academic and cultural forums under SA'ADA, and support every student's intellectual and spiritual growth.",
  aboutValues: "Sincerity, Academic Excellence, Scholarly Brotherhood, Service, and Integrity.",
  aboutImage: "/src/assets/images/zaad-logo-full.png",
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

// src/lib/supabaseServer.ts
import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";
var VALID_SECTIONS = new Set(DEFAULT_SECTION_ORDER);
function cleanEnvValue(raw) {
  if (!raw) return "";
  let val = raw.trim();
  if (val.startsWith('"') && val.endsWith('"') && val.length >= 2 || val.startsWith("'") && val.endsWith("'") && val.length >= 2) {
    val = val.slice(1, -1).trim();
  }
  return val;
}
function isValidSupabaseHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host.startsWith("10.") || host.startsWith("192.168.") || host === "169.254.169.254") {
      return false;
    }
    return host.endsWith(".supabase.co") || host.endsWith(".supabase.in");
  } catch {
    return false;
  }
}
function readSupabaseConfigFile() {
  try {
    const filePath = path.resolve(process.cwd(), "supabase-config.json");
    if (!fs.existsSync(filePath)) return {};
    const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}
function getSupabaseConfig() {
  const fileCfg = readSupabaseConfigFile();
  const rawUrl = cleanEnvValue(process.env.SUPABASE_URL) || cleanEnvValue(process.env.VITE_SUPABASE_URL) || cleanEnvValue(fileCfg.url);
  const url = isValidSupabaseHttpsUrl(rawUrl) ? rawUrl.replace(/\/+$/, "") : "";
  const publishableKey = cleanEnvValue(process.env.SUPABASE_PUBLISHABLE_KEY) || cleanEnvValue(process.env.SUPABASE_ANON_KEY) || cleanEnvValue(process.env.VITE_SUPABASE_PUBLISHABLE_KEY) || cleanEnvValue(fileCfg.publishableKey);
  const secretKey = cleanEnvValue(process.env.SUPABASE_SECRET_KEY) || cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  return { url, publishableKey, secretKey };
}
function isSupabaseConfigured() {
  const { url, publishableKey, secretKey } = getSupabaseConfig();
  return Boolean(url && (secretKey || publishableKey));
}
function buildClient(key) {
  const { url } = getSupabaseConfig();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });
}
function getSupabaseReadClient(preferSecret = false) {
  const { publishableKey, secretKey } = getSupabaseConfig();
  if (preferSecret && secretKey) return buildClient(secretKey);
  if (publishableKey) return buildClient(publishableKey);
  if (secretKey) return buildClient(secretKey);
  return null;
}
function getSupabaseAdminClient() {
  const { secretKey } = getSupabaseConfig();
  if (!secretKey) return null;
  return buildClient(secretKey);
}
function getSupabaseSchemaSql() {
  try {
    const schemaPath = path.resolve(process.cwd(), "supabase", "schema.sql");
    if (fs.existsSync(schemaPath)) {
      return fs.readFileSync(schemaPath, "utf-8");
    }
  } catch {
  }
  return "";
}
function isMissingTableError(err) {
  if (!err) return false;
  if (err.code === "PGRST205" || err.code === "42P01") return true;
  return typeof err.message === "string" && err.message.includes("schema cache");
}
function mapSettingsRowToSiteSettings(row) {
  const orderInput = Array.isArray(row.section_order) ? row.section_order : DEFAULT_SECTION_ORDER;
  const cleanOrder = orderInput.filter((k) => VALID_SECTIONS.has(k)).slice(0, 8);
  for (const key of DEFAULT_SECTION_ORDER) {
    if (!cleanOrder.includes(key)) cleanOrder.push(key);
  }
  const visRaw = row.section_visibility && typeof row.section_visibility === "object" ? row.section_visibility : {};
  return {
    unionName: clampText(String(row.union_name || ""), 100) || DEFAULT_SITE_SETTINGS.unionName,
    tagline: clampText(String(row.tagline || ""), 200) || DEFAULT_SITE_SETTINGS.tagline,
    heroDescription: clampText(String(row.hero_description || ""), 600),
    heroBadgeTitle: clampText(String(row.hero_badge_title || ""), 80),
    heroBadgeSubtitle: clampText(String(row.hero_badge_subtitle || ""), 120),
    heroBgImage: sanitizeUrl(String(row.hero_bg_image || "")),
    logoUrl: sanitizeUrl(String(row.logo_url || "")),
    aboutHistory: clampText(String(row.about_history || ""), 1500),
    aboutVision: clampText(String(row.about_vision || ""), 800),
    aboutMission: clampText(String(row.about_mission || ""), 800),
    aboutValues: clampText(String(row.about_values || ""), 800),
    aboutImage: sanitizeUrl(String(row.about_image || "")),
    contactEmail: clampText(String(row.contact_email || ""), 160),
    institutionInfo: clampText(String(row.institution_info || ""), 300),
    socialLinks: sanitizeSocialLinks(row.social_links || {}),
    sectionOrder: cleanOrder,
    sectionVisibility: {
      hero: visRaw.hero !== false,
      about: visRaw.about !== false,
      committee: visRaw.committee !== false,
      leaders: visRaw.leaders !== false,
      events: visRaw.events !== false,
      gallery: visRaw.gallery !== false,
      contact: visRaw.contact !== false
    },
    updatedAt: typeof row.updated_at === "string" ? row.updated_at : (/* @__PURE__ */ new Date()).toISOString()
  };
}
function mapSiteSettingsToRow(id, s) {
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
    updated_at: s.updatedAt || (/* @__PURE__ */ new Date()).toISOString()
  };
}
async function checkSupabaseStatus() {
  const { url, publishableKey, secretKey } = getSupabaseConfig();
  const base = {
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
      messages: null
    }
  };
  if (!base.configured) {
    return base;
  }
  const client = getSupabaseReadClient(Boolean(secretKey));
  if (!client) return base;
  try {
    const [settingsRes, committeeRes, galleryRes, eventsRes] = await Promise.all([
      client.from("site_settings").select("id", { count: "exact" }).limit(1),
      client.from("committee_members").select("id", { count: "exact" }).limit(1),
      client.from("gallery_images").select("id", { count: "exact" }).limit(1),
      client.from("events").select("id", { count: "exact" }).limit(1)
    ]);
    const firstErr = settingsRes.error || committeeRes.error || galleryRes.error || eventsRes.error;
    if (firstErr) {
      if (isMissingTableError(firstErr)) {
        return {
          ...base,
          tablesReady: false,
          error: "Database tables have not been created in Supabase yet. Run the SQL schema in Supabase SQL Editor."
        };
      }
      if (firstErr.code === "42501") {
        return {
          ...base,
          tablesReady: false,
          error: "Tables exist, but PostgreSQL SELECT grants are missing for the anon role. Re-run the updated SQL schema (which includes the GRANT statements) in Supabase SQL Editor."
        };
      }
      return {
        ...base,
        tablesReady: false,
        error: firstErr.message || firstErr.hint || "Unable to query Supabase tables."
      };
    }
    let messagesCount = null;
    if (secretKey) {
      const msgRes = await client.from("contact_messages").select("id", { count: "exact" }).limit(1);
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
        messages: messagesCount
      }
    };
  } catch (err) {
    return {
      ...base,
      tablesReady: false,
      error: err instanceof Error ? err.message : "Unable to reach Supabase."
    };
  }
}
async function readUnionStoreFromSupabase(options) {
  const { secretKey } = getSupabaseConfig();
  const useSecret = options.includePrivate && Boolean(secretKey);
  const client = getSupabaseReadClient(useSecret);
  if (!client) {
    return { store: null, tablesReady: false, hasMainRow: false };
  }
  try {
    const [settingsRes, committeeRes, galleryRes, eventsRes] = await Promise.all([
      client.from("site_settings").select("*"),
      client.from("committee_members").select("*").order("display_order", { ascending: true }),
      client.from("gallery_images").select("*").order("display_order", { ascending: true }),
      client.from("events").select("*").order("event_date", { ascending: false })
    ]);
    const firstErr = settingsRes.error || committeeRes.error || galleryRes.error || eventsRes.error;
    if (firstErr) {
      if (isMissingTableError(firstErr)) {
        return { store: null, tablesReady: false, hasMainRow: false };
      }
      return { store: null, tablesReady: false, hasMainRow: false };
    }
    const settingsRows = settingsRes.data || [];
    const mainRow = settingsRows.find((r) => r.id === "main");
    if (!mainRow) {
      return { store: null, tablesReady: true, hasMainRow: false };
    }
    const draftRow = settingsRows.find((r) => r.id === "draft");
    let messages = [];
    if (useSecret) {
      const msgRes = await client.from("contact_messages").select("*").order("created_at", { ascending: false });
      if (!msgRes.error && Array.isArray(msgRes.data)) {
        messages = msgRes.data.map((m) => ({
          id: String(m.id || ""),
          senderName: clampText(String(m.sender_name || ""), 120),
          senderEmail: clampText(String(m.sender_email || ""), 160),
          subject: clampText(String(m.subject || ""), 180),
          message: clampText(String(m.message || ""), 2500),
          isRead: Boolean(m.is_read),
          createdAt: typeof m.created_at === "string" ? m.created_at : void 0
        }));
      }
    }
    const store = {
      settings: mapSettingsRowToSiteSettings(mainRow),
      draftSettings: draftRow ? mapSettingsRowToSiteSettings(draftRow) : null,
      committee: (committeeRes.data || []).map((c) => ({
        id: String(c.id || ""),
        fullName: clampText(String(c.full_name || ""), 120),
        position: clampText(String(c.position || ""), 100),
        isPresident: Boolean(c.is_president),
        biography: clampText(String(c.biography || ""), 1500),
        photoUrl: sanitizeUrl(String(c.photo_url || "")),
        socialLinks: sanitizeSocialLinks(c.social_links || {}),
        displayOrder: Number(c.display_order) || 0,
        isPublished: c.is_published !== false,
        createdAt: typeof c.created_at === "string" ? c.created_at : void 0,
        updatedAt: typeof c.updated_at === "string" ? c.updated_at : void 0
      })),
      gallery: (galleryRes.data || []).map((g) => ({
        id: String(g.id || ""),
        title: clampText(String(g.title || ""), 140),
        category: clampText(String(g.category || ""), 80) || "General",
        imageUrl: sanitizeUrl(String(g.image_url || "")),
        caption: clampText(String(g.caption || ""), 400),
        displayOrder: Number(g.display_order) || 0,
        isPublished: g.is_published !== false,
        createdAt: typeof g.created_at === "string" ? g.created_at : void 0
      })),
      events: (eventsRes.data || []).map((e) => ({
        id: String(e.id || ""),
        title: clampText(String(e.title || ""), 160),
        eventDate: isValidDateYMD(String(e.event_date || "")) ? String(e.event_date) : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
        location: clampText(String(e.location || ""), 180),
        description: clampText(String(e.description || ""), 1500),
        posterUrl: sanitizeUrl(String(e.poster_url || "")),
        status: e.status === "completed" ? "completed" : "upcoming",
        isPublished: e.is_published !== false,
        createdAt: typeof e.created_at === "string" ? e.created_at : void 0,
        updatedAt: typeof e.updated_at === "string" ? e.updated_at : void 0
      })),
      messages
    };
    return { store, tablesReady: true, hasMainRow: true };
  } catch {
    return { store: null, tablesReady: false, hasMainRow: false };
  }
}
async function replaceTableRows(client, table, rows) {
  if (rows.length > 0) {
    const { error: upsertErr } = await client.from(table).upsert(rows, { onConflict: "id" });
    if (upsertErr) throw new Error(upsertErr.message);
  }
  const { data: existingRows, error: selectErr } = await client.from(table).select("id");
  if (selectErr) throw new Error(selectErr.message);
  const keepIds = new Set(rows.map((r) => String(r.id)));
  const idsToRemove = (existingRows || []).map((r) => String(r.id || "")).filter((id) => id && !keepIds.has(id));
  if (idsToRemove.length > 0) {
    const { error: delErr } = await client.from(table).delete().in("id", idsToRemove);
    if (delErr) throw new Error(delErr.message);
  }
}
async function syncUnionStoreToSupabase(store) {
  const client = getSupabaseAdminClient();
  if (!client) {
    throw new Error(
      "SUPABASE_SECRET_KEY is required in Settings -> Secrets for server-side database writes."
    );
  }
  const settingsRows = [mapSiteSettingsToRow("main", store.settings)];
  if (store.draftSettings) {
    settingsRows.push(mapSiteSettingsToRow("draft", store.draftSettings));
  }
  const { error: settingsErr } = await client.from("site_settings").upsert(settingsRows, { onConflict: "id" });
  if (settingsErr) throw new Error(settingsErr.message);
  if (!store.draftSettings) {
    await client.from("site_settings").delete().eq("id", "draft");
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await replaceTableRows(
    client,
    "committee_members",
    store.committee.map((c) => ({
      id: c.id,
      full_name: c.fullName,
      position: c.position,
      is_president: Boolean(c.isPresident),
      biography: c.biography || "",
      photo_url: c.photoUrl || "",
      social_links: c.socialLinks || {},
      display_order: Number(c.displayOrder) || 0,
      is_published: c.isPublished !== false,
      created_at: c.createdAt || now,
      updated_at: c.updatedAt || now
    }))
  );
  await replaceTableRows(
    client,
    "gallery_images",
    store.gallery.map((g) => ({
      id: g.id,
      title: g.title,
      category: g.category || "General",
      image_url: g.imageUrl,
      caption: g.caption || "",
      display_order: Number(g.displayOrder) || 0,
      is_published: g.isPublished !== false,
      created_at: g.createdAt || now
    }))
  );
  await replaceTableRows(
    client,
    "events",
    store.events.map((e) => ({
      id: e.id,
      title: e.title,
      event_date: e.eventDate,
      location: e.location || "",
      description: e.description || "",
      poster_url: e.posterUrl || "",
      status: e.status === "completed" ? "completed" : "upcoming",
      is_published: e.isPublished !== false,
      created_at: e.createdAt || now,
      updated_at: e.updatedAt || now
    }))
  );
  await replaceTableRows(
    client,
    "contact_messages",
    store.messages.map((m) => ({
      id: m.id,
      sender_name: m.senderName,
      sender_email: m.senderEmail,
      subject: m.subject,
      message: m.message,
      is_read: Boolean(m.isRead),
      created_at: m.createdAt || now
    }))
  );
}
async function insertContactMessageToSupabase(entry) {
  const client = getSupabaseReadClient(true);
  if (!client) return false;
  try {
    const { error } = await client.from("contact_messages").insert({
      id: entry.id,
      sender_name: entry.senderName,
      sender_email: entry.senderEmail,
      subject: entry.subject,
      message: entry.message,
      is_read: false,
      created_at: entry.createdAt || (/* @__PURE__ */ new Date()).toISOString()
    });
    return !error;
  } catch {
    return false;
  }
}

// server.ts
dotenv.config();
var PORT = Number(process.env.PORT) || 3e3;
function resolveWritableDir(preferred, fallbackName) {
  if (!process.env.VERCEL) {
    try {
      fs2.mkdirSync(preferred, { recursive: true });
      const probe = path2.join(preferred, `.write-probe-${process.pid}`);
      fs2.writeFileSync(probe, "");
      fs2.unlinkSync(probe);
      return preferred;
    } catch {
    }
  }
  const tmp = path2.resolve(os.tmpdir(), "zaad-union", fallbackName);
  fs2.mkdirSync(tmp, { recursive: true });
  return tmp;
}
var UPLOADS_DIR = resolveWritableDir(path2.resolve(process.cwd(), "uploads"), "uploads");
var DATA_DIR = resolveWritableDir(path2.resolve(process.cwd(), "data"), "data");
var PASSCODE_FILE = path2.resolve(DATA_DIR, "admin-passcode.json");
var UNION_DATA_FILE = path2.resolve(DATA_DIR, "union-data.json");
var BUNDLED_DATA_FILE = path2.resolve(process.cwd(), "data", "union-data.json");
var ATTACHMENT_SEED_FILE = path2.resolve(
  process.cwd(),
  "public",
  "assets",
  "aistudio",
  "union-data_e08ceb1a.json"
);
var CLOUDINARY_STORE_PUBLIC_ID = "zaad-union/store/union-data.json";
var CLOUDINARY_PASSCODE_PUBLIC_ID = "zaad-union/store/admin-passcode.json";
var ALLOWED_MEDIA_PUBLIC_ID_RE = /^zaad-union\/(branding|hero|about|committee|leaders|gallery|events)\/[a-zA-Z0-9_-]{1,128}$/;
function resolveSessionSecret() {
  const explicit = (process.env.ADMIN_SESSION_SECRET || "").trim();
  if (explicit) return explicit;
  const seedParts = [
    process.env.CLOUDINARY_API_SECRET,
    process.env.SUPABASE_SECRET_KEY,
    process.env.ADMIN_PANEL_PASSWORD,
    process.env.VERCEL_PROJECT_ID
  ].map((v) => (v || "").trim()).filter(Boolean);
  if (seedParts.length > 0) {
    return crypto.createHmac("sha256", "zaad-union-session-key").update(seedParts.join("|")).digest("hex");
  }
  return crypto.randomBytes(32).toString("hex");
}
var SESSION_SECRET = resolveSessionSecret();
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
var VALID_SECTIONS2 = new Set(DEFAULT_SECTION_ORDER);
for (const folder of ALLOWED_FOLDERS) {
  try {
    fs2.mkdirSync(path2.join(UPLOADS_DIR, folder), { recursive: true });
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
  if (!fs2.existsSync(PASSCODE_FILE)) return null;
  try {
    const raw = JSON.parse(fs2.readFileSync(PASSCODE_FILE, "utf-8"));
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
  if (fs2.existsSync(PASSCODE_FILE) || !isCloudinaryConfigured()) return;
  if (!passcodeHydrationPromise) {
    passcodeHydrationPromise = (async () => {
      const remote = await downloadPrivateJsonFromCloudinary(
        CLOUDINARY_PASSCODE_PUBLIC_ID
      );
      if (remote && typeof remote.salt === "string" && typeof remote.hash === "string" && remote.salt && remote.hash && !fs2.existsSync(PASSCODE_FILE)) {
        const record = {
          salt: remote.salt,
          hash: remote.hash,
          updatedAt: typeof remote.updatedAt === "string" ? remote.updatedAt : (/* @__PURE__ */ new Date()).toISOString()
        };
        await fs2.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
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
    gallery: DEFAULT_GALLERY.map((g) => ({ ...g })),
    events: DEFAULT_EVENTS.map((e) => ({ ...e })),
    messages: []
  };
}
function stripDeprecatedSettingsFields(rawSettings) {
  const { contactPhone: _removed, ...rest } = rawSettings;
  const cleaned = { ...rest };
  if (Array.isArray(cleaned.sectionOrder)) {
    cleaned.sectionOrder = cleaned.sectionOrder.filter(
      (k) => VALID_SECTIONS2.has(k)
    );
  }
  if (cleaned.sectionVisibility && typeof cleaned.sectionVisibility === "object") {
    const vis = cleaned.sectionVisibility;
    cleaned.sectionVisibility = {
      hero: vis.hero !== false,
      about: vis.about !== false,
      committee: vis.committee !== false,
      leaders: vis.leaders !== false,
      events: vis.events !== false,
      gallery: vis.gallery !== false,
      contact: vis.contact !== false
    };
  }
  return cleaned;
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
    gallery: Array.isArray(raw.gallery) ? raw.gallery : DEFAULT_GALLERY,
    events: Array.isArray(raw.events) ? raw.events : DEFAULT_EVENTS,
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
    gallery,
    events,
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
var startupCloudSyncPromise = null;
var hasCompletedStartupSync = false;
function getStoreLatestTimestamp(store) {
  if (!store) return 0;
  let latest = 0;
  const consider = (val) => {
    if (typeof val !== "string" || !val) return;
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
async function readLocalUnionStoreIfPresent() {
  const candidate = fs2.existsSync(UNION_DATA_FILE) ? UNION_DATA_FILE : fs2.existsSync(BUNDLED_DATA_FILE) ? BUNDLED_DATA_FILE : null;
  if (!candidate) return null;
  try {
    const raw = JSON.parse(
      await fs2.promises.readFile(candidate, "utf-8")
    );
    return normalizeUnionStore(raw);
  } catch {
    return null;
  }
}
async function writeUnionStoreAtomic(data) {
  const tmpPath = `${UNION_DATA_FILE}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs2.promises.writeFile(tmpPath, JSON.stringify(data, null, 2), { mode: 384 });
  await fs2.promises.rename(tmpPath, UNION_DATA_FILE);
}
async function loadSeedStoreFromAttachmentOrLocal() {
  for (const filePath of [BUNDLED_DATA_FILE, ATTACHMENT_SEED_FILE, UNION_DATA_FILE]) {
    if (!fs2.existsSync(filePath)) continue;
    try {
      const raw = JSON.parse(
        await fs2.promises.readFile(filePath, "utf-8")
      );
      return sanitizeImportedStore(raw);
    } catch {
      continue;
    }
  }
  return null;
}
function syncSeedToNewCloudinaryOnStartup() {
  if (hasCompletedStartupSync) return Promise.resolve();
  if (startupCloudSyncPromise) return startupCloudSyncPromise;
  startupCloudSyncPromise = (async () => {
    const cfg = ensureCloudinaryConfigured();
    if (!cfg) {
      hasCompletedStartupSync = true;
      return;
    }
    const markerFile = path2.resolve(
      DATA_DIR,
      `.cloudinary-synced-${cfg.cloud_name.replace(/[^a-z0-9_-]/gi, "_")}`
    );
    try {
      const cloudStore = await downloadPrivateJsonFromCloudinary(
        CLOUDINARY_STORE_PUBLIC_ID
      );
      const localStore = await readLocalUnionStoreIfPresent();
      if (!cloudStore) {
        const sourceStore = localStore || await loadSeedStoreFromAttachmentOrLocal() || createInitialUnionStore();
        const { migratedCount } = await migrateExternalCloudinaryImages(sourceStore);
        await writeUnionStoreAtomic(sourceStore);
        await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, sourceStore);
        await fs2.promises.writeFile(markerFile, (/* @__PURE__ */ new Date()).toISOString(), { mode: 384 });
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
      await fs2.promises.writeFile(markerFile, (/* @__PURE__ */ new Date()).toISOString(), { mode: 384 });
      hasCompletedStartupSync = true;
    } catch (err) {
      const detail = extractSafeCloudinaryError(err);
      if (detail) console.warn("Cloudinary startup sync skipped:", detail);
      hasCompletedStartupSync = true;
    }
  })().finally(() => {
    startupCloudSyncPromise = null;
  });
  return startupCloudSyncPromise;
}
async function readLocalOrCloudUnionStore() {
  if (isCloudinaryConfigured() && !hasCompletedStartupSync) {
    await syncSeedToNewCloudinaryOnStartup();
  }
  if (!fs2.existsSync(UNION_DATA_FILE)) {
    if (!storeHydrationPromise) {
      storeHydrationPromise = (async () => {
        const cloudStore = await downloadPrivateJsonFromCloudinary(
          CLOUDINARY_STORE_PUBLIC_ID
        );
        if (cloudStore) {
          const normalized = normalizeUnionStore(cloudStore);
          await writeUnionStoreAtomic(normalized).catch(() => void 0);
          return normalized;
        }
        const initial = await loadSeedStoreFromAttachmentOrLocal() || createInitialUnionStore();
        await migrateExternalCloudinaryImages(initial).catch(() => void 0);
        await writeUnionStoreAtomic(initial).catch(() => void 0);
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
      await fs2.promises.readFile(UNION_DATA_FILE, "utf-8")
    );
    return normalizeUnionStore(raw);
  } catch {
    return createInitialUnionStore();
  }
}
async function readUnionStore(options) {
  const localStore = await readLocalOrCloudUnionStore();
  if (isSupabaseConfigured()) {
    const hasSecretKey = Boolean(getSupabaseConfig().secretKey);
    const includePrivate = Boolean(options?.includePrivate && hasSecretKey);
    const supaRes = await readUnionStoreFromSupabase({ includePrivate });
    if (supaRes.tablesReady && supaRes.hasMainRow && supaRes.store) {
      const merged = {
        ...supaRes.store,
        draftSettings: includePrivate ? supaRes.store.draftSettings : localStore.draftSettings,
        messages: includePrivate ? supaRes.store.messages : localStore.messages
      };
      await writeUnionStoreAtomic(merged).catch(() => void 0);
      return merged;
    }
    if (supaRes.tablesReady && !supaRes.hasMainRow && hasSecretKey) {
      await syncUnionStoreToSupabase(localStore).catch((err) => {
        console.warn("Initial Supabase seed skipped:", err instanceof Error ? err.message : err);
      });
    }
  }
  return localStore;
}
function mutateUnionStore(fn) {
  const run = storeQueue.then(async () => {
    const store = await readUnionStore({ includePrivate: true });
    const result = await fn(store);
    await writeUnionStoreAtomic(store);
    if (getSupabaseConfig().secretKey) {
      const status = await checkSupabaseStatus();
      if (status.tablesReady) {
        await syncUnionStoreToSupabase(store).catch((err) => {
          console.warn("Supabase sync skipped:", err instanceof Error ? err.message : err);
        });
      }
    }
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
  const cleanOrder = orderInput.filter((k) => VALID_SECTIONS2.has(k)).slice(0, 8);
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
async function createExpressApp() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      cloudinaryConfigured: isCloudinaryConfigured(),
      supabaseConfigured: isSupabaseConfigured()
    });
  });
  app.get("/api/union/public", async (_req, res) => {
    try {
      const store = await readUnionStore();
      const committee = store.committee.filter((c) => c.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const gallery = store.gallery.filter((g) => g.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const events = store.events.filter((e) => e.isPublished).sort((a, b) => (b.eventDate || "").localeCompare(a.eventDate || ""));
      res.json({
        settings: store.settings,
        committee,
        gallery,
        events,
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
      if (isSupabaseConfigured() && !getSupabaseConfig().secretKey) {
        await insertContactMessageToSupabase(entry).catch(() => false);
      }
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
      await fs2.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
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
        await fs2.promises.writeFile(PASSCODE_FILE, JSON.stringify(record, null, 2), {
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
        gallery: store.gallery.filter((g) => g.isPublished).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
        events: store.events.filter((e) => e.isPublished).sort((a, b) => (b.eventDate || "").localeCompare(a.eventDate || "")),
        isPreviewMode: Boolean(store.draftSettings)
      });
    } catch {
      res.status(500).json({ error: "Failed to load draft preview." });
    }
  });
  app.get("/api/admin/union", requireAdminAuth, async (_req, res) => {
    try {
      const [store, supabaseStatus] = await Promise.all([
        readUnionStore({ includePrivate: true }),
        checkSupabaseStatus()
      ]);
      const committee = [...store.committee].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const gallery = [...store.gallery].sort(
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
        supabaseStatus,
        committee,
        gallery,
        events,
        messages
      });
    } catch {
      res.status(500).json({ error: "Failed to load admin data." });
    }
  });
  app.get("/api/admin/supabase/status", requireAdminAuth, async (_req, res) => {
    try {
      const status = await checkSupabaseStatus();
      res.json({
        status,
        schemaSql: getSupabaseSchemaSql()
      });
    } catch {
      res.status(500).json({ error: "Failed to inspect Supabase connection." });
    }
  });
  app.post("/api/admin/supabase/sync", requireAdminAuth, async (_req, res) => {
    try {
      const status = await checkSupabaseStatus();
      if (!status.configured) {
        res.status(400).json({ error: "Supabase project URL and key are not configured." });
        return;
      }
      if (!status.tablesReady) {
        res.status(400).json({
          error: "Supabase tables are not created yet. Copy and run the SQL schema in your Supabase SQL Editor first."
        });
        return;
      }
      if (!status.hasSecretKey) {
        res.status(400).json({
          error: "Add SUPABASE_SECRET_KEY in Settings -> Secrets so the server can write database records to Supabase."
        });
        return;
      }
      const localStore = await readLocalOrCloudUnionStore();
      await syncUnionStoreToSupabase(localStore);
      const updatedStatus = await checkSupabaseStatus();
      res.json({
        ok: true,
        message: "Synced all union database tables to Supabase.",
        status: updatedStatus
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : "Failed to sync database to Supabase."
      });
    }
  });
  app.post("/api/admin/supabase/pull", requireAdminAuth, async (_req, res) => {
    try {
      const status = await checkSupabaseStatus();
      if (!status.configured || !status.tablesReady) {
        res.status(400).json({ error: "Supabase tables are not ready yet." });
        return;
      }
      const resData = await readUnionStoreFromSupabase({
        includePrivate: status.hasSecretKey
      });
      if (!resData.hasMainRow || !resData.store) {
        res.json({
          ok: true,
          restored: false,
          message: "No records found in Supabase yet. Click Push Website Data to seed your tables."
        });
        return;
      }
      const localStore = await readLocalOrCloudUnionStore();
      const merged = {
        ...resData.store,
        draftSettings: status.hasSecretKey ? resData.store.draftSettings : localStore.draftSettings,
        messages: status.hasSecretKey ? resData.store.messages : localStore.messages
      };
      await writeUnionStoreAtomic(merged);
      if (isCloudinaryConfigured()) {
        await uploadPrivateJsonToCloudinary(CLOUDINARY_STORE_PUBLIC_ID, merged).catch(
          () => void 0
        );
      }
      res.json({
        ok: true,
        restored: true,
        message: "Pulled latest database records from Supabase.",
        status: await checkSupabaseStatus()
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : "Failed to pull from Supabase."
      });
    }
  });
  app.get("/api/admin/storage-status", requireAdminAuth, (_req, res) => {
    res.json({
      provider: "cloudinary",
      configured: isCloudinaryConfigured()
    });
  });
  app.post(
    "/api/admin/store/restore-from-cloud",
    requireAdminAuth,
    async (_req, res) => {
      try {
        const cfg = ensureCloudinaryConfigured();
        if (!cfg) {
          res.status(503).json({
            error: "Cloudinary cloud storage is not connected. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings \u2192 Secrets."
          });
          return;
        }
        const cloudStore = await downloadPrivateJsonFromCloudinary(
          CLOUDINARY_STORE_PUBLIC_ID
        );
        if (!cloudStore) {
          res.json({
            ok: true,
            restored: false,
            message: "No saved data backup was found on this Cloudinary account yet."
          });
          return;
        }
        const normalized = normalizeUnionStore(cloudStore);
        await writeUnionStoreAtomic(normalized);
        res.json({
          ok: true,
          restored: true,
          message: "Restored saved photos and texts from Cloudinary."
        });
      } catch (err) {
        const detail = extractSafeCloudinaryError(err);
        res.status(502).json({
          error: detail ? formatCloudinaryGuidance(detail) : "Failed to restore from Cloudinary."
        });
      }
    }
  );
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
        store.gallery = nextStore.gallery;
        store.events = nextStore.events;
        store.messages = nextStore.messages;
      });
      const markerFile = path2.resolve(
        DATA_DIR,
        `.cloudinary-synced-${cfg.cloud_name.replace(/[^a-z0-9_-]/gi, "_")}`
      );
      await fs2.promises.writeFile(markerFile, (/* @__PURE__ */ new Date()).toISOString(), { mode: 384 });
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
        const targetPath = path2.resolve(UPLOADS_DIR, folder, filename);
        if (targetPath.startsWith(UPLOADS_DIR + path2.sep) && fs2.existsSync(targetPath)) {
          await fs2.promises.unlink(targetPath);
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
  return app;
}
async function startServer() {
  const app = await createExpressApp();
  const httpServer = http.createServer(app);
  if (process.env.NODE_ENV !== "production") {
    const vitePkg = ["v", "i", "t", "e"].join("");
    const { createServer: createViteServer } = await import(
      /* @vite-ignore */
      vitePkg
    );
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
    const distDir = path2.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path2.join(distDir, "index.html"));
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`ZAAD Students Union server running on http://0.0.0.0:${PORT}`);
    void syncSeedToNewCloudinaryOnStartup();
  });
}
if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error("Fatal server startup error:", err);
    process.exit(1);
  });
}
export {
  createExpressApp
};
