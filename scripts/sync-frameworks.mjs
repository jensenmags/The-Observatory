#!/usr/bin/env node
/**
 * Vendor the frameworks package into the Supabase functions directory.
 *
 * Why a copy exists at all: the Supabase CLI bundles what lives under
 * `supabase/functions/`, and Lovable deploys edge functions straight from the
 * git repository. A parent-directory import or a gitignored build artifact
 * would work on one of those paths and break on the other, so the copy is
 * generated, committed, and never hand-edited.
 *
 * packages/frameworks is the single source. Run this after changing it; CI
 * runs it with --check to fail if the two have drifted.
 */

import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";

const SRC = "packages/frameworks";
const DEST = "supabase/functions/_shared/frameworks";
const SKIP = new Set(["package.json", "tsconfig.json", "tsconfig.test.json", "deno.json"]);

const BANNER = `// GENERATED FILE — DO NOT EDIT.
// Source: ${SRC}/{name}
// Regenerate with: npm run sync:frameworks
`;

const check = process.argv.includes("--check");
const files = readdirSync(SRC).filter(
  (f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && !SKIP.has(f),
);

if (!check) {
  rmSync(DEST, { recursive: true, force: true });
  mkdirSync(DEST, { recursive: true });
}

let drifted = [];
for (const name of files) {
  const body = BANNER.replace("{name}", name) + "\n" + readFileSync(join(SRC, name), "utf8");
  const target = join(DEST, name);
  if (check) {
    if (!existsSync(target) || readFileSync(target, "utf8") !== body) drifted.push(name);
  } else {
    writeFileSync(target, body);
  }
}

if (check) {
  if (drifted.length) {
    console.error(`frameworks copy is stale: ${drifted.join(", ")}`);
    console.error("Run: npm run sync:frameworks");
    process.exit(1);
  }
  console.log(`frameworks copy is current (${files.length} files).`);
} else {
  console.log(`Vendored ${files.length} files into ${DEST}`);
}
