export interface PageMeta {
  title: string | null;
  metaDescription: string | null;
  statusCode: number;
}

/**
 * Fetch a URL and extract title + meta description from the HTML.
 * Reads only the first 50KB to avoid downloading large pages.
 */
export async function fetchPageMeta(url: string): Promise<PageMeta> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'SEO-AO-Bot/1.0 (+https://seo-ao.dev)',
      'Accept': 'text/html',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(15_000),
  });

  const statusCode = res.status;

  if (!res.ok) {
    return { title: null, metaDescription: null, statusCode };
  }

  const reader = res.body?.getReader();
  if (!reader) {
    return { title: null, metaDescription: null, statusCode };
  }

  let html = '';
  const decoder = new TextDecoder();
  const maxBytes = 50_000;

  try {
    while (html.length < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
      if (html.includes('</head>') || html.includes('</HEAD>')) break;
    }
  } finally {
    reader.cancel().catch(() => {});
  }

  return {
    title: extractTitle(html),
    metaDescription: extractMetaDescription(html),
    statusCode,
  };
}

/** Extract the content of the first <title> tag. */
export function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match?.[1]) return null;
  const raw = decodeHtmlEntities(match[1]).trim().replace(/\s+/g, ' ');
  return raw.length > 0 ? raw.slice(0, 512) : null;
}

/** Extract the content attribute from <meta name="description" content="...">. */
export function extractMetaDescription(html: string): string | null {
  // Try name-first then content-first attribute order
  // Use a more permissive content capture that handles both quote types
  const metaPattern = /<meta\s[^>]*?name\s*=\s*["']description["'][^>]*?content\s*=\s*["']([\s\S]*?)["'][^>]*?\/?>/i;
  const metaPatternReverse = /<meta\s[^>]*?content\s*=\s*["']([\s\S]*?)["'][^>]*?name\s*=\s*["']description["'][^>]*?\/?>/i;

  const match = metaPattern.exec(html) ?? metaPatternReverse.exec(html);
  if (!match?.[1]) return null;

  const raw = decodeHtmlEntities(match[1]).trim().replace(/\s+/g, ' ');
  return raw.length > 0 ? raw : null;
}

/** Decode common HTML entities. */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}
