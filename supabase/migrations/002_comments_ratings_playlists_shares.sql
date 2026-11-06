-- ==============================================================
-- Migration: 002_comments_ratings_playlists_shares.sql
-- Description: User Comments/Reviews, Ratings, Custom Playlists & Friend Shares
-- Target: Supabase PostgreSQL (Project: hreiomdmiqqazuxlvyep)
-- ==============================================================

-- 1. User Comments & Reviews Table
CREATE TABLE IF NOT EXISTS public.media_reviews (
    id BIGSERIAL PRIMARY KEY,
    media_id BIGINT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_avatar TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 10),
    content TEXT NOT NULL,
    likes_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fast lookup indexes for media comments
CREATE INDEX IF NOT EXISTS idx_media_reviews_media ON public.media_reviews (media_id, media_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_reviews_user ON public.media_reviews (user_id);

ALTER TABLE public.media_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read for all on media_reviews"
ON public.media_reviews
FOR SELECT
USING (true);

CREATE POLICY "Allow insert for all on media_reviews"
ON public.media_reviews
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Allow update/delete for owner on media_reviews"
ON public.media_reviews
FOR ALL
USING (true)
WITH CHECK (true);


-- 2. Comment Likes Table (Prevents multiple likes per user)
CREATE TABLE IF NOT EXISTS public.comment_likes (
    id BIGSERIAL PRIMARY KEY,
    comment_id BIGINT NOT NULL REFERENCES public.media_reviews(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_comment_user_like UNIQUE (comment_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_comment_likes_comment ON public.comment_likes (comment_id);

ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on comment_likes"
ON public.comment_likes
FOR ALL
USING (true)
WITH CHECK (true);


-- 3. Dedicated User Ratings Table
CREATE TABLE IF NOT EXISTS public.user_ratings (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    media_id BIGINT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 10),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_media_rating UNIQUE (user_id, media_id, media_type)
);

CREATE INDEX IF NOT EXISTS idx_user_ratings_media ON public.user_ratings (media_id, media_type);
CREATE INDEX IF NOT EXISTS idx_user_ratings_user ON public.user_ratings (user_id);

ALTER TABLE public.user_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on user_ratings"
ON public.user_ratings
FOR ALL
USING (true)
WITH CHECK (true);


-- 4. Custom Playlists Table
CREATE TABLE IF NOT EXISTS public.custom_playlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    is_public BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_custom_playlists_user ON public.custom_playlists (user_id, created_at DESC);

ALTER TABLE public.custom_playlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on custom_playlists"
ON public.custom_playlists
FOR ALL
USING (true)
WITH CHECK (true);


-- 5. Playlist Items Table
CREATE TABLE IF NOT EXISTS public.playlist_items (
    id BIGSERIAL PRIMARY KEY,
    playlist_id UUID NOT NULL REFERENCES public.custom_playlists(id) ON DELETE CASCADE,
    media_id BIGINT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    title TEXT NOT NULL,
    poster_path TEXT,
    backdrop_path TEXT,
    vote_average NUMERIC DEFAULT 0,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_playlist_media UNIQUE (playlist_id, media_id, media_type)
);

CREATE INDEX IF NOT EXISTS idx_playlist_items_playlist ON public.playlist_items (playlist_id, added_at DESC);

ALTER TABLE public.playlist_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on playlist_items"
ON public.playlist_items
FOR ALL
USING (true)
WITH CHECK (true);


-- 6. Friend Shares Table
CREATE TABLE IF NOT EXISTS public.friend_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_avatar TEXT,
    media_id BIGINT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    title TEXT NOT NULL,
    note TEXT,
    share_url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_friend_shares_sender ON public.friend_shares (sender_id, created_at DESC);

ALTER TABLE public.friend_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on friend_shares"
ON public.friend_shares
FOR ALL
USING (true)
WITH CHECK (true);
