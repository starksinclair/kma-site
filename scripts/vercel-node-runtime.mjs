/**
 * Align the Vercel function runtime with package.json "engines".
 *
 * Why this exists: @astrojs/vercel 7.x picks the serverless runtime from the
 * Node version running the build, and it only recognises Node 18 and 20
 * (see SUPPORTED_NODE_VERSIONS in the adapter). Anything newer silently falls
 * back to "nodejs18.x", which Vercel now rejects as discontinued — so the
 * deploy fails even though engines says a current version.
 *
 * 7.8.2 is the last 7.x release, and the fix upstream only landed in
 * @astrojs/vercel 8+, which requires Astro 5. Until this project moves to
 * Astro 5, this rewrites the generated runtime after the build.
 *
 * Runs as part of `npm run build`, so Vercel's build command must be
 * `npm run build` (not a bare `astro build`) for it to take effect.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const FUNCTIONS_DIR = ".vercel/output/functions";

/** Every .vc-config.json under the build output. */
async function findConfigs(dir) {
  const found = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return found; // No functions emitted (fully static build).
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await findConfigs(full)));
    } else if (entry.name === ".vc-config.json") {
      found.push(full);
    }
  }
  return found;
}

const pkg = JSON.parse(await readFile("package.json", "utf8"));
const major = /(\d+)/.exec(pkg.engines?.node ?? "")?.[1];

if (!major) {
  console.warn(
    '[vercel-node-runtime] No Node major found in package.json "engines.node"; leaving the runtime alone.'
  );
  process.exit(0);
}

const target = `nodejs${major}.x`;
const configs = await findConfigs(FUNCTIONS_DIR);

if (configs.length === 0) {
  console.log("[vercel-node-runtime] No serverless functions in the output; nothing to do.");
  process.exit(0);
}

let changed = 0;

for (const file of configs) {
  const config = JSON.parse(await readFile(file, "utf8"));

  // Only touch Node functions — edge functions have runtime "edge".
  if (typeof config.runtime !== "string" || !config.runtime.startsWith("nodejs")) {
    continue;
  }
  if (config.runtime === target) continue;

  const previous = config.runtime;
  config.runtime = target;
  await writeFile(file, `${JSON.stringify(config, null, 2)}\n`);
  console.log(`[vercel-node-runtime] ${file}: ${previous} -> ${target}`);
  changed += 1;
}

console.log(
  changed > 0
    ? `[vercel-node-runtime] Updated ${changed} function(s) to ${target}.`
    : `[vercel-node-runtime] All functions already on ${target}.`
);
