// Tideledger — entry point (Node 22, standard library only).
// A roguelike deckbuilder: chart a branching map of nine floors, play cards from
// your hand with an energy counter, read enemy intents before they land, draft
// rewards and relics, and sink the Drowned Archivist on the final floor.
// This program hands the game in: it copies game/ and screenshots/ beside this
// file to /output and writes /output/dossier.json with the vendored library.
// Locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it:  node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The identity this entry is judged by, printed after the dossier is sealed so
// the log names the game, its systems and its screenshots without touching them.
const ENTRY = {
  title: "Tideledger",
  slug: "best-roguelike-deckbuilder-game-20261212-1600",
  systems: [
    "branching 9-floor run map ending in a boss",
    "hand of cards paid from a 3-energy counter",
    "enemy intents telegraphed before every hit",
    "Soaked / Burning / Weak status combos",
    "card rewards, relics, shop, rest and event rooms",
  ],
};

function countMatches(path: string, pattern: RegExp): number {
  try {
    return (readFileSync(path, "utf8").match(pattern) ?? []).length;
  } catch {
    return 0;
  }
}

function summarizeEntry(): string {
  const src = join(here, "game", "src");
  const cards = countMatches(join(src, "cards.js"), /rarity:/g);
  const enemies = countMatches(join(src, "enemies.js"), /pattern: \[/g);
  const modules = existsSync(src) ? readdirSync(src).filter((f) => f.endsWith(".js")).sort() : [];
  const shots = existsSync(join(here, "screenshots"))
    ? readdirSync(join(here, "screenshots")).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort()
    : [];
  return [
    `${ENTRY.title} (${ENTRY.slug})`,
    `  systems: ${ENTRY.systems.join("; ")}`,
    `  content: ${cards} cards, ${enemies} enemy kinds, modules: ${modules.join(", ")}`,
    `  screenshots: ${shots.join(", ") || "none yet"}`,
  ].join("\n");
}

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// Caps mirror the scorer's gate: at most 4 screenshots of 256 KiB, a game tree
// within 993 entries / 48 MiB, and dossier text capped so the judge view fits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log(summarizeEntry());
  console.log("dossier.json written to " + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error("main.ts: no dossier.json written: " + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
