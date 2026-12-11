-- ZAAD Students Union — Supabase PostgreSQL Database Schema (Database Management Only)
-- Run this script once in your Supabase Dashboard -> SQL Editor.

CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY CHECK (id IN ('main', 'draft')),
  union_name TEXT NOT NULL DEFAULT 'ZAAD Students Union',
  tagline TEXT NOT NULL DEFAULT '',
  hero_description TEXT NOT NULL DEFAULT '',
  hero_badge_title TEXT NOT NULL DEFAULT '',
  hero_badge_subtitle TEXT NOT NULL DEFAULT '',
  hero_bg_image TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  about_history TEXT NOT NULL DEFAULT '',
  about_vision TEXT NOT NULL DEFAULT '',
  about_mission TEXT NOT NULL DEFAULT '',
  about_values TEXT NOT NULL DEFAULT '',
  about_image TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  institution_info TEXT NOT NULL DEFAULT '',
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  section_order JSONB NOT NULL DEFAULT '["hero","about","committee","leaders","events","gallery","contact"]'::jsonb,
  section_visibility JSONB NOT NULL DEFAULT '{"hero":true,"about":true,"committee":true,"leaders":true,"events":true,"gallery":true,"contact":true}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.committee_members (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  position TEXT NOT NULL,
  is_president BOOLEAN NOT NULL DEFAULT FALSE,
  biography TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.gallery_images (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  image_url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  event_date TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  poster_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'completed')),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id TEXT PRIMARY KEY,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security across all tables
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.committee_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Public read-only access for published site content (drafts & messages stay private)
DROP POLICY IF EXISTS "Public read main settings" ON public.site_settings;
CREATE POLICY "Public read main settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (id = 'main');

DROP POLICY IF EXISTS "Public read published committee" ON public.committee_members;
CREATE POLICY "Public read published committee"
  ON public.committee_members FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Public read published gallery" ON public.gallery_images;
CREATE POLICY "Public read published gallery"
  ON public.gallery_images FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Public read published events" ON public.events;
CREATE POLICY "Public read published events"
  ON public.events FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

-- Allow visitors to submit contact messages without exposing inbox rows publicly
DROP POLICY IF EXISTS "Public insert contact messages" ON public.contact_messages;
CREATE POLICY "Public insert contact messages"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(sender_name) > 0
    AND char_length(sender_email) > 0
    AND char_length(subject) > 0
    AND char_length(message) > 0
  );

-- Remove deprecated leaders table if previously created
DROP TABLE IF EXISTS public.leaders CASCADE;

-- Table-level PostgreSQL grants required alongside Row Level Security
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.site_settings, public.committee_members, public.gallery_images, public.events TO anon, authenticated;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT ALL ON public.site_settings, public.committee_members, public.gallery_images, public.events, public.contact_messages TO service_role;

