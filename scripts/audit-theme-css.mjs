import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const stylesheetPath = resolve(root, "packages/calculator/src/styles.css");
const stylesheet = readFileSync(stylesheetPath, "utf8");
const rootRule = stylesheet.match(/:root\s*\{(?<declarations>[\s\S]*?)\}/u);

if (rootRule?.groups === undefined) {
  throw new Error("The calculator stylesheet must define its theme contract in :root.");
}

const expectedDefaults = new Map([
  ["--tfc-ink", "#17324d"],
  ["--tfc-ink-soft", "#52677a"],
  ["--tfc-paper", "#fffdf7"],
  ["--tfc-surface", "#f4f0e7"],
  ["--tfc-accent", "#e85d04"],
  ["--tfc-accent-hover", "#c94d00"],
  ["--tfc-danger", "#b42318"],
  ["--tfc-border", "#ced7de"],
  ["--tfc-focus", "#1683a5"],
  ["--tfc-brand-mark-ink", "white"],
  ["--tfc-display-ink", "white"],
  ["--tfc-display-ink-muted", "rgb(255 255 255 / 60%)"],
  ["--tfc-active-control-ink", "white"],
  ["--tfc-field-background", "white"],
  ["--tfc-unit-background", "#e8f1f4"],
  ["--tfc-alert-background", "#fff1f0"],
  ["--tfc-overlay-background", "rgb(9 24 38 / 62%)"],
  ["--tfc-transparent", "transparent"],
  ["--tfc-radius", "16px"],
  ["--tfc-container-radius", "var(--tfc-radius)"],
  ["--tfc-brand-mark-radius", "12px"],
  ["--tfc-control-radius", "10px"],
  ["--tfc-display-radius", "14px"],
  ["--tfc-pill-radius", "999px"],
  ["--tfc-key-radius", "11px"],
  ["--tfc-mobile-key-radius", "9px"],
  ["--tfc-results-radius", "12px"],
  ["--tfc-floating-radius", "18px"],
  ["--tfc-dialog-radius", "20px 20px 0 0"],
  ["--tfc-frame-border-width", "1px"],
  ["--tfc-control-border-width", "1px"],
  ["--tfc-divider-border-width", "1px"],
  ["--tfc-tab-border-width", "0"],
  ["--tfc-floating-border-width", "0"],
  ["--tfc-dialog-bottom-border-width", "0"],
  ["--tfc-container-shadow", "0 18px 48px rgb(23 50 77 / 12%)"],
  ["--tfc-control-shadow", "0 2px 0 var(--tfc-border)"],
  ["--tfc-control-active-shadow", "none"],
  ["--tfc-tab-shadow", "0 1px 5px rgb(23 50 77 / 12%)"],
  ["--tfc-floating-shadow", "0 12px 30px rgb(23 50 77 / 28%)"],
  ["--tfc-font", "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"],
  ["--tfc-mono", "\"SFMono-Regular\", Consolas, \"Liberation Mono\", monospace"],
  ["--tfc-heading-weight", "700"],
  ["--tfc-control-weight", "750"],
  ["--tfc-display-weight", "800"],
  ["--tfc-message-weight", "700"],
  ["--tfc-focus-width", "3px"],
  ["--tfc-focus-offset", "2px"],
  ["--tfc-icon-stroke-width", "2"],
  ["--tfc-control-active-translate-y", "1px"],
  ["--tfc-overlay-animation-duration", "140ms"],
  ["--tfc-dialog-animation-duration", "180ms"],
  ["--tfc-motion-easing", "ease-out"],
  ["--tfc-dialog-entry-scale", "0.98"],
]);

const declared = new Map();
for (const match of rootRule.groups.declarations.matchAll(/(?<name>--tfc-[\w-]+)\s*:\s*(?<value>[^;]+);/gu)) {
  declared.set(match.groups.name, match.groups.value.trim().replace(/\s+/gu, " "));
}

const failures = [];
for (const [name, expected] of expectedDefaults) {
  const actual = declared.get(name);
  if (actual === undefined) failures.push(`${name} is missing from :root`);
  else if (actual !== expected) failures.push(`${name} default changed: expected "${expected}", received "${actual}"`);
}

const componentCss = stylesheet.replace(rootRule[0], "");
const compatibilityAliases = new Set(["--tfc-radius"]);
for (const name of expectedDefaults.keys()) {
  if (!compatibilityAliases.has(name) && !componentCss.includes(`var(${name})`)) {
    failures.push(`${name} is declared but not used by component CSS`);
  }
}

for (const selector of [
  ".tfc-root svg.lucide",
  ".tfc-floating-trigger svg.lucide",
  ".tfc-close svg.lucide",
]) {
  if (!componentCss.includes(selector)) failures.push(`Lucide selector is missing: ${selector}`);
}
if (!/stroke-width\s*:\s*var\(--tfc-icon-stroke-width\)/u.test(componentCss)) {
  failures.push("Lucide icons do not consume --tfc-icon-stroke-width");
}

const declarations = componentCss.matchAll(/(?<property>[\w-]+)\s*:\s*(?<value>[^;{}]+);/gu);
for (const match of declarations) {
  const property = match.groups.property;
  const value = match.groups.value.trim();
  const location = `${property}: ${value}`;

  if (/^border(?:-[\w]+)*-radius$/u.test(property) && !/^var\(--tfc-[\w-]+\)$/u.test(value)) {
    failures.push(`Unthemed radius: ${location}`);
  }
  if (/^(?:box|text)-shadow$/u.test(property) && !/^var\(--tfc-[\w-]+\)$/u.test(value)) {
    failures.push(`Unthemed shadow: ${location}`);
  }
  if (property === "filter" && /drop-shadow\(/u.test(value) && !value.includes("var(--tfc-")) {
    failures.push(`Unthemed shadow: ${location}`);
  }
  if (/^(?:border|border-(?:top|right|bottom|left)|border(?:-(?:top|right|bottom|left))?-width|outline|outline-width)$/u.test(property)) {
    const disablesLine = /^(?:0|none)$/u.test(value);
    if (!disablesLine && !value.includes("var(--tfc-")) failures.push(`Unthemed line width: ${location}`);
  }
  if (property === "outline-offset" && !/^var\(--tfc-focus-offset\)$/u.test(value)) {
    failures.push(`Unthemed focus offset: ${location}`);
  }
  if (/^(?:font-family|font-weight|stroke-width)$/u.test(property) && !value.includes("var(--tfc-")) {
    failures.push(`Unthemed typography or icon value: ${location}`);
  }
  if (property === "font" && value !== "inherit" && !value.includes("var(--tfc-")) {
    failures.push(`Unthemed typography value: ${location}`);
  }
  if (
    /^(?:background|background-color|[\w-]*color|fill|stroke)$/u.test(property) &&
    !value.includes("var(--tfc-") &&
    !/^(?:currentColor|inherit|none)$/u.test(value)
  ) {
    failures.push(`Unthemed color: ${location}`);
  }
  if (/^(?:animation|animation-duration|transition|transition-duration)$/u.test(property) && /(?:^|\s)[\d.]+m?s(?:\s|$)/u.test(value) && !value.includes("var(--tfc-")) {
    failures.push(`Unthemed motion timing: ${location}`);
  }
}

if (failures.length > 0) {
  console.error("Theme stylesheet audit failed:\n" + failures.join("\n"));
  process.exit(1);
}

console.log(`Theme stylesheet audit passed for ${expectedDefaults.size} supported properties.`);
