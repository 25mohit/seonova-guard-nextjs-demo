import { CANONICAL_ORIGIN, variant } from "../lib/seo-fixture.js";

export const dynamic = "force-dynamic";

export default function sitemap() {
  const pages = [{ url: CANONICAL_ORIGIN + "/" }];
  if (!["broken", "sitemap-only"].includes(variant())) {
    pages.push({ url: CANONICAL_ORIGIN + "/blog/example" });
  }
  return pages;
}
