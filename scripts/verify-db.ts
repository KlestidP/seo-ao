import { config } from 'dotenv';
import postgres from 'postgres';

config();

async function verify() {
  const sql = postgres(process.env['DATABASE_URL']!);

  const tables = await sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`;
  console.log('Tables:', tables.map((t) => t.tablename).join(', '));

  const users = await sql`SELECT id, email, name FROM users`;
  console.log('Dev user:', users[0]?.email ?? 'NOT FOUND');

  await sql.end();
}

verify().catch((err) => {
  console.error('Verify failed:', err.message);
  process.exit(1);
});
