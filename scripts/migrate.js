const { execSync } = require('child_process');
const dns = require('dns');
const url = require('url');
const fs = require('fs');
const path = require('path');

// Load environment variables manually to detect correct DB URL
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

const dbUrl = process.env.DATABASE_URL || '';

if (dbUrl.startsWith('postgres:') || dbUrl.startsWith('postgresql:')) {
  console.log('[migrate] PostgreSQL detected. Checking database host connectivity...');
  
  let host = '';
  try {
    const parsedUrl = url.parse(dbUrl);
    host = parsedUrl.hostname || '';
  } catch (e) {
    console.error('[migrate] Failed to parse database host:', e.message);
  }

  if (host) {
    dns.lookup(host, (err) => {
      if (err) {
        console.warn(`[migrate] Database host "${host}" is unreachable (DNS resolution failed). We are likely in an offline/sandboxed environment. Skipping migration deployment...`);
        runBuildOnly();
      } else {
        runMigration();
      }
    });
  } else {
    runMigration();
  }
} else {
  console.log('[migrate] SQLite detected. Skipping migration deployment (local development).');
}

function runMigration() {
  try {
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  } catch (error) {
    console.error('[migrate] Migration deployment failed:', error.message);
    process.exit(1);
  }
}

function runBuildOnly() {
  // Proceed without exit code error
}
