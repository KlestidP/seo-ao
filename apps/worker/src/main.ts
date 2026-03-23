import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(__dirname, '../../../.env') });

import { Worker } from 'bullmq';
import { getConnectionOpts, QUEUE_NAMES } from './lib/redis';
import { processSitemapImport, type SitemapJobData } from './processors/sitemap';
import { processKeywordClustering, type ClusterJobData } from './processors/cluster';
import { processBriefGeneration, type BriefJobData } from './processors/brief';
import { processAudit, type AuditJobData } from './processors/audit';
import { processPageCrawl, type CrawlJobData } from './processors/crawl';

console.log('Worker service starting...');

const connection = getConnectionOpts();

const sitemapWorker = new Worker<SitemapJobData>(
  QUEUE_NAMES.SITEMAP_IMPORT,
  async (job) => {
    console.log(`Processing job ${job.id}: sitemap import for ${job.data.sourceUrl}`);
    await processSitemapImport(job.data);
  },
  { connection, concurrency: 3, removeOnComplete: { count: 100 }, removeOnFail: { count: 200 } },
);

const clusterWorker = new Worker<ClusterJobData>(
  QUEUE_NAMES.KEYWORD_CLUSTERING,
  async (job) => {
    console.log(`Processing job ${job.id}: keyword clustering for project ${job.data.projectId}`);
    await processKeywordClustering(job.data);
  },
  { connection, concurrency: 2, removeOnComplete: { count: 100 }, removeOnFail: { count: 200 } },
);

const briefWorker = new Worker<BriefJobData>(
  QUEUE_NAMES.BRIEF_GENERATION,
  async (job) => {
    console.log(`Processing job ${job.id}: brief generation for cluster ${job.data.clusterId}`);
    await processBriefGeneration(job.data);
  },
  { connection, concurrency: 2, removeOnComplete: { count: 100 }, removeOnFail: { count: 200 } },
);

const auditWorker = new Worker<AuditJobData>(
  QUEUE_NAMES.AUDIT_RUN,
  async (job) => {
    console.log(`Processing job ${job.id}: audit for project ${job.data.projectId}`);
    await processAudit(job.data);
  },
  { connection, concurrency: 1, removeOnComplete: { count: 50 }, removeOnFail: { count: 100 } },
);

const crawlWorker = new Worker<CrawlJobData>(
  QUEUE_NAMES.PAGE_CRAWL,
  async (job) => {
    console.log(`Processing job ${job.id}: page crawl for project ${job.data.projectId}`);
    await processPageCrawl(job.data);
  },
  { connection, concurrency: 2, removeOnComplete: { count: 100 }, removeOnFail: { count: 200 } },
);

for (const worker of [sitemapWorker, clusterWorker, briefWorker, auditWorker, crawlWorker]) {
  worker.on('completed', (job) => console.log(`Job ${job.id} completed`));
  worker.on('failed', (job, err) => console.error(`Job ${job?.id} failed: ${err.message}`));
  worker.on('error', (err) => console.error('Worker error:', err.message));
}

console.log(`Listening on queues: ${Object.values(QUEUE_NAMES).join(', ')}`);
console.log(`Redis: ${connection.host}:${connection.port}`);

async function shutdown() {
  console.log('Shutting down workers...');
  await Promise.all([sitemapWorker.close(), clusterWorker.close(), briefWorker.close(), auditWorker.close(), crawlWorker.close()]);
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
