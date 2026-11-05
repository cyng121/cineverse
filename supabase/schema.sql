-- ==============================================================
-- CINEVERSE SUPABASE SCHEMA
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/hreiomdmiqqazuxlvyep/sql)
-- ==============================================================

-- 1. Create Watch History Table
CREATE TABLE IF NOT EXISTS public.watch_history (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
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
    CONSTRAINT unique_user_watch UNIQUE (user_id, media_id, media_type, season, episode)
);

-- Index for fast user queries
CREATE INDEX IF NOT EXISTS idx_watch_history_user ON public.watch_history (user_id, watched_at DESC);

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

