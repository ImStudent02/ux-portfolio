-- Safe starter seed data (NO real passwords or secret API keys committed).
-- Run after schema.sql:
--   Cloudflare D1: npx wrangler d1 execute ux-portfolio-db --file=./db/seed.sql
--   Turso:         turso db shell ux-portfolio-db < db/seed.sql

INSERT OR IGNORE INTO reactions (kind, count) VALUES
  ('wow', 42),
  ('craft', 29),
  ('love', 34),
  ('ship', 18);

-- Example starter file entries matching public/images/
INSERT OR IGNORE INTO files (id, filename, mime_type, size_bytes, storage_key, public_url) VALUES
  ('file-hero', 'hero-liquid.jpg', 'image/jpeg', 527533, 'images/hero-liquid.jpg', '/images/hero-liquid.jpg'),
  ('file-kinetik', 'proj-kinetik.jpg', 'image/jpeg', 463451, 'images/proj-kinetik.jpg', '/images/proj-kinetik.jpg'),
  ('file-luma', 'proj-luma.jpg', 'image/jpeg', 560285, 'images/proj-luma.jpg', '/images/proj-luma.jpg'),
  ('file-pulse', 'proj-pulse.jpg', 'image/jpeg', 671332, 'images/proj-pulse.jpg', '/images/proj-pulse.jpg'),
  ('file-verso', 'proj-verso.jpg', 'image/jpeg', 828345, 'images/proj-verso.jpg', '/images/proj-verso.jpg'),
  ('file-studio', 'creator-studio.jpg', 'image/jpeg', 594036, 'images/creator-studio.jpg', '/images/creator-studio.jpg');
