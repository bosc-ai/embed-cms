-- Per-site logo, shown on the hosted blog and returned by the public API.
ALTER TABLE "Site" ADD COLUMN IF NOT EXISTS "logoUrl" TEXT;
