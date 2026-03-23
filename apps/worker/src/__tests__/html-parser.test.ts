import { describe, it, expect } from 'vitest';
import { extractTitle, extractMetaDescription } from '../lib/html-parser';

describe('extractTitle', () => {
  it('extracts a simple title', () => {
    expect(extractTitle('<html><head><title>Hello World</title></head></html>')).toBe('Hello World');
  });

  it('handles multiline title', () => {
    expect(extractTitle('<title>\n  My Site\n  | Home\n</title>')).toBe('My Site | Home');
  });

  it('returns null for missing title', () => {
    expect(extractTitle('<html><head></head></html>')).toBeNull();
  });

  it('returns null for empty title', () => {
    expect(extractTitle('<title></title>')).toBeNull();
    expect(extractTitle('<title>   </title>')).toBeNull();
  });

  it('decodes HTML entities', () => {
    expect(extractTitle('<title>Tom &amp; Jerry &lt;3</title>')).toBe('Tom & Jerry <3');
  });

  it('decodes numeric entities', () => {
    expect(extractTitle('<title>Price: &#36;99</title>')).toBe('Price: $99');
  });

  it('handles title with attributes', () => {
    expect(extractTitle('<title lang="en">My Page</title>')).toBe('My Page');
  });

  it('truncates long titles to 512 chars', () => {
    const long = 'A'.repeat(600);
    expect(extractTitle(`<title>${long}</title>`)!.length).toBe(512);
  });

  it('collapses excessive whitespace', () => {
    expect(extractTitle('<title>  Hello    World  </title>')).toBe('Hello World');
  });
});

describe('extractMetaDescription', () => {
  it('extracts name-first meta description', () => {
    const html = '<meta name="description" content="A great page about SEO">';
    expect(extractMetaDescription(html)).toBe('A great page about SEO');
  });

  it('extracts content-first meta description', () => {
    const html = '<meta content="SEO tips and tricks" name="description">';
    expect(extractMetaDescription(html)).toBe('SEO tips and tricks');
  });

  it('handles self-closing meta tag', () => {
    const html = '<meta name="description" content="Self closing" />';
    expect(extractMetaDescription(html)).toBe('Self closing');
  });

  it('returns null when no meta description exists', () => {
    expect(extractMetaDescription('<html><head></head></html>')).toBeNull();
  });

  it('returns null for empty content', () => {
    expect(extractMetaDescription('<meta name="description" content="">')).toBeNull();
  });

  it('decodes HTML entities in content', () => {
    const html = '<meta name="description" content="Tom &amp; Jerry&#39;s page">';
    expect(extractMetaDescription(html)).toBe("Tom & Jerry's page");
  });

  it('handles single quotes around attribute values', () => {
    const html = "<meta name='description' content='Single quoted'>";
    expect(extractMetaDescription(html)).toBe('Single quoted');
  });

  it('ignores og:description', () => {
    const html = '<meta property="og:description" content="Wrong one"><meta name="description" content="Right one">';
    expect(extractMetaDescription(html)).toBe('Right one');
  });

  it('handles real-world GitHub-style HTML', () => {
    const html = `<meta name="description" content="Join the world&#39;s most widely adopted, AI-powered developer platform.">`;
    expect(extractMetaDescription(html)).toBe("Join the world's most widely adopted, AI-powered developer platform.");
  });

  it('handles extra attributes between name and content', () => {
    const html = '<meta name="description" class="seo" content="With extra attrs">';
    expect(extractMetaDescription(html)).toBe('With extra attrs');
  });
});
