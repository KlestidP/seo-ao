/** Validate required environment variables on startup. Fail fast with clear messages. */
export function validateEnv() {
  const required: Array<{ key: string; hint: string }> = [
    { key: 'DATABASE_URL', hint: 'PostgreSQL connection string (e.g., postgresql://user:pass@host:5432/db)' },
  ];

  const optional: Array<{ key: string; fallback: string }> = [
    { key: 'REDIS_URL', fallback: 'redis://localhost:6379' },
    { key: 'PORT', fallback: '3001' },
  ];

  const missing: string[] = [];
  for (const { key, hint } of required) {
    if (!process.env[key]) {
      missing.push(`  ${key}: ${hint}`);
    }
  }

  if (missing.length > 0) {
    console.error('\nMissing required environment variables:\n' + missing.join('\n') + '\n');
    console.error('Copy .env.example to .env and fill in the values.\n');
    process.exit(1);
  }

  for (const { key, fallback } of optional) {
    if (!process.env[key]) {
      console.log(`[env] ${key} not set, using default: ${fallback}`);
    }
  }
}
