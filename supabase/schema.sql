-- ==============================================================
-- CINEVERSE SUPABASE SCHEMA
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/hreiomdmiqqazuxlvyep/sql)
-- ==============================================================

-- 1. Create Watch History Table
CREATE TABLE IF NOT EXISTS public.watch_history (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    history_key TEXT NOT NULL,
    media_id BIGINT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    title TEXT NOT NULL,
    poster_path TEXT,
    backdrop_path TEXT,
    vote_average NUMERIC DEFAULT 0,
    season INTEGER,
    episode INTEGER,
    episode_title TEXT,
    watched_at TIMESTAMPTZ DEFAULT NOW(),
    last_watched_at TIMESTAMPTZ DEFAULT NOW(),
    progress INTEGER DEFAULT 0,
    duration INTEGER DEFAULT 0,
    progress_percentage INTEGER DEFAULT 0,
    CONSTRAINT unique_user_history_key UNIQUE (user_id, history_key)
);

-- Index for fast user queries
CREATE INDEX IF NOT EXISTS idx_watch_history_user ON public.watch_history (user_id, last_watched_at DESC);
CREATE INDEX IF NOT EXISTS idx_watch_history_user_key ON public.watch_history (user_id, history_key);

-- Enable RLS and open policies for anon key
ALTER TABLE public.watch_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon and authenticated all on watch_history"
ON public.watch_history
FOR ALL
USING (true)
WITH CHECK (true);


-- 2. Create Watchlist Table
CREATE TABLE IF NOT EXISTS public.watchlist (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    media_id BIGINT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    title TEXT NOT NULL,
    poster_path TEXT,
    backdrop_path TEXT,
    vote_average NUMERIC DEFAULT 0,
    release_date TEXT,
    overview TEXT,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_watchlist UNIQUE (user_id, media_id, media_type)
);

-- Index for fast user watchlist queries
CREATE INDEX IF NOT EXISTS idx_watchlist_user ON public.watchlist (user_id, added_at DESC);

-- Enable RLS and open policies for anon key
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon and authenticated all on watchlist"
ON public.watchlist
FOR ALL
USING (true)
WITH CHECK (true);


-- 3. Create Favorites Table
CREATE TABLE IF NOT EXISTS public.favorites (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    media_id BIGINT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    title TEXT NOT NULL,
    poster_path TEXT,
    backdrop_path TEXT,
    vote_average NUMERIC DEFAULT 0,
    release_date TEXT,
    overview TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_favorite UNIQUE (user_id, media_id, media_type)
);

-- Index for fast user favorites queries
CREATE INDEX IF NOT EXISTS idx_favorites_user ON public.favorites (user_id, created_at DESC);

-- Enable RLS and open policies for anon key
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon and authenticated all on favorites"
ON public.favorites
FOR ALL
USING (true)
WITH CHECK (true);


-- 4. User Profiles Table (Account-Level Cross-Device Synchronization)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    username TEXT,
    name TEXT,
    avatar_url TEXT,
    banner_url TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_id ON public.profiles (id);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on profiles"
ON public.profiles
FOR SELECT
USING (true);

CREATE POLICY "Allow users to insert own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Allow users to update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Allow users to delete own profile"
ON public.profiles
FOR DELETE
TO authenticated
USING (auth.uid() = id);

-- 5. Storage Bucket for User Profiles
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'profiles',
    'profiles',
    true,
    52428800, -- 50MB limit
    ARRAY[
        'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif',
        'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 52428800,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Public read on profiles storage"
ON storage.objects FOR SELECT
USING (bucket_id = 'profiles');

CREATE POLICY "Authenticated users can upload own profile media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'profiles');

CREATE POLICY "Authenticated users can update own profile media"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'profiles');

CREATE POLICY "Authenticated users can delete own profile media"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'profiles');

