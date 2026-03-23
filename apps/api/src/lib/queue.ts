import { Queue } from 'bullmq';

function getConnectionOpts() {
  const url = process.env['REDIS_URL'] ?? 'redis://localhost:6379';
  const parsed = new URL(url);
  const isUpstash = parsed.hostname.includes('upstash.io');

  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 6379,
    password: parsed.password || undefined,
    tls: isUpstash || parsed.protocol === 'rediss:' ? {} : undefined,
    maxRetriesPerRequest: null as unknown as number,
  };
}

const queues = new Map<string, Queue>();

export function getQueue(name: string): Queue {
  let queue = queues.get(name);
  if (!queue) {
    queue = new Queue(name, { connection: getConnectionOpts() });
    queues.set(name, queue);
  }
  return queue;
}

export const QUEUE_NAMES = {
  SITEMAP_IMPORT: 'sitemap-import',
  KEYWORD_CLUSTERING: 'keyword-clustering',
  BRIEF_GENERATION: 'brief-generation',
  AUDIT_RUN: 'audit-run',
  PAGE_CRAWL: 'page-crawl',
} as const;
