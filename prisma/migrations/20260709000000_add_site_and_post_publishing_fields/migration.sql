-- Add site connection and post presentation fields that are already used by the app.
ALTER TABLE "Site" ADD COLUMN IF NOT EXISTS "webhookUrl" TEXT;
ALTER TABLE "Site" ADD COLUMN IF NOT EXISTS "verified" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "cardColor" TEXT NOT NULL DEFAULT 'green';
ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "subCategory" TEXT NOT NULL DEFAULT 'Tutorial';
ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "keywords" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "faqs" TEXT NOT NULL DEFAULT '[]';
