import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const lock = JSON.parse(readFileSync(resolve(root, "package-lock.json"), "utf8"));
const allowed = new Set(["0BSD", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MIT"]);
const failures = [];
let checked = 0;

for (const [location, manifest] of Object.entries(lock.packages)) {
  if (!location.startsWith("node_modules/") || manifest.dev || manifest.devOptional || manifest.optional) continue;
  if (manifest.link) continue;
  checked += 1;
  if (!allowed.has(manifest.license)) failures.push(`${location}: ${manifest.license ?? "missing license"}`);
}

if (failures.length > 0) {
  console.error("Runtime dependency license audit failed:\n" + failures.join("\n"));
  process.exit(1);
}

console.log(`Runtime dependency license audit passed for ${checked} packages.`);
