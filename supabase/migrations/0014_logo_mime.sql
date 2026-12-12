-- Disable SVG logos: an SVG can carry active content when served from the
-- public bucket, so only raster formats are accepted from now on.

update storage.buckets
set allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']
where id = 'logos';

comment on column public.websites.logo_url is
  'Public logo URL (raster PNG/JPEG/WebP only; SVG uploads disabled in 0014).';
