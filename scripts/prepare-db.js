const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, '../prisma/schema.prisma');
let schema = fs.readFileSync(schemaPath, 'utf8');

const dbUrl = process.env.DATABASE_URL || '';

let datasourceBlock = '';
if (dbUrl.startsWith('postgres:') || dbUrl.startsWith('postgresql:')) {
  datasourceBlock = `datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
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
console.log(`[prepare-db] Updated schema.prisma datasource to match database URL protocol.`);
