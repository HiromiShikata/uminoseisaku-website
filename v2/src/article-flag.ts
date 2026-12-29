export const ARTICLES_ENABLED_ENV = "UMINO_ARTICLES_ENABLED";

export function articlePagesEnabled(value: string | undefined): boolean {
  return value === "true";
}
