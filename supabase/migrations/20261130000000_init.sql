-- sanmusic: tabel, aturan akses, dan bucket untuk perpustakaan mp3 pribadi.
-- Setiap baris dan setiap file dimiliki satu pengguna; hanya pemilik yang bisa mengaksesnya.

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  artist text,
  album text,
  duration_seconds numeric check (duration_seconds is null or duration_seconds >= 0),
  size_bytes bigint not null check (size_bytes > 0),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create table public.playlist_tracks (
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  position integer not null check (position >= 0),
  primary key (playlist_id, track_id)
);

create index tracks_user_created_idx on public.tracks (user_id, created_at desc);
create index playlists_user_idx on public.playlists (user_id);
create index playlist_tracks_track_idx on public.playlist_tracks (track_id);

-- ---------------------------------------------------------------------------
-- Hak dasar: hanya pengguna yang sudah masuk. Pengunjung anonim tidak dapat apa-apa.
-- ---------------------------------------------------------------------------

revoke all on public.tracks, public.playlists, public.playlist_tracks from anon;
grant select, insert, update, delete
  on public.tracks, public.playlists, public.playlist_tracks
  to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.tracks enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;

create policy "pemilik mengelola lagunya"
  on public.tracks
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "pemilik mengelola playlistnya"
  on public.playlists
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Isi playlist: playlist DAN lagunya harus milik pengguna yang sama.
create policy "pemilik mengelola isi playlistnya"
  on public.playlist_tracks
  for all
  to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.tracks t
      where t.id = track_id and t.user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Penyimpanan file: bucket privat, hanya mp3, paling besar 50 MB per file.
-- Alamat file: {user_id}/{track_id}.mp3
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tracks', 'tracks', false, 52428800, array['audio/mpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "pemilik membaca filenya"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'tracks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "pemilik mengunggah ke foldernya"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'tracks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "pemilik mengubah filenya"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'tracks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'tracks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "pemilik menghapus filenya"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'tracks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
