-- Raise the per-file limit on the private "videos" bucket from 50MB to 1GB.
-- Must match VIDEO_MAX_BYTES in src/lib/videoStorage.ts. The project-wide limit
-- in Supabase's Storage Settings caps this, so it must be at least 1GB too.
update storage.buckets set file_size_limit = 1073741824 where id = 'videos';
