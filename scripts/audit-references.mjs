import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const words = (...parts) => parts.join("\\s+");
const exact = (...parts) => parts.join("");

const blocked = [
  new RegExp(words("calculated", "industries"), "iu"),
  new RegExp(`${words("tradesman", "calc")}(?!ulator)`, "iu"),
  new RegExp(`(?<!\\d)${String(44 * 100)}(?!\\d)`, "u"),
  new RegExp(exact("ci", "-style"), "iu"),
  new RegExp(words("modeled", "on"), "iu"),
  new RegExp(words("matching", "the", "real"), "iu"),
  new RegExp(exact("iron", "base"), "iu"),
  new RegExp(exact("cla", "ude"), "iu"),
  new RegExp(exact("co", "dex"), "iu"),
  new RegExp(exact("anthro", "pic"), "iu"),
  new RegExp(exact("open", "ai"), "iu"),
  /\/Users\//u,
  /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/u,
  /\b(?:ghp|github_pat|npm|sk_live|pk_live)_[A-Za-z0-9_-]{16,}\b/u,
  /\bAKIA[0-9A-Z]{16}\b/u,
  /\b[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/u,
];

const ignoredDirectories = new Set([".git", "node_modules", "coverage", "playwright-report", "test-results"]);
const binaryExtensions = new Set([".png", ".jpg", ".jpeg", ".gif", ".woff", ".woff2", ".ico", ".tgz"]);

function filesUnder(directory) {
  const output = [];
  for (const entry of readdirSync(directory)) {
    if (ignoredDirectories.has(entry)) continue;
    const full = resolve(directory, entry);
    if (statSync(full).isDirectory()) output.push(...filesUnder(full));
    else if (![...binaryExtensions].some((extension) => entry.toLowerCase().endsWith(extension))) output.push(full);
  }
  return output;
}

export function findingsIn(text, source) {
  return blocked.flatMap((pattern) => pattern.test(text) ? [`${source}: ${pattern.source}`] : []);
}

const findings = filesUnder(root).flatMap((file) => findingsIn(readFileSync(file, "utf8"), relative(root, file)));

const workflowRoot = resolve(root, ".github", "workflows");
if (existsSync(workflowRoot)) {
  for (const file of filesUnder(workflowRoot)) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/uses:\s+([^@\s]+)@([^\s#]+)/gu)) {
      if (!/^[0-9a-f]{40}$/u.test(match[2])) {
        findings.push(`${relative(root, file)}: action ${match[1]} is not pinned to a full commit SHA`);
      }
    }
  }
}

if (existsSync(resolve(root, ".git"))) {
  try {
    execFileSync("git", ["rev-parse", "--verify", "HEAD"], { cwd: root, stdio: "ignore" });
    const history = execFileSync("git", ["log", "-p", "--all"], { cwd: root, encoding: "utf8" });
    findings.push(...findingsIn(history, "git history"));
  } catch {
    // A freshly initialized repository has no objects to inspect yet.
  }
}

if (findings.length > 0) {
  console.error("Publication audit failed:\n" + findings.join("\n"));
  process.exit(1);
}

console.log(`Publication audit passed for ${filesUnder(root).length} text files.`);
