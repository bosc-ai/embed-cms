// Load .env.local then .env into process.env for standalone scripts (the Next
// runtime does this itself, but `tsx scripts/*.ts` does not). Imported FIRST in
// generate.ts so config picks up SITE_URL/BRAND_NAME before it reads them.
import { readFileSync } from "fs";

for (const file of [".env.local", ".env"]) {
  try {
    const text = readFileSync(file, "utf8");
    for (const line of text.split("\n")) {
      const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (!m) continue;
      const key = m[1];
      let value = (m[2] || "").trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
  } catch {
    // File missing — fine.
  }
}
