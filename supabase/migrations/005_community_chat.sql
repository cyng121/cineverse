-- ==============================================================
-- Migration: 005_community_chat.sql
-- Description: Community Live Chat Messages with channels, media & reactions
-- Target: Supabase PostgreSQL (Project: hreiomdmiqqazuxlvyep)
-- ==============================================================

CREATE TABLE IF NOT EXISTS public.community_messages (
    id TEXT PRIMARY KEY,
    channel TEXT NOT NULL DEFAULT 'general',
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_avatar TEXT,
    is_verified BOOLEAN DEFAULT false,
    content TEXT NOT NULL,
    image_url TEXT,
    gif_url TEXT,
    links JSONB,
    reactions JSONB DEFAULT '{}'::jsonb,
    reply_to JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fast lookup indexes for channel streams
CREATE INDEX IF NOT EXISTS idx_community_messages_channel ON public.community_messages (channel, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_community_messages_user ON public.community_messages (user_id);

ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on community_messages"
ON public.community_messages
FOR SELECT
USING (true);

CREATE POLICY "Allow public insert on community_messages"
ON public.community_messages
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Allow update for reactions on community_messages"
ON public.community_messages
FOR UPDATE
USING (true)
WITH CHECK (true);
