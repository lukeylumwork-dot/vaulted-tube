# Vaulted Tube

Private video library: hosted/linked video playback plus reference metadata (performers, tags, collections).

## Local Development

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a local environment file from `.env.example` and provide Supabase project credentials:

   ```sh
   cp .env.example .env
   ```

3. Start the Vite dev server:

   ```sh
   npm run dev
   ```

## Required Environment Variables

- `VITE_SUPABASE_URL`: Supabase project URL.
- `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`): Supabase anon/publishable key for browser access. `VITE_SUPABASE_ANON_KEY` wins when both are set; the publishable-key name is accepted because Lovable-managed builds inject it.

Do not use a Supabase service role key in the browser.

## Supabase

The catalog schema lives in `supabase/migrations/` (apply in filename order). `supabase/seed.sql` seeds a starter catalog: three playable, openly licensed videos (Blender Foundation open movies via Google's public sample bucket) plus performers, tags, and collections. It is idempotent — safe to re-run.

The frontend reads and writes catalog metadata through `src/lib/catalogApi.ts`.

## Private access

Only the owner's account can view, add, change or upload anything. Everyone else, signed in or not, gets nothing back.

- The owner is stored by user id in `private.vault_owner`, which the public API can't read. Row Level Security on every catalog table and on uploaded files checks against it.
- The app shows an email and password sign-in screen first, then a "no access" message if the account isn't the owner.
- **Setting or resetting the password:** enter the account's email on the sign-in screen and press "Set or reset password". The emailed link opens a screen to choose a new one. The site's address must be in the Supabase Auth redirect URLs.
- **Setting the owner:** the app has no sign-up, so add the account in the Supabase dashboard (Authentication, Users), then run this in the SQL editor with that account's user id. Until this is done, nobody has access.

  ```sql
  insert into private.vault_owner (user_id) values ('<user id>');
  ```

## Storage

Two private Supabase Storage buckets are created by migrations. Only the owner can read or write them, and files are stored under `<auth.uid>/<video-id>-<timestamp>.<ext>`:

- `thumbnails` (`20260522_thumbnails_storage_foundation.sql`): images up to 5MB (jpeg/png/webp).
- `videos` (`20260719_videos_storage_foundation.sql`, limit raised in `20261229_videos_size_limit.sql`): video files up to 1GB (mp4/webm/ogg/quicktime).

## Playback and hosting

- A video plays on its detail page when it has either an external `video_url` or a hosted `video_storage_path`. The external URL takes precedence when both are set.
- The Library page (`/dashboard`) supports both options per item: paste an external URL, or upload a video file (stored in the `videos` bucket via `src/lib/videoStorage.ts`).
- **Library → Add several videos** uploads a batch, one file after another. Titles come from the file names and lengths are read from the files. A failed file can be retried on its own and carries on from where it stopped. Uploads continue while you use other pages, but closing or refreshing the tab ends them.
- The 1GB limit is set in two places that must match: `file_size_limit` on the `videos` bucket, and `VIDEO_MAX_BYTES` in `src/lib/videoStorage.ts`. The project-wide limit in Supabase's Storage Settings must be at least as high.
- Uploaded videos get a thumbnail automatically: the best of 12 frames from the last third (`src/lib/videoFrames.ts`). A large, sharp face turned to the camera wins, otherwise the sharpest well-lit frame. **Choose a different frame** in the edit form replaces it with any moment, and **Fill in missing thumbnails and lengths** in the Library fills gaps without touching existing values.
- Browsers don't open videos in a tab that isn't being looked at, so lengths and thumbnails are read as soon as files are chosen, and anything left waits for the owner to come back to the tab (`src/lib/pageVisibility.ts`). Uploads carry on either way.
- Frames are read and scored in the browser and only the chosen picture is stored. The face finder (`@vladmandic/face-api`) loads when first needed, and its models are served from `public/face-finder`. It only looks at size, position and direction, never identity.
- A video linked from another site only allows this if that site sends CORS headers.
- Thumbnails can also be a URL or an uploaded image; cards and the detail page show the real image when present and fall back to a poster of the title.
- Uploaded files load through signed links that expire after 6 hours. Anyone holding a link can open that file until it expires.
- External URLs are only as private as the site that hosts them.
- Seeded starter videos use external CC-BY sample URLs, so playback works before anything is uploaded.

## Settings, Watch later and History

- Settings are saved to the owner's account in `user_preferences.settings` and kept on the device as a copy (`src/lib/settings.ts`). They need the migration `supabase/migrations/20261230_settings_watch_later_history.sql`. Without it the settings stay on the device, and Watch later says it can't save.
- `user_preferences.settings` can also hold the owner's own wording: `performersLabel` renames Performers in the ALL menu, and `contentOptions` lists the Preferred content buttons as `{ "tagId", "icon" }`. Set them in the database, not in the code.
- Choosing a preferred category hides videos that are only in the other listed categories from Home and Videos. Search and the Library still show everything.
- Sign out when idle is off unless the owner turns it on. A playing video or a running upload counts as activity.

## Look and feel

Deep charcoal surfaces, cyan for main actions and selected items, violet as a small second accent. Yellow is only for the logo, star ratings and favourites.

- Colours are CSS variables in `src/index.css`. Tailwind reads them in `tailwind.config.ts`. Don't write colour values in components.
- Settings has a light theme too. Dark is the `dark` class on `<html>`. The header, the featured video and covers carry their own `dark` class, so they stay dark in both.
- Text on cyan, yellow or red is dark in the dark theme. White text on them is too faint to read.
- The font is Inter, self-hosted in `src/assets/fonts/` with its licence. Body text is 14px, metadata 12px, headings 16 to 20px. Only the featured video's title is larger.
- Corners are 12px (`rounded-lg`), or 8px (`rounded-sm`) for small controls inside a card. Spacing follows Tailwind's 4px steps. Transitions are 200ms.
- Video thumbnails are 16:9. Use the `media-grid` class for grids and `ScrollRow` for scrolling rows, so cards keep one size. Settings → Cover size changes that size through the `--card-w` and `--grid-min` variables.
- Covers go through `Cover` (`src/components/Cover.tsx`), which also handles Settings → Blur covers. Don't put a video's picture on a page without it.
- A video, tag or collection with no picture gets a poster of its own name (`src/components/art/ThumbArt.tsx`). The style is picked from its id (`src/lib/artSeed.ts`), so it never changes.
- Loading, empty, error and not-found screens come from `src/components/CatalogStates.tsx`.
- The logo is `src/components/art/Wordmark.tsx`, always flat yellow. The browser tab icon is the V mark, in `public/favicon.svg` and `public/favicon.ico`.
