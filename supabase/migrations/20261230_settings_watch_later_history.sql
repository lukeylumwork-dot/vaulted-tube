-- Settings, Watch later and History. Only adds columns, so existing rows keep
-- their values. The owner-only policies on both tables already cover them.
alter table public.user_preferences
  add column if not exists settings jsonb not null default '{}'::jsonb;

alter table public.videos
  add column if not exists watch_later_at timestamptz,
  add column if not exists last_watched_at timestamptz;
