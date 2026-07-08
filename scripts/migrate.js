const { execSync } = require('child_process');

const dbUrl = process.env.DATABASE_URL || '';

if (dbUrl.startsWith('postgres:') || dbUrl.startsWith('postgresql:')) {
  console.log('[migrate] PostgreSQL detected. Running prisma migrate deploy...');
  try {
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  } catch (error) {
    console.error('[migrate] Migration failed:', error.message);
    process.exit(1);
  }
} else {
  console.log('[migrate] SQLite detected. Skipping migration deployment (local development).');
}
