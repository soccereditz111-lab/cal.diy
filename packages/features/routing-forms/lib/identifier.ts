/**
 * Auto-generate a stable field identifier from a label.
 * Rules: lowercase, spaces → underscores, strip non-alphanumeric.
 */
export function slugifyIdentifier(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 64) || "field";
}

export function ensureUniqueIdentifier(
  base: string,
  existing: string[]
): string {
  let candidate = base;
  let i = 1;
  const set = new Set(existing);
  while (set.has(candidate)) {
    candidate = `${base}_${i}`;
    i += 1;
  }
  return candidate;
}
