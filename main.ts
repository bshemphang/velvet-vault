// main.ts — Velvet Vault's entrypoint for the competition (Node 22, stdlib only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output (or $entrykit_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored the platform library's buildDossier.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Check the hand-in with: mkdir -p out && entrykit_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/entry-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.entrykit_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's caps: text_max_bytes shapes the dossier bytes; the rest refuse
// an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files in game/ or 48 MiB of game files in all).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
