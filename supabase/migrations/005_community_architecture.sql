-- ==============================================================
-- Migration: 005_community_architecture.sql
-- Description: Complete Cineverse Community Chat & Moderation Architecture
-- Target: Supabase PostgreSQL (Project: hreiomdmiqqazuxlvyep)
-- 
-- Tables Created:
--  1. community_rooms
--  2. community_messages
--  3. community_attachments
--  4. community_reactions
--  5. community_message_reports
--  6. community_user_warnings
--  7. community_moderation_logs
--  8. community_user_mutes
--  9. community_user_blocks
-- 10. community_user_presence
-- 11. community_welcome_logs
-- 12. community_moderator_roles
-- ==============================================================

-- ──────────────────────────────────────────────────────────────
-- 1. COMMUNITY ROOMS
-- ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.community_rooms (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    is_private BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed default core rooms
INSERT INTO public.community_rooms (id, name, slug, description, is_private)
VALUES
    ('general', 'General Lounge', 'general', 'Worldwide hangout for cinephiles, hot takes & recommendations', false),
    ('anime', 'Anime & Manga', 'anime', 'Seasonal episodes, hype fights, studio news & theories', false),
    ('theories', 'Theories & Spoilers', 'theories', 'Deep dives, hidden Easter eggs, and crazy plot twists', false),
    ('memes', 'Memes & GIFs', 'memes', 'Reaction GIFs, movie humor, and laugh-out-loud moments', false)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- ──────────────────────────────────────────────────────────────
-- 12. COMMUNITY MODERATOR ROLES (Declared early for RLS helpers)
-- ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.community_moderator_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('moderator', 'admin')),
    assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_role UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_comm_mod_roles_user ON public.community_moderator_roles (user_id);

-- Helper function to check moderator privileges
CREATE OR REPLACE FUNCTION public.is_community_moderator(check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.community_moderator_roles
        WHERE user_id = check_user_id AND role IN ('moderator', 'admin')
    );
$$;

-- ──────────────────────────────────────────────────────────────
-- 2. COMMUNITY MESSAGES
-- ──────────────────────────────────────────────────────────────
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

-- ──────────────────────────────────────────────────────────────
-- 3. COMMUNITY ATTACHMENTS
-- ──────────────────────────────────────────────────────────────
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

-- ──────────────────────────────────────────────────────────────
-- 4. COMMUNITY REACTIONS
-- ──────────────────────────────────────────────────────────────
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

-- ──────────────────────────────────────────────────────────────
-- 5. COMMUNITY MESSAGE REPORTS
-- ──────────────────────────────────────────────────────────────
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
CREATE INDEX IF NOT EXISTS idx_comm_reports_msg ON public.community_message_reports (message_id);

-- ──────────────────────────────────────────────────────────────
-- 6. COMMUNITY USER WARNINGS
-- ──────────────────────────────────────────────────────────────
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

-- ──────────────────────────────────────────────────────────────
-- 7. COMMUNITY MODERATION LOGS
-- ──────────────────────────────────────────────────────────────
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
CREATE INDEX IF NOT EXISTS idx_comm_mod_logs_mod ON public.community_moderation_logs (moderator_id, created_at DESC);

-- ──────────────────────────────────────────────────────────────
-- 8. COMMUNITY USER MUTES
-- ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.community_user_mutes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    room_id TEXT REFERENCES public.community_rooms(id) ON DELETE CASCADE, -- NULL means global mute
    muted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    muted_until TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comm_mutes_user ON public.community_user_mutes (user_id, muted_until);

-- ──────────────────────────────────────────────────────────────
-- 9. COMMUNITY USER BLOCKS
-- ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.community_user_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blocker_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    blocked_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_comm_block UNIQUE (blocker_id, blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_comm_blocks_pair ON public.community_user_blocks (blocker_id, blocked_id);

-- ──────────────────────────────────────────────────────────────
-- 10. COMMUNITY USER PRESENCE
-- ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.community_user_presence (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    room_id TEXT REFERENCES public.community_rooms(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'online' CHECK (status IN ('online', 'idle', 'offline')),
    last_seen TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comm_presence_room ON public.community_user_presence (room_id, last_seen DESC);

-- ──────────────────────────────────────────────────────────────
-- 11. COMMUNITY WELCOME LOGS
-- ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.community_welcome_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    room_id TEXT NOT NULL REFERENCES public.community_rooms(id) ON DELETE CASCADE,
    welcomed_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_comm_welcome UNIQUE (user_id, room_id)
);

CREATE INDEX IF NOT EXISTS idx_comm_welcome_user ON public.community_welcome_logs (user_id, room_id);


-- ──────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ──────────────────────────────────────────────────────────────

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

-- 1. community_rooms
DROP POLICY IF EXISTS "Public read on community_rooms" ON public.community_rooms;
CREATE POLICY "Public read on community_rooms"
ON public.community_rooms FOR SELECT USING (true);

-- 2. community_messages
DROP POLICY IF EXISTS "Public read on active community_messages" ON public.community_messages;
CREATE POLICY "Public read on active community_messages"
ON public.community_messages FOR SELECT
USING (is_deleted = false OR is_community_moderator(auth.uid()) OR user_id = auth.uid());

DROP POLICY IF EXISTS "Authenticated users can insert community_messages" ON public.community_messages;

CREATE POLICY "Authenticated users can insert community_messages"
ON public.community_messages FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
        SELECT 1 FROM public.community_user_mutes
        WHERE user_id = auth.uid()
          AND (room_id IS NULL OR room_id = community_messages.room_id)
          AND muted_until > NOW()
    )
);

DROP POLICY IF EXISTS "Authors or moderators can update own messages" ON public.community_messages;

CREATE POLICY "Authors or moderators can update own messages"
ON public.community_messages FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR is_community_moderator(auth.uid()))
WITH CHECK (auth.uid() = user_id OR is_community_moderator(auth.uid()));

DROP POLICY IF EXISTS "Authors or moderators can delete messages" ON public.community_messages;

CREATE POLICY "Authors or moderators can delete messages"
ON public.community_messages FOR DELETE
TO authenticated
USING (auth.uid() = user_id OR is_community_moderator(auth.uid()));

-- 3. community_attachments
DROP POLICY IF EXISTS "Public read on community_attachments" ON public.community_attachments;
CREATE POLICY "Public read on community_attachments"
ON public.community_attachments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Message author can insert attachments" ON public.community_attachments;

CREATE POLICY "Message author can insert attachments"
ON public.community_attachments FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.community_messages
        WHERE id = community_attachments.message_id
          AND user_id = auth.uid()
    )
);

-- 4. community_reactions
DROP POLICY IF EXISTS "Public read on community_reactions" ON public.community_reactions;
CREATE POLICY "Public read on community_reactions"
ON public.community_reactions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert reactions" ON public.community_reactions;

CREATE POLICY "Authenticated users can insert reactions"
ON public.community_reactions FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove their own reactions" ON public.community_reactions;

CREATE POLICY "Users can remove their own reactions"
ON public.community_reactions FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 5. community_message_reports
DROP POLICY IF EXISTS "Users can insert reports" ON public.community_message_reports;
CREATE POLICY "Users can insert reports"
ON public.community_message_reports FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Moderators and reporter can view reports" ON public.community_message_reports;

CREATE POLICY "Moderators and reporter can view reports"
ON public.community_message_reports FOR SELECT
TO authenticated
USING (auth.uid() = reporter_id OR is_community_moderator(auth.uid()));

DROP POLICY IF EXISTS "Moderators can update reports" ON public.community_message_reports;

CREATE POLICY "Moderators can update reports"
ON public.community_message_reports FOR UPDATE
TO authenticated
USING (is_community_moderator(auth.uid()))
WITH CHECK (is_community_moderator(auth.uid()));

-- 6. community_user_warnings
DROP POLICY IF EXISTS "Users can view own warnings, moderators can view all" ON public.community_user_warnings;
CREATE POLICY "Users can view own warnings, moderators can view all"
ON public.community_user_warnings FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR is_community_moderator(auth.uid()));

DROP POLICY IF EXISTS "Moderators can insert warnings" ON public.community_user_warnings;

CREATE POLICY "Moderators can insert warnings"
ON public.community_user_warnings FOR INSERT
TO authenticated
WITH CHECK (is_community_moderator(auth.uid()));

-- 7. community_moderation_logs
DROP POLICY IF EXISTS "Moderators can view moderation logs" ON public.community_moderation_logs;
CREATE POLICY "Moderators can view moderation logs"
ON public.community_moderation_logs FOR SELECT
TO authenticated
USING (is_community_moderator(auth.uid()));

DROP POLICY IF EXISTS "Moderators can insert moderation logs" ON public.community_moderation_logs;

CREATE POLICY "Moderators can insert moderation logs"
ON public.community_moderation_logs FOR INSERT
TO authenticated
WITH CHECK (is_community_moderator(auth.uid()));

-- 8. community_user_mutes
DROP POLICY IF EXISTS "Users can view own mute status, moderators can view all" ON public.community_user_mutes;
CREATE POLICY "Users can view own mute status, moderators can view all"
ON public.community_user_mutes FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR is_community_moderator(auth.uid()));

DROP POLICY IF EXISTS "Moderators can manage mutes" ON public.community_user_mutes;

CREATE POLICY "Moderators can manage mutes"
ON public.community_user_mutes FOR ALL
TO authenticated
USING (is_community_moderator(auth.uid()))
WITH CHECK (is_community_moderator(auth.uid()));

-- 9. community_user_blocks
DROP POLICY IF EXISTS "Users can view and manage their own blocks" ON public.community_user_blocks;
CREATE POLICY "Users can view and manage their own blocks"
ON public.community_user_blocks FOR ALL
TO authenticated
USING (auth.uid() = blocker_id)
WITH CHECK (auth.uid() = blocker_id);

-- 10. community_user_presence
DROP POLICY IF EXISTS "Public read on presence" ON public.community_user_presence;
CREATE POLICY "Public read on presence"
ON public.community_user_presence FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users update own presence" ON public.community_user_presence;

CREATE POLICY "Users update own presence"
ON public.community_user_presence FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 11. community_welcome_logs
DROP POLICY IF EXISTS "Users and moderators can view welcome logs" ON public.community_welcome_logs;
CREATE POLICY "Users and moderators can view welcome logs"
ON public.community_welcome_logs FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR is_community_moderator(auth.uid()));

DROP POLICY IF EXISTS "Users can insert own welcome log" ON public.community_welcome_logs;

CREATE POLICY "Users can insert own welcome log"
ON public.community_welcome_logs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 12. community_moderator_roles
DROP POLICY IF EXISTS "Public read on moderator roles" ON public.community_moderator_roles;
CREATE POLICY "Public read on moderator roles"
ON public.community_moderator_roles FOR SELECT USING (true);


-- ──────────────────────────────────────────────────────────────
-- DATABASE TRANSACTIONS & SECURE SERVER-SIDE FUNCTIONS
-- ──────────────────────────────────────────────────────────────

-- 1. Function: Post Community Message with Server-Side Moderation, Anti-Spam & Transaction
CREATE OR REPLACE FUNCTION public.post_community_message_tx(
    p_room_id TEXT,
    p_content TEXT,
    p_reply_to_id UUID DEFAULT NULL,
    p_attachments JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID;
    v_trimmed_content TEXT;
    v_msg_id UUID;
    v_mute_record RECORD;
    v_recent_count INT;
    v_attachment RECORD;
    v_result JSONB;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to post messages.';
    END IF;

    v_trimmed_content := TRIM(p_content);
    IF (v_trimmed_content = '' OR v_trimmed_content IS NULL) AND (p_attachments IS NULL OR jsonb_array_length(p_attachments) = 0) THEN
        RAISE EXCEPTION 'Message content or attachment is required.';
    END IF;

    -- Check if user is currently muted in this room or globally
    SELECT * INTO v_mute_record
    FROM public.community_user_mutes
    WHERE user_id = v_user_id
      AND (room_id IS NULL OR room_id = p_room_id)
      AND muted_until > NOW()
    ORDER BY muted_until DESC
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION 'You are currently muted until % for: %', v_mute_record.muted_until, v_mute_record.reason;
    END IF;

    -- Anti-Spam Rate Limiting: Maximum 5 messages per 10 seconds per user
    SELECT COUNT(*) INTO v_recent_count
    FROM public.community_messages
    WHERE user_id = v_user_id
      AND created_at > (NOW() - INTERVAL '10 seconds');

    IF v_recent_count >= 5 THEN
        -- Auto-log spam behavior into moderation logs
        INSERT INTO public.community_moderation_logs (moderator_id, target_user_id, action, reason, metadata)
        VALUES (NULL, v_user_id, 'auto_flag', 'Automated rate limit spam detection triggered', jsonb_build_object('recent_count', v_recent_count, 'room_id', p_room_id));

        RAISE EXCEPTION 'Rate limit exceeded: please slow down your messaging.';
    END IF;

    -- Atomic Insert of Message
    INSERT INTO public.community_messages (room_id, user_id, content, reply_to_id, created_at)
    VALUES (p_room_id, v_user_id, v_trimmed_content, p_reply_to_id, NOW())
    RETURNING id INTO v_msg_id;

    -- Insert attachments if provided
    IF p_attachments IS NOT NULL AND jsonb_array_length(p_attachments) > 0 THEN
        FOR v_attachment IN SELECT * FROM jsonb_to_recordset(p_attachments) AS (
            file_type TEXT,
            file_url TEXT,
            thumbnail_url TEXT,
            metadata JSONB
        )
        LOOP
            INSERT INTO public.community_attachments (message_id, file_type, file_url, thumbnail_url, metadata)
            VALUES (v_msg_id, v_attachment.file_type, v_attachment.file_url, v_attachment.thumbnail_url, COALESCE(v_attachment.metadata, '{}'::jsonb));
        END LOOP;
    END IF;

    -- Retrieve complete message with author profile and attachments
    SELECT jsonb_build_object(
        'id', m.id,
        'room_id', m.room_id,
        'user_id', m.user_id,
        'content', m.content,
        'reply_to_id', m.reply_to_id,
        'is_pinned', m.is_pinned,
        'created_at', m.created_at,
        'user_name', COALESCE(p.username, p.name, 'Cinephile'),
        'user_avatar', p.avatar_url,
        'attachments', COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
                'id', a.id,
                'file_type', a.file_type,
                'file_url', a.file_url,
                'thumbnail_url', a.thumbnail_url
            ))
            FROM public.community_attachments a
            WHERE a.message_id = m.id
        ), '[]'::jsonb)
    ) INTO v_result
    FROM public.community_messages m
    LEFT JOIN public.profiles p ON p.id = m.user_id
    WHERE m.id = v_msg_id;

    RETURN v_result;
END;
$$;

-- 2. Function: Welcome User Only Once Per Room
CREATE OR REPLACE FUNCTION public.welcome_community_user(p_room_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID;
    v_already_welcomed BOOLEAN;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'is_first_welcome', false, 'error', 'Not authenticated');
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.community_welcome_logs
        WHERE user_id = v_user_id AND room_id = p_room_id
    ) INTO v_already_welcomed;

    IF NOT v_already_welcomed THEN
        INSERT INTO public.community_welcome_logs (user_id, room_id, welcomed_at)
        VALUES (v_user_id, p_room_id, NOW())
        ON CONFLICT (user_id, room_id) DO NOTHING;

        RETURN jsonb_build_object('success', true, 'is_first_welcome', true);
    END IF;

    RETURN jsonb_build_object('success', true, 'is_first_welcome', false);
END;
$$;

-- 3. Function: Toggle Message Reaction Atomically
CREATE OR REPLACE FUNCTION public.toggle_community_reaction(p_message_id UUID, p_emoji TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID;
    v_exists BOOLEAN;
    v_reaction_counts JSONB;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to react.';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.community_reactions
        WHERE message_id = p_message_id AND user_id = v_user_id AND emoji = p_emoji
    ) INTO v_exists;

    IF v_exists THEN
        DELETE FROM public.community_reactions
        WHERE message_id = p_message_id AND user_id = v_user_id AND emoji = p_emoji;
    ELSE
        INSERT INTO public.community_reactions (message_id, user_id, emoji, created_at)
        VALUES (p_message_id, v_user_id, p_emoji, NOW())
        ON CONFLICT (message_id, user_id, emoji) DO NOTHING;
    END IF;

    SELECT COALESCE(jsonb_object_agg(emoji, count), '{}'::jsonb) INTO v_reaction_counts
    FROM (
        SELECT emoji, COUNT(*) AS count
        FROM public.community_reactions
        WHERE message_id = p_message_id
        GROUP BY emoji
    ) s;

    RETURN jsonb_build_object(
        'success', true,
        'action', CASE WHEN v_exists THEN 'removed' ELSE 'added' END,
        'reactions', v_reaction_counts
    );
END;
$$;

-- 4. Function: Report Message with Reason
CREATE OR REPLACE FUNCTION public.report_community_message(p_message_id UUID, p_reason TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to report messages.';
    END IF;

    INSERT INTO public.community_message_reports (message_id, reporter_id, reason, status, created_at)
    VALUES (p_message_id, v_user_id, TRIM(p_reason), 'pending', NOW())
    ON CONFLICT (message_id, reporter_id) DO UPDATE SET
        reason = EXCLUDED.reason,
        created_at = NOW();

    RETURN jsonb_build_object('success', true);
END;
$$;

-- 5. Function: Moderator Mute User with Automatic Logging
CREATE OR REPLACE FUNCTION public.mute_community_user_tx(
    p_target_user_id UUID,
    p_room_id TEXT,
    p_duration_minutes INT,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_mod_id UUID;
    v_muted_until TIMESTAMPTZ;
BEGIN
    v_mod_id := auth.uid();
    IF NOT public.is_community_moderator(v_mod_id) THEN
        RAISE EXCEPTION 'Access denied: Moderator privileges required.';
    END IF;

    v_muted_until := NOW() + (p_duration_minutes || ' minutes')::INTERVAL;

    -- Insert mute record
    INSERT INTO public.community_user_mutes (user_id, room_id, muted_by, reason, muted_until, created_at)
    VALUES (p_target_user_id, p_room_id, v_mod_id, p_reason, v_muted_until, NOW());

    -- Insert moderation audit log
    INSERT INTO public.community_moderation_logs (moderator_id, target_user_id, action, reason, metadata, created_at)
    VALUES (
        v_mod_id,
        p_target_user_id,
        'mute',
        p_reason,
        jsonb_build_object('room_id', p_room_id, 'duration_minutes', p_duration_minutes, 'muted_until', v_muted_until),
        NOW()
    );

    RETURN jsonb_build_object('success', true, 'muted_until', v_muted_until);
END;
$$;

-- 6. Function: Moderator Warn User with Automatic Logging
CREATE OR REPLACE FUNCTION public.warn_community_user_tx(
    p_target_user_id UUID,
    p_reason TEXT,
    p_severity TEXT DEFAULT 'low'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_mod_id UUID;
BEGIN
    v_mod_id := auth.uid();
    IF NOT public.is_community_moderator(v_mod_id) THEN
        RAISE EXCEPTION 'Access denied: Moderator privileges required.';
    END IF;

    INSERT INTO public.community_user_warnings (user_id, moderator_id, reason, severity, created_at)
    VALUES (p_target_user_id, v_mod_id, p_reason, p_severity, NOW());

    INSERT INTO public.community_moderation_logs (moderator_id, target_user_id, action, reason, metadata, created_at)
    VALUES (v_mod_id, p_target_user_id, 'warn', p_reason, jsonb_build_object('severity', p_severity), NOW());

    RETURN jsonb_build_object('success', true);
END;
$$;

-- ──────────────────────────────────────────────────────────────
-- SUPABASE REALTIME CONFIGURATION
-- ──────────────────────────────────────────────────────────────
-- Add community tables to Supabase Realtime publication
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.community_messages;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.community_reactions;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.community_user_presence;
EXCEPTION WHEN OTHERS THEN
    -- Publication may already contain table or Realtime handled by replication
    NULL;
END;
$$;
