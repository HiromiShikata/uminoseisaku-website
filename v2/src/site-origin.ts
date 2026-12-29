export const SITE_ORIGIN = "https://uminoseisaku.com";

export function absoluteUrl(path: string): string {
  return `${SITE_ORIGIN}${path}`;
}
