# Catch SEO regressions in a Next.js App Router deployment

This standalone example uses the actual published [SEONova Guard CLI](https://www.npmjs.com/package/@seonova/seo-guard) and a tiny Next.js App Router app. It checks the HTTP/HTML delivered by a production Next.js server, not just the framework configuration.

It illustrates how an ordinary successful build can ship broken SEO metadata: an article obtains `noindex`, switches its canonical to a preview URL, and disappears from the XML sitemap.

## Run the demo

Use Node.js 22.12+ and npm. Download or copy this directory into a standalone project, then:

```sh
npm ci --ignore-scripts
npm test
```

The committed lockfile pins Next.js, React, and `@seonova/seo-guard@0.1.1`. The script builds the app once, runs each synthetic variant in its own local Next.js production server bound to `127.0.0.1`, captures a baseline and asserts the CLI outputs. It cleans up servers and temporary snapshots. No credentials, paid service, live website or external target is required. The `.example` URLs are only metadata fixtures.

Expected outcomes:

| Deployment | Default exit | Strict exit | Finding |
| --- | ---: | ---: | --- |
| Broken | 1 | — | `NEW_NOINDEX`, `CANONICAL_CHANGED`, `SITEMAP_REMOVED` |
| Sitemap-only | 0 | 1 | `SITEMAP_REMOVED` (warning) |
| Corrected | — | 0 | No findings |

The example test command returns **0** only when all expected outcomes match, including the deliberate failing check's exit code. In a real deployment pipeline run the CLI directly, not this demonstration harness, so exit 1 blocks the release.

To run the same regression demo in GitHub Actions, copy `workflow.example.yml` to `.github/workflows/seo-guard-demo.yml` in a standalone copy. If retaining this as a subdirectory of a larger repository, set the workflow's working directory and cache-dependency-path to this example instead. The workflow runs pinned npm installs; it does not publish a release or change a production site.

## Integrate into your project

1. Install the pinned CLI as a dev dependency and commit the lockfile.

```sh
npm install -D @seonova/seo-guard@0.1.1
```

2. Create `seo-guard.json` with an **authorized** origin and a small set of high-value, healthy public routes. Include your robots and sitemap endpoints if applicable. Replace the example host and paths with your own.

```json
{
  "origin": "https://your-site.example",
  "paths": ["/", "/blog/example"],
  "robots": "/robots.txt",
  "sitemap": "/sitemap.xml",
  "concurrency": 2,
  "timeoutMs": 10000
}
```

3. Capture an approved known-good deployment once. Keep the snapshot in a controlled CI artifact or reviewed repository file, without private route or metadata information. Do not automatically overwrite the baseline on every pull request.

```sh
npm exec -- seo-guard baseline --output .seo-guard/baseline.json
```

4. Build and deploy a candidate preview, then compare it against that baseline. The preview URL must come from a trusted deployment step or explicit configuration, not arbitrary PR text.

```sh
npm ci --ignore-scripts
npm exec -- seo-guard check --origin "$PREVIEW_URL" --fail-on-warning
```

Use `--fail-on-warning` when sitemap membership and metadata warnings should also block release. Otherwise warnings report changes but do not cause exit 1 by themselves. For an intentionally noindexed preview on a different origin, `--allow-preview-noindex` can suppress that single category; it does not suppress canonical, sitemap or robots regressions. Do not use it on production.

A typical job uses read-only permissions and checks after a trusted deployment step:

```yaml
- run: npm ci --ignore-scripts
- run: npm exec -- seo-guard check --origin "$PREVIEW_URL" --fail-on-warning
  env:
    PREVIEW_URL: ${{ steps.deploy.outputs.url }}
```

The example assumes a previously reviewed baseline and a preview that permits anonymous HTTP requests; adapt any lifecycle scripts needed for your own trusted build separately. Guard exit 0 means no blocking changes under the selected policy; 1 means a regression; 2 means invalid inputs or incomplete capture.

## What the fixture demonstrates

- `app/blog/example/page.js`: Next.js `generateMetadata` creates the canonical and robots tags. The three deliberate changes are isolated in a test-only variant, not the public site.
- `app/sitemap.js`: Next.js serves a URL-set sitemap; one article is omitted in the broken and sitemap-only variants.
- `scripts/run-regression-demo.mjs`: checks the real installed CLI against local production servers, asserting exact exit codes and finding types.
- `workflow.example.yml`: optional copyable read-only CI workflow.

Guard does not execute client-side JavaScript, decide Google rankings/indexation, authenticate protected deployments, or replace a full SEO audit. The sitemap check covers a single XML URL set rather than sitemap indexes.

Package: <https://www.npmjs.com/package/@seonova/seo-guard> · Source and issue tracker: <https://github.com/25mohit/seo-guard>.

This example was prepared with AI assistance and tested against synthetic local fixtures. MIT licensed.
