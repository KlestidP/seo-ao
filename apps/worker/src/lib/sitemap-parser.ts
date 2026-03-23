export interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

/**
 * Parse a standard sitemap <urlset> XML and extract <loc> URLs.
 * Uses simple regex parsing to avoid an XML library dependency.
 */
export function parseSitemapXml(xml: string): SitemapEntry[] {
  const entries: SitemapEntry[] = [];

  const urlBlocks = xml.match(/<url>([\s\S]*?)<\/url>/gi);
  if (!urlBlocks) return entries;

  for (const block of urlBlocks) {
    const locMatch = block.match(/<loc>([\s\S]*?)<\/loc>/i);
    if (!locMatch?.[1]) continue;

    const loc = locMatch[1].trim();
    if (!loc) continue;

    const lastmodMatch = block.match(/<lastmod>([\s\S]*?)<\/lastmod>/i);

    entries.push({
      loc,
      lastmod: lastmodMatch?.[1]?.trim(),
    });
  }

  return entries;
}

/**
 * Extract the path portion from a full URL.
 * Returns '/' if parsing fails.
 */
export function extractPath(urlString: string): string {
  try {
    const parsed = new URL(urlString);
    return parsed.pathname + parsed.search + parsed.hash || '/';
  } catch {
    return '/';
  }
}

/** Detect if the XML is a sitemap index rather than a urlset. */
export function isSitemapIndex(xml: string): boolean {
  return /<sitemapindex/i.test(xml);
}

/** Extract child sitemap URLs from a <sitemapindex> XML. */
export function parseSitemapIndexUrls(xml: string): string[] {
  const urls: string[] = [];
  const blocks = xml.match(/<sitemap>([\s\S]*?)<\/sitemap>/gi);
  if (!blocks) return urls;

  for (const block of blocks) {
    const locMatch = block.match(/<loc>([\s\S]*?)<\/loc>/i);
    if (!locMatch?.[1]) continue;
    const loc = locMatch[1].trim();
    if (loc) urls.push(loc);
  }

  return urls;
}

/**
 * Fetch and resolve a sitemap URL, handling both urlset and sitemapindex files.
 * For index files, recursively fetches child sitemaps (max depth 2, max 50 child sitemaps).
 * Returns all discovered page URLs.
 */
export async function resolveSitemap(url: string): Promise<{ entries: SitemapEntry[]; sitemapsProcessed: number }> {
  const visited = new Set<string>();
  const allEntries: SitemapEntry[] = [];
  const MAX_CHILD_SITEMAPS = 50;
  const MAX_DEPTH = 2;

  async function fetchAndParse(sitemapUrl: string, depth: number): Promise<void> {
    if (visited.has(sitemapUrl) || visited.size > MAX_CHILD_SITEMAPS || depth > MAX_DEPTH) return;
    visited.add(sitemapUrl);

    console.log(`Fetching sitemap (depth ${depth}): ${sitemapUrl}`);
    const response = await fetch(sitemapUrl, {
      headers: { 'User-Agent': 'SEO-AO-Bot/1.0' },
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      console.error(`Sitemap fetch failed: HTTP ${response.status} for ${sitemapUrl}`);
      return;
    }

    const xml = await response.text();

    if (isSitemapIndex(xml)) {
      const childUrls = parseSitemapIndexUrls(xml);
      console.log(`Sitemap index contains ${childUrls.length} child sitemaps`);

      for (const childUrl of childUrls) {
        if (visited.size > MAX_CHILD_SITEMAPS) {
          console.log(`Reached max child sitemap limit (${MAX_CHILD_SITEMAPS}), stopping`);
          break;
        }
        await fetchAndParse(childUrl, depth + 1);
      }
    } else {
      const entries = parseSitemapXml(xml);
      allEntries.push(...entries);
    }
  }

  await fetchAndParse(url, 0);

  return { entries: allEntries, sitemapsProcessed: visited.size };
}
