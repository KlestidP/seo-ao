import { config } from 'dotenv';
import postgres from 'postgres';

config();

const DEV_USER_ID = '00000000-0000-0000-0000-000000000001';

async function seed() {
  const url = process.env['DATABASE_URL'];
  if (!url) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }

  const sql = postgres(url);

  try {
    await sql`
      INSERT INTO users (id, email, name)
      VALUES (${DEV_USER_ID}, 'dev@localhost', 'Dev User')
      ON CONFLICT (id) DO NOTHING
    `;
    console.log('Dev user seeded:', DEV_USER_ID);
  } catch (err) {
    console.error('Seed failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

seed();
