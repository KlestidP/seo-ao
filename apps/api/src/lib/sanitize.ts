/** Escape HTML special characters to prevent XSS when rendering user/crawled content. */
export function escapeHtml(str: string | null): string | null {
  if (str === null) return null;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
