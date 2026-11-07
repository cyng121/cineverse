-- ==============================================================
-- Migration: 004_watch_history_unique_dedup.sql
-- Description: Enforce One Unique Watch History Entry per Movie or Episode
-- Target: Supabase PostgreSQL (Project: hreiomdmiqqazuxlvyep)
-- ==============================================================

-- 1. Add history_key, last_watched_at, and playback progress columns
ALTER TABLE public.watch_history 
ADD COLUMN IF NOT EXISTS history_key TEXT;

ALTER TABLE public.watch_history 
ADD COLUMN IF NOT EXISTS last_watched_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.watch_history 
ADD COLUMN IF NOT EXISTS progress INTEGER DEFAULT 0;

ALTER TABLE public.watch_history 
ADD COLUMN IF NOT EXISTS duration INTEGER DEFAULT 0;

ALTER TABLE public.watch_history 
ADD COLUMN IF NOT EXISTS progress_percentage INTEGER DEFAULT 0;

-- 2. Backfill history_key for all existing rows
UPDATE public.watch_history
SET 
    history_key = CASE 
        WHEN media_type = 'movie' THEN 'movie_' || media_id::TEXT
        ELSE 'tv_' || media_id::TEXT || '_s' || COALESCE(season, 1)::TEXT || '_e' || COALESCE(episode, 1)::TEXT
    END,
    last_watched_at = COALESCE(last_watched_at, watched_at, NOW())
WHERE history_key IS NULL;

-- Make history_key NOT NULL now that it is backfilled
ALTER TABLE public.watch_history 
ALTER COLUMN history_key SET NOT NULL;

-- 3. Clean up any existing duplicate entries in Supabase
-- Keeps only the single newest watched_at entry per (user_id, history_key)
DELETE FROM public.watch_history a
USING public.watch_history b
WHERE a.id < b.id
  AND a.user_id = b.user_id
  AND a.history_key = b.history_key;

-- 4. Create Unique Constraint on (user_id, history_key)
-- This strictly guarantees zero duplicates across all devices and sessions
ALTER TABLE public.watch_history 
DROP CONSTRAINT IF EXISTS unique_user_history_key;

ALTER TABLE public.watch_history 
ADD CONSTRAINT unique_user_history_key UNIQUE (user_id, history_key);

-- 5. Drop outdated constraint if it exists (which allowed NULL collisions in Postgres)
ALTER TABLE public.watch_history 
DROP CONSTRAINT IF EXISTS unique_user_watch;

-- 6. Indexes for fast lookup and chronological sorting
CREATE INDEX IF NOT EXISTS idx_watch_history_user_key 
ON public.watch_history (user_id, history_key);

CREATE INDEX IF NOT EXISTS idx_watch_history_user_last_watched 
ON public.watch_history (user_id, last_watched_at DESC);
