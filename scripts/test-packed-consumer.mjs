import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const packageDirectory = resolve(root, "packages/calculator");
const reactVersion = process.argv[2];

if (!/^18\.|^19\./u.test(reactVersion ?? "")) {
  throw new Error("Pass a React 18 or React 19 version as the first argument.");
}

const temporaryDirectory = mkdtempSync(resolve(tmpdir(), "tfc-consumer-"));

try {
  execFileSync("npm", ["run", "build"], { cwd: packageDirectory, stdio: "inherit" });
  const packOutput = execFileSync(
    "npm",
    ["pack", "--json", "--pack-destination", temporaryDirectory],
    {
      cwd: packageDirectory,
      encoding: "utf8",
      env: { ...process.env, npm_config_cache: resolve(temporaryDirectory, "npm-cache") },
    },
  );
  const [{ filename }] = JSON.parse(packOutput);
  const tarball = resolve(temporaryDirectory, filename);

  writeFileSync(
    resolve(temporaryDirectory, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies: {
        "tradesmans-field-calculator": `file:${tarball}`,
        react: reactVersion,
        "react-dom": reactVersion,
      },
    }),
  );

  writeFileSync(
    resolve(temporaryDirectory, "verify.mjs"),
    `
      import { createRequire } from "node:module";
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server";
      import { FieldCalculator, FloatingFieldCalculator } from "tradesmans-field-calculator";
      import { parseLength } from "tradesmans-field-calculator/core";

      const require = createRequire(import.meta.url);
      const commonJs = require("tradesmans-field-calculator");
      const commonJsCore = require("tradesmans-field-calculator/core");
      const stylesheet = require.resolve("tradesmans-field-calculator/styles.css");

      if (typeof FieldCalculator !== "function" || typeof FloatingFieldCalculator !== "function") throw new Error("Missing ESM components");
      if (typeof commonJs.FieldCalculator !== "function") throw new Error("Missing CommonJS component");
      if (typeof parseLength !== "function" || typeof commonJsCore.parseLength !== "function") throw new Error("Missing core export");
      if (!stylesheet.endsWith("styles.css")) throw new Error("Missing stylesheet export");
      if (!renderToStaticMarkup(createElement(FieldCalculator)).includes("Tradesman")) throw new Error("React rendering failed");
    `,
  );

  execFileSync("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund"], {
    cwd: temporaryDirectory,
    stdio: "inherit",
    env: { ...process.env, npm_config_cache: resolve(temporaryDirectory, "npm-cache") },
  });
  execFileSync("node", ["verify.mjs"], { cwd: temporaryDirectory, stdio: "inherit" });

  const installed = JSON.parse(
    readFileSync(resolve(temporaryDirectory, "node_modules/react/package.json"), "utf8"),
  ).version;
  console.log(`Packed consumer passed with React ${installed}.`);
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
