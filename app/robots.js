import { CANONICAL_ORIGIN } from "../lib/seo-fixture.js";

export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: CANONICAL_ORIGIN + "/sitemap.xml",
  };
}
