export interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

/**
 * Parse a standard sitemap <urlset> XML and extract <loc> URLs.
 * Does not handle sitemap index files — that can be added later.
 * Uses simple regex parsing to avoid an XML library dependency.
 */
export function parseSitemapXml(xml: string): SitemapEntry[] {
  const entries: SitemapEntry[] = [];

  // Match each <url>...</url> block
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

/**
 * Detect if the XML is a sitemap index rather than a urlset.
 */
export function isSitemapIndex(xml: string): boolean {
  return /<sitemapindex/i.test(xml);
}
