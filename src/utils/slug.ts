export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function ensureUniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>,
  suffix?: string,
): Promise<string> {
  const candidate = slugify(base) || "vendor";
  if (suffix) {
    const withCity = slugify(`${base}-${suffix}`);
    if (withCity && !(await exists(withCity))) return withCity;
  }

  if (!(await exists(candidate))) return candidate;

  let i = 2;
  while (await exists(`${candidate}-${i}`)) i += 1;
  return `${candidate}-${i}`;
}
