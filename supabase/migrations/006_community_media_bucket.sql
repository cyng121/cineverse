-- ==============================================================
-- Migration: 006_community_media_bucket.sql
-- Description: Public Storage bucket for community chat images/GIFs.
-- Users can only upload into their own folder (<user_id>/...).
-- Safe to re-run.
-- ==============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'community-media',
    'community-media',
    true,
    5242880, -- 5MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read community media" ON storage.objects;
DROP POLICY IF EXISTS "Users upload own community media" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own community media" ON storage.objects;

CREATE POLICY "Public read community media"
ON storage.objects FOR SELECT
USING (bucket_id = 'community-media');

CREATE POLICY "Users upload own community media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'community-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users delete own community media"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'community-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
);
