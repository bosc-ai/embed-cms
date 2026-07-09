#!/usr/bin/env node
// Generate a login hash for a writer, to paste into ADMIN_USERS.
// Usage:  npm run hash -- "their-password"
//
// The value is base64-encoded so the "$" in bcrypt hashes survives .env loaders
// (dotenv-expand would otherwise corrupt it). The app decodes it automatically.
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password) {
  console.error('Usage: npm run hash -- "their-password"');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
const encoded = Buffer.from(hash, "utf8").toString("base64");

console.log("");
console.log("login hash (base64, env-safe):");
console.log("  " + encoded);
console.log("");
console.log("Add it to ADMIN_USERS, e.g.:");
console.log('  ADMIN_USERS={"alice":"' + encoded + '"}');
console.log("");
