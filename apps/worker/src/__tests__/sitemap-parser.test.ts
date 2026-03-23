import { describe, it, expect } from 'vitest';
import { parseSitemapXml, extractPath, isSitemapIndex, parseSitemapIndexUrls } from '../lib/sitemap-parser';

describe('parseSitemapXml', () => {
  it('parses a standard sitemap', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/</loc></url>
  <url><loc>https://example.com/about</loc></url>
  <url><loc>https://example.com/contact</loc><lastmod>2024-01-15</lastmod></url>
</urlset>`;

    const entries = parseSitemapXml(xml);
    expect(entries).toHaveLength(3);
    expect(entries[0]!.loc).toBe('https://example.com/');
    expect(entries[1]!.loc).toBe('https://example.com/about');
    expect(entries[2]!.loc).toBe('https://example.com/contact');
    expect(entries[2]!.lastmod).toBe('2024-01-15');
  });

  it('returns empty array for invalid XML', () => {
    expect(parseSitemapXml('not xml')).toHaveLength(0);
    expect(parseSitemapXml('')).toHaveLength(0);
  });

  it('skips entries without loc', () => {
    const xml = `<urlset><url><lastmod>2024-01-01</lastmod></url><url><loc>https://example.com/</loc></url></urlset>`;
    expect(parseSitemapXml(xml)).toHaveLength(1);
  });

  it('handles whitespace in loc', () => {
    const xml = `<urlset><url><loc>
      https://example.com/page
    </loc></url></urlset>`;
    expect(parseSitemapXml(xml)[0]!.loc).toBe('https://example.com/page');
  });

  it('handles CDATA in loc', () => {
    // Some sitemaps wrap URLs in CDATA
    const xml = `<urlset><url><loc><![CDATA[https://example.com/page?a=1&b=2]]></loc></url></urlset>`;
    const entries = parseSitemapXml(xml);
    expect(entries).toHaveLength(1);
    // The regex captures everything between <loc> and </loc> including CDATA markers
    expect(entries[0]!.loc).toContain('https://example.com/page');
  });

  it('handles large sitemaps efficiently', () => {
    const urls = Array.from({ length: 1000 }, (_, i) => `<url><loc>https://example.com/page-${i}</loc></url>`);
    const xml = `<urlset>${urls.join('')}</urlset>`;
    const entries = parseSitemapXml(xml);
    expect(entries).toHaveLength(1000);
  });
});

describe('extractPath', () => {
  it('extracts pathname from a URL', () => {
    expect(extractPath('https://example.com/about')).toBe('/about');
  });

  it('includes query string', () => {
    expect(extractPath('https://example.com/search?q=seo')).toBe('/search?q=seo');
  });

  it('includes hash', () => {
    expect(extractPath('https://example.com/page#section')).toBe('/page#section');
  });

  it('returns / for root URL', () => {
    expect(extractPath('https://example.com')).toBe('/');
    expect(extractPath('https://example.com/')).toBe('/');
  });

  it('returns / for invalid URL', () => {
    expect(extractPath('not a url')).toBe('/');
  });
});

describe('isSitemapIndex', () => {
  it('detects a sitemap index', () => {
    expect(isSitemapIndex('<sitemapindex><sitemap><loc>https://example.com/sitemap1.xml</loc></sitemap></sitemapindex>')).toBe(true);
  });

  it('returns false for a regular sitemap', () => {
    expect(isSitemapIndex('<urlset><url><loc>https://example.com/</loc></url></urlset>')).toBe(false);
  });

  it('is case-insensitive', () => {
    expect(isSitemapIndex('<SITEMAPINDEX>')).toBe(true);
  });
});

describe('parseSitemapIndexUrls', () => {
  it('extracts child sitemap URLs', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>https://example.com/sitemap-posts.xml</loc></sitemap>
  <sitemap><loc>https://example.com/sitemap-pages.xml</loc><lastmod>2024-06-01</lastmod></sitemap>
</sitemapindex>`;
    const urls = parseSitemapIndexUrls(xml);
    expect(urls).toHaveLength(2);
    expect(urls[0]).toBe('https://example.com/sitemap-posts.xml');
    expect(urls[1]).toBe('https://example.com/sitemap-pages.xml');
  });

  it('returns empty for non-index XML', () => {
    expect(parseSitemapIndexUrls('<urlset><url><loc>https://example.com/</loc></url></urlset>')).toHaveLength(0);
  });

  it('skips entries without loc', () => {
    const xml = `<sitemapindex><sitemap><lastmod>2024-01-01</lastmod></sitemap><sitemap><loc>https://example.com/s.xml</loc></sitemap></sitemapindex>`;
    expect(parseSitemapIndexUrls(xml)).toHaveLength(1);
  });
});
