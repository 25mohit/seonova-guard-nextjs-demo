// Reserved documentation domains. They are never contacted by this demo.
export const CANONICAL_ORIGIN = "https://demo.example";
export const PREVIEW_CANONICAL = "https://preview.example/blog/example";

export function variant() {
  const value = process.env.SEO_GUARD_DEMO_VARIANT || "baseline";
  if (!["baseline", "broken", "sitemap-only", "fixed"].includes(value)) {
    throw new Error("Unknown demo variant");
  }
  return value;
}
