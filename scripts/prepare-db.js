const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local and .env files manually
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
          // Set environment variable if not already defined (prioritizes shell variables, then env.local, then env)
          if (process.env[key] === undefined) {
            process.env[key] = value;
          }
        }
      });
    }
  }
}

loadEnv();

const schemaPath = path.join(__dirname, '../prisma/schema.prisma');
let schema = fs.readFileSync(schemaPath, 'utf8');

const dbUrl = process.env.DATABASE_URL || '';

let datasourceBlock = '';
if (dbUrl.startsWith('postgres:') || dbUrl.startsWith('postgresql:')) {
  // Only include directUrl if DIRECT_URL is actually present in the environment (to prevent Prisma validation errors when missing)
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

// Replace the datasource db block
schema = schema.replace(/datasource db \{[\s\S]*?\}/, datasourceBlock);

fs.writeFileSync(schemaPath, schema, 'utf8');
console.log(`[prepare-db] Updated schema.prisma datasource to match database URL protocol (loaded environment).`);
