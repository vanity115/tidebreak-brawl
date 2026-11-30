// Tidebreak Brawl — hand-in program for the make.fun "best two-player
// fighting game" bounty (Node 22, standard library only).
//
// What it does, in order:
//   1. copies this repo's game/ and screenshots/ into the output folder
//      (/output in the grader, $MAKEFUN_OUTPUT_DIR when run locally);
//   2. asks the vendored make.fun library to build dossier.json, the
//      summary the judge reads, from exactly those copied files;
//   3. prints a one-line receipt of what was handed in, so a local run
//      shows the entry's shape before it is submitted anywhere.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const ENTRY_TITLE = 'Tidebreak Brawl';
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the gate applies to a game entry: dossier text, screenshots,
// and the size and shape of the game/ tree.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));

// My receipt line: count what actually landed in the output folder.
function countFiles(dir: string): number {
  let n = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    n += statSync(p).isDirectory() ? countFiles(p) : 1;
  }
  return n;
}
const gameFiles = countFiles(join(out, 'game'));
const shotFiles = readdirSync(join(out, 'screenshots')).length;
console.log(`${ENTRY_TITLE}: handed in ${gameFiles} game files and ${shotFiles} screenshots; dossier.json written to ${out}`);
