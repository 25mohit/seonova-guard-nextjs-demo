# Local verification

Verified on 2027-01-01 using Node.js 24.24.0 and npm 11.21.3.
The lockfile was generated from the npm registry and a fresh `npm ci --ignore-scripts` installed 35 packages, including Next.js 16.5.3, React 19.3.1 and the published @seonova/seo-guard 0.1.1.
Production build succeeded (four static pages generated; /blog/example and /sitemap.xml server-rendered on demand).
Actual CLI output from the built app:

```
Baseline: two healthy production-rendered Next.js routes captured
Accidental noindex + canonical + removed sitemap URL: exit 1, 2 errors, 1 warning
  NEW_NOINDEX /blog/example
  CANONICAL_CHANGED /blog/example
  SITEMAP_REMOVED https://demo.example/blog/example
Sitemap-only (default): exit 0, 0 errors, 1 warning
  SITEMAP_REMOVED https://demo.example/blog/example
Sitemap-only (strict): exit 1, 0 errors, 1 warning
  SITEMAP_REMOVED https://demo.example/blog/example
Corrected preview (strict): exit 0, 0 errors, 0 warnings
All expected SEO demo outcomes verified.
```

`npm test` exited 0 and asserted every finding code and exit status. Both `npm audit` and `npm audit --omit=dev` reported zero known vulnerabilities at the time of the check. No production site or application account was accessed. No hosted GitHub workflow has been run for this example; the optional workflow is a template.
