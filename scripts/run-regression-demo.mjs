import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const exec = promisify(execFile);
const root = fileURLToPath(new URL("../", import.meta.url));
const next = join(root, "node_modules", "next", "dist", "bin", "next");
const guard = join(root, "node_modules", "@seonova", "seo-guard", "dist", "cli.js");
const work = await mkdtemp(join(tmpdir(), "seonova-nextjs-"));
const config = join(work, "seo-guard.json");
const baseline = join(work, "baseline.json");

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  return port;
}

async function runGuard(args) {
  try {
    const result = await exec(process.execPath, [guard, ...args], {
      cwd: root,
      timeout: 30_000,
      maxBuffer: 1024 * 1024,
    });
    return { code: 0, ...result };
  } catch (error) {
    if (typeof error.code !== "number") throw error;
    return { code: error.code, stdout: error.stdout, stderr: error.stderr };
  }
}

let activeServer;
function stopOnSignal(signal) {
  activeServer?.kill("SIGTERM");
  process.exitCode = signal === "SIGINT" ? 130 : 143;
}
process.once("SIGINT", () => stopOnSignal("SIGINT"));
process.once("SIGTERM", () => stopOnSignal("SIGTERM"));

async function withServer(variant, test) {
  const port = await freePort();
  const origin = "http://127.0.0.1:" + port;
  let log = "";
  const child = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", SEO_GUARD_DEMO_VARIANT: variant },
    stdio: ["ignore", "pipe", "pipe"],
  });
  activeServer = child;
  child.stdout.on("data", (chunk) => { log = (log + chunk).slice(-4000); });
  child.stderr.on("data", (chunk) => { log = (log + chunk).slice(-4000); });
  const closed = new Promise((resolve) => child.once("close", resolve));
  try {
    const deadline = Date.now() + 30_000;
    let ready = false;
    while (Date.now() < deadline && child.exitCode === null && child.signalCode === null && !process.exitCode) {
      try {
        const response = await fetch(origin, { signal: AbortSignal.timeout(1500) });
        if (response.ok) { await response.text(); ready = true; break; }
      } catch { /* bounded startup polling only */ }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert.ok(ready, "Next.js failed to start: " + log);
    return await test(origin);
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGTERM");
      const timer = setTimeout(() => child.kill("SIGKILL"), 3000);
      timer.unref();
      await closed;
      clearTimeout(timer);
    }
    activeServer = undefined;
  }
}

async function check(origin, label, expectedExit, expectedCodes, strict = false) {
  const result = await runGuard([
    "check", "--config", config, "--baseline", baseline, "--origin", origin, "--json",
    ...(strict ? ["--fail-on-warning"] : []),
  ]);
  assert.equal(result.code, expectedExit, label + ": " + result.stderr + result.stdout);
  const output = JSON.parse(result.stdout);
  assert.deepEqual(output.findings.map((f) => f.code).sort(), [...expectedCodes].sort());
  console.log(label + ": exit " + result.code + ", " + output.errors + " errors, " + output.warnings + " warnings");
  for (const finding of output.findings) {
    console.log("  " + finding.code + " " + finding.path);
  }
}
try {
  const version = await runGuard(["--version"]);
  assert.equal(version.code, 0);
  assert.equal(version.stdout.trim(), "0.1.1");
  await withServer("baseline", async (origin) => {
    await writeFile(config, JSON.stringify({
      origin, paths: ["/", "/blog/example"], robots: "/robots.txt", sitemap: "/sitemap.xml",
      concurrency: 2, timeoutMs: 10_000, maxBytes: 2_000_000,
    }, null, 2));
    const result = await runGuard(["baseline", "--config", config, "--output", baseline]);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /2 routes/);
    console.log("Baseline: two healthy production-rendered Next.js routes captured");
  });
  await withServer("broken", async (origin) => {
    await check(origin, "Accidental noindex + canonical + removed sitemap URL", 1, ["NEW_NOINDEX", "CANONICAL_CHANGED", "SITEMAP_REMOVED"]);
  });
  await withServer("sitemap-only", async (origin) => {
    await check(origin, "Sitemap-only (default)", 0, ["SITEMAP_REMOVED"]);
    await check(origin, "Sitemap-only (strict)", 1, ["SITEMAP_REMOVED"], true);
  });
  await withServer("fixed", async (origin) => {
    await check(origin, "Corrected preview (strict)", 0, [], true);
  });
  console.log("All expected SEO demo outcomes verified.");
} finally {
  await rm(work, { recursive: true, force: true });
}
