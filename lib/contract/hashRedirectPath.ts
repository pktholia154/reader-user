/**
 * Deterministic FNV-1a path hash matching Admin CMS `/redirects/{rd_hash}`.
 * Normalizes trailing slashes, duplicate slashes, query strings, and casing
 * before hashing so single-hop O(1) redirect lookups stay consistent.
 */
export function normalizeRedirectPath(inputPath: string): string {
  const withoutQuery = inputPath.split('?')[0].split('#')[0];
  let normalized = withoutQuery.trim().toLowerCase();
  if (!normalized.startsWith('/')) {
    normalized = `/${normalized}`;
  }
  normalized = normalized.replace(/\/{2,}/g, '/');
  if (normalized.length > 1 && normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

export function hashRedirectPath(inputPath: string): string {
  const normalized = normalizeRedirectPath(inputPath);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;

  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }

  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `rd_${part1}${part2}`;
}
