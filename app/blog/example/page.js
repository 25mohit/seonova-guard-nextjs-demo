import { CANONICAL_ORIGIN, PREVIEW_CANONICAL, variant } from "../../../lib/seo-fixture.js";

// Read the variant at request time from the isolated production server.
// No incoming user data controls canonical URLs or indexability.
export const dynamic = "force-dynamic";

export function generateMetadata() {
  const broken = variant() === "broken";
  return {
    title: "A sample article",
    description: "The same article content in every synthetic deployment.",
    alternates: {
      canonical: broken ? PREVIEW_CANONICAL : CANONICAL_ORIGIN + "/blog/example",
    },
    robots: { index: !broken, follow: true },
  };
}

export default function Article() {
  return <main><h1>A sample article</h1>
    <p>The article content does not change between deployments. The test
      catches accidental changes to metadata and sitemap membership instead.</p>
  </main>;
}
