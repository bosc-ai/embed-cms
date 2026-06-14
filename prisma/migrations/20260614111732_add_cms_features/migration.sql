-- AlterTable
ALTER TABLE "Post" ADD COLUMN "metaDescription" TEXT;
ALTER TABLE "Post" ADD COLUMN "metaTitle" TEXT;
ALTER TABLE "Post" ADD COLUMN "tags" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Site" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "domain" TEXT,
    "contentPath" TEXT NOT NULL DEFAULT '/',
    "publicKey" TEXT NOT NULL,
    "themeColor" TEXT NOT NULL DEFAULT '#4f46e5',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,
    CONSTRAINT "Site_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Site" ("createdAt", "domain", "id", "name", "publicKey", "themeColor", "userId") SELECT "createdAt", "domain", "id", "name", "publicKey", "themeColor", "userId" FROM "Site";
DROP TABLE "Site";
ALTER TABLE "new_Site" RENAME TO "Site";
CREATE UNIQUE INDEX "Site_publicKey_key" ON "Site"("publicKey");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
