-- Teams / RBAC, account suspension, and support inbox.

-- Super-admin can suspend a whole account.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'active';

-- Team members attached to a workspace owner.
CREATE TABLE IF NOT EXISTS "Membership" (
  "id"        TEXT NOT NULL,
  "ownerId"   TEXT NOT NULL,
  "userId"    TEXT NOT NULL,
  "role"      TEXT NOT NULL DEFAULT 'developer',
  "status"    TEXT NOT NULL DEFAULT 'active',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Membership_userId_key" ON "Membership"("userId");
CREATE INDEX IF NOT EXISTS "Membership_ownerId_idx" ON "Membership"("ownerId");

-- Pending workspace invitations.
CREATE TABLE IF NOT EXISTS "Invitation" (
  "id"          TEXT NOT NULL,
  "ownerId"     TEXT NOT NULL,
  "email"       TEXT NOT NULL,
  "role"        TEXT NOT NULL DEFAULT 'developer',
  "token"       TEXT NOT NULL,
  "status"      TEXT NOT NULL DEFAULT 'pending',
  "invitedById" TEXT NOT NULL,
  "expiresAt"   TIMESTAMP(3) NOT NULL,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Invitation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Invitation_token_key" ON "Invitation"("token");
CREATE INDEX IF NOT EXISTS "Invitation_ownerId_idx" ON "Invitation"("ownerId");
CREATE INDEX IF NOT EXISTS "Invitation_email_idx" ON "Invitation"("email");

-- Support / help / error requests.
CREATE TABLE IF NOT EXISTS "SupportRequest" (
  "id"        TEXT NOT NULL,
  "userId"    TEXT NOT NULL,
  "subject"   TEXT NOT NULL,
  "message"   TEXT NOT NULL,
  "category"  TEXT NOT NULL DEFAULT 'question',
  "status"    TEXT NOT NULL DEFAULT 'open',
  "response"  TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "SupportRequest_status_idx" ON "SupportRequest"("status");

-- Foreign keys (added defensively; ignore if they already exist).
DO $$ BEGIN
  ALTER TABLE "Membership" ADD CONSTRAINT "Membership_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN
  ALTER TABLE "Membership" ADD CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN
  ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN
  ALTER TABLE "SupportRequest" ADD CONSTRAINT "SupportRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;
