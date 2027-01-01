import Link from "next/link";
import { CANONICAL_ORIGIN } from "../lib/seo-fixture.js";

export const metadata = {
  title: "Sample documentation",
  description: "A small framework-native SEO regression fixture.",
  alternates: { canonical: CANONICAL_ORIGIN + "/" },
};

export default function Home() {
  return <main><h1>Sample documentation</h1>
    <p>This local Next.js app demonstrates an SEO check before publishing.</p>
    <Link href="/blog/example">Read the sample article</Link>
  </main>;
}
