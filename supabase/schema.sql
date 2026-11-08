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


-- 6. Community Chat & Moderation Architecture (12 Tables & Security Functions)
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/hreiomdmiqqazuxlvyep/sql

-- 1. community_rooms
CREATE TABLE IF NOT EXISTS public.community_rooms (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    is_private BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.community_rooms (id, name, slug, description, is_private)
VALUES
    ('general', 'General Lounge', 'general', 'Worldwide hangout for cinephiles, hot takes & recommendations', false),
    ('anime', 'Anime & Manga', 'anime', 'Seasonal episodes, hype fights, studio news & theories', false),
    ('theories', 'Theories & Spoilers', 'theories', 'Deep dives, hidden Easter eggs, and crazy plot twists', false),
    ('memes', 'Memes & GIFs', 'memes', 'Reaction GIFs, movie humor, and laugh-out-loud moments', false)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- 12. community_moderator_roles
CREATE TABLE IF NOT EXISTS public.community_moderator_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('moderator', 'admin')),
    assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_role UNIQUE (user_id, role)
);
CREATE INDEX IF NOT EXISTS idx_comm_mod_roles_user ON public.community_moderator_roles (user_id);

CREATE OR REPLACE FUNCTION public.is_community_moderator(check_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.community_moderator_roles
        WHERE user_id = check_user_id AND role IN ('moderator', 'admin')
    );
$$;

-- 2. community_messages
CREATE TABLE IF NOT EXISTS public.community_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id TEXT NOT NULL REFERENCES public.community_rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    reply_to_id UUID REFERENCES public.community_messages(id) ON DELETE SET NULL,
    is_pinned BOOLEAN DEFAULT false,
    is_deleted BOOLEAN DEFAULT false,
    edited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comm_msgs_room_date ON public.community_messages (room_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_comm_msgs_user_date ON public.community_messages (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comm_msgs_reply ON public.community_messages (reply_to_id);

-- 3. community_attachments
CREATE TABLE IF NOT EXISTS public.community_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES public.community_messages(id) ON DELETE CASCADE,
    file_type TEXT NOT NULL CHECK (file_type IN ('image', 'gif', 'link')),
    file_url TEXT NOT NULL,
    thumbnail_url TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comm_attach_msg ON public.community_attachments (message_id);

-- 4. community_reactions
CREATE TABLE IF NOT EXISTS public.community_reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES public.community_messages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    emoji TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_comm_reaction UNIQUE (message_id, user_id, emoji)
);
CREATE INDEX IF NOT EXISTS idx_comm_react_msg ON public.community_reactions (message_id, emoji);
CREATE INDEX IF NOT EXISTS idx_comm_react_user ON public.community_reactions (user_id);

-- 5. community_message_reports
CREATE TABLE IF NOT EXISTS public.community_message_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES public.community_messages(id) ON DELETE CASCADE,
    reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed', 'actioned')),
    reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_message_reporter UNIQUE (message_id, reporter_id)
);
CREATE INDEX IF NOT EXISTS idx_comm_reports_status ON public.community_message_reports (status, created_at DESC);

-- 6. community_user_warnings
CREATE TABLE IF NOT EXISTS public.community_user_warnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    moderator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high')),
    acknowledged_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comm_warnings_user ON public.community_user_warnings (user_id, created_at DESC);

-- 7. community_moderation_logs
CREATE TABLE IF NOT EXISTS public.community_moderation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moderator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK (action IN ('warn', 'mute', 'unmute', 'delete_message', 'ban', 'dismiss_report', 'auto_flag')),
    reason TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comm_mod_logs_target ON public.community_moderation_logs (target_user_id, created_at DESC);

-- 8. community_user_mutes
CREATE TABLE IF NOT EXISTS public.community_user_mutes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    room_id TEXT REFERENCES public.community_rooms(id) ON DELETE CASCADE,
    muted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    muted_until TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comm_mutes_user ON public.community_user_mutes (user_id, muted_until);

-- 9. community_user_blocks
CREATE TABLE IF NOT EXISTS public.community_user_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blocker_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    blocked_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_comm_block UNIQUE (blocker_id, blocked_id)
);
CREATE INDEX IF NOT EXISTS idx_comm_blocks_pair ON public.community_user_blocks (blocker_id, blocked_id);

-- 10. community_user_presence
CREATE TABLE IF NOT EXISTS public.community_user_presence (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    room_id TEXT REFERENCES public.community_rooms(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'online' CHECK (status IN ('online', 'idle', 'offline')),
    last_seen TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comm_presence_room ON public.community_user_presence (room_id, last_seen DESC);

-- 11. community_welcome_logs
CREATE TABLE IF NOT EXISTS public.community_welcome_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    room_id TEXT NOT NULL REFERENCES public.community_rooms(id) ON DELETE CASCADE,
    welcomed_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_comm_welcome UNIQUE (user_id, room_id)
);
CREATE INDEX IF NOT EXISTS idx_comm_welcome_user ON public.community_welcome_logs (user_id, room_id);

-- Enable RLS on all 12 tables
ALTER TABLE public.community_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_message_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_user_warnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_moderation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_user_mutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_user_presence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_welcome_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_moderator_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read on community_rooms" ON public.community_rooms;

CREATE POLICY "Public read on community_rooms" ON public.community_rooms FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read on community_messages" ON public.community_messages;
CREATE POLICY "Public read on community_messages" ON public.community_messages FOR SELECT USING (is_deleted = false OR is_community_moderator(auth.uid()) OR user_id = auth.uid());
DROP POLICY IF EXISTS "Authenticated insert community_messages" ON public.community_messages;
CREATE POLICY "Authenticated insert community_messages" ON public.community_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Author/mod update community_messages" ON public.community_messages;
CREATE POLICY "Author/mod update community_messages" ON public.community_messages FOR UPDATE TO authenticated USING (auth.uid() = user_id OR is_community_moderator(auth.uid()));
DROP POLICY IF EXISTS "Author/mod delete community_messages" ON public.community_messages;
CREATE POLICY "Author/mod delete community_messages" ON public.community_messages FOR DELETE TO authenticated USING (auth.uid() = user_id OR is_community_moderator(auth.uid()));
DROP POLICY IF EXISTS "Public read on community_attachments" ON public.community_attachments;
CREATE POLICY "Public read on community_attachments" ON public.community_attachments FOR SELECT USING (true);
DROP POLICY IF EXISTS "Author insert attachments" ON public.community_attachments;
CREATE POLICY "Author insert attachments" ON public.community_attachments FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.community_messages WHERE id = community_attachments.message_id AND user_id = auth.uid()));
DROP POLICY IF EXISTS "Public read reactions" ON public.community_reactions;
CREATE POLICY "Public read reactions" ON public.community_reactions FOR SELECT USING (true);
DROP POLICY IF EXISTS "User insert reactions" ON public.community_reactions;
CREATE POLICY "User insert reactions" ON public.community_reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "User delete reactions" ON public.community_reactions;
CREATE POLICY "User delete reactions" ON public.community_reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "User report message" ON public.community_message_reports;
CREATE POLICY "User report message" ON public.community_message_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);
DROP POLICY IF EXISTS "Mod view reports" ON public.community_message_reports;
CREATE POLICY "Mod view reports" ON public.community_message_reports FOR SELECT TO authenticated USING (auth.uid() = reporter_id OR is_community_moderator(auth.uid()));
DROP POLICY IF EXISTS "User view warnings" ON public.community_user_warnings;
CREATE POLICY "User view warnings" ON public.community_user_warnings FOR SELECT TO authenticated USING (auth.uid() = user_id OR is_community_moderator(auth.uid()));
DROP POLICY IF EXISTS "Mod view logs" ON public.community_moderation_logs;
CREATE POLICY "Mod view logs" ON public.community_moderation_logs FOR SELECT TO authenticated USING (is_community_moderator(auth.uid()));
DROP POLICY IF EXISTS "User view mutes" ON public.community_user_mutes;
CREATE POLICY "User view mutes" ON public.community_user_mutes FOR SELECT TO authenticated USING (auth.uid() = user_id OR is_community_moderator(auth.uid()));
DROP POLICY IF EXISTS "User manage blocks" ON public.community_user_blocks;
CREATE POLICY "User manage blocks" ON public.community_user_blocks FOR ALL TO authenticated USING (auth.uid() = blocker_id) WITH CHECK (auth.uid() = blocker_id);
DROP POLICY IF EXISTS "Public read presence" ON public.community_user_presence;
CREATE POLICY "Public read presence" ON public.community_user_presence FOR SELECT USING (true);
DROP POLICY IF EXISTS "User update presence" ON public.community_user_presence;
CREATE POLICY "User update presence" ON public.community_user_presence FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "User welcome logs" ON public.community_welcome_logs;
CREATE POLICY "User welcome logs" ON public.community_welcome_logs FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Public read mod roles" ON public.community_moderator_roles;
CREATE POLICY "Public read mod roles" ON public.community_moderator_roles FOR SELECT USING (true);


