import { config } from 'dotenv';
config();

const API = 'http://localhost:3098';

async function post(path: string, body: unknown = {}) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${path}: ${JSON.stringify(data)}`);
  return data;
}

async function get(path: string) {
  const res = await fetch(`${API}${path}`);
  const data = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${path}: ${JSON.stringify(data)}`);
  return data;
}

async function run() {
  // Create project
  console.log('1. Creating project...');
  const project = await post('/api/projects', { name: 'E2E Test', domain: 'e2etest.com', targetCountry: 'US' });
  const pid = project.data.id;
  console.log('   Project:', pid);

  // Import keywords
  console.log('2. Importing keywords...');
  const kw = await post(`/api/projects/${pid}/keywords`, {
    keywords: ['seo tools', 'keyword research', 'content optimization', 'technical seo', 'link building'],
  });
  console.log('   Imported:', kw.data.imported);

  // Submit sitemap (will enqueue to Redis)
  console.log('3. Submitting sitemap import...');
  const sm = await post(`/api/projects/${pid}/sitemaps`, { sourceUrl: 'https://www.example.com/sitemap.xml' });
  console.log('   Sitemap job:', sm.data.status);

  // Generate recommendations
  console.log('4. Generating recommendations...');
  const recs = await post(`/api/projects/${pid}/recommendations/generate`);
  console.log('   Generated:', recs.data.generated, 'recommendations');

  // Get recommendations
  const recList = await get(`/api/projects/${pid}/recommendations`);
  console.log('   Top recommendation:', recList.data[0]?.title ?? 'none');

  // Get metrics
  console.log('5. Getting metrics...');
  const metrics = await get(`/api/projects/${pid}/metrics`);
  const m = metrics.data;
  console.log(`   Health: ${m.healthScore} | Keywords: ${m.counts.keywords} | GEO: ${m.geoReadiness}`);

  // Get project list with summaries
  console.log('6. Listing projects...');
  const list = await get('/api/projects');
  const found = list.data.find((p: { id: string }) => p.id === pid);
  console.log(`   Project summary: ${found?.summary?.keywordCount} keywords, health ${found?.summary?.healthScore}`);

  // Cleanup
  console.log('7. Cleaning up...');
  const postgres = (await import('postgres')).default;
  const sql = postgres(process.env['DATABASE_URL']!);
  await sql`DELETE FROM projects WHERE id = ${pid}`;
  await sql.end();

  console.log('\nAll pipeline checks passed.');
}

run().catch((err) => {
  console.error('Pipeline test failed:', err.message);
  process.exit(1);
});
