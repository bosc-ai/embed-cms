const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 1. Load env files manually to inject .env.local variables
function loadEnv() {
  const envFiles = ['.env.local', '.env'];
  for (const file of envFiles) {
    const filePath = path.join(__dirname, '..', file);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      content.split('\n').forEach(line => {
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match) {
          const key = match[1];
          let value = (match[2] || '').trim();
          if (value.startsWith('"') && value.endsWith('"')) {
            value = value.slice(1, -1);
          }
          if (value.startsWith("'") && value.endsWith("'")) {
            value = value.slice(1, -1);
          }
          if (process.env[key] === undefined) {
            process.env[key] = value;
          }
        }
      });
    }
  }
}

loadEnv();

// 2. Align schema.prisma datasource provider
const schemaPath = path.join(__dirname, '../prisma/schema.prisma');
let schema = fs.readFileSync(schemaPath, 'utf8');
const dbUrl = process.env.DATABASE_URL || '';

let datasourceBlock = '';
if (dbUrl.startsWith('postgres:') || dbUrl.startsWith('postgresql:')) {
  const hasDirectUrl = !!process.env.DIRECT_URL;
  datasourceBlock = `datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")${hasDirectUrl ? '\n  directUrl = env("DIRECT_URL")' : ''}
}`;
} else {
  datasourceBlock = `datasource db {
  provider  = "sqlite"
  url       = env("DATABASE_URL")
}`;
}

schema = schema.replace(/datasource db \{[\s\S]*?\}/, datasourceBlock);
fs.writeFileSync(schemaPath, schema, 'utf8');

// 3. Execute prisma db push with injected process.env variables
console.log('[db-push] Synchronizing database schema to matching provider...');
try {
  execSync('npx prisma db push', { stdio: 'inherit', env: process.env });
} catch (e) {
  console.error('[db-push] Database push failed:', e.message);
  process.exit(1);
}
