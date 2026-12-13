// ASHEN BANNER — hand-in program (Node 22, standard library only).
// A three-mission turn-based tactics game: four heroes against the undead
// on a terrain grid, with range highlights, attack forecasts, counter-
// attacks, status effects and a lich boss. This program copies game/ and
// screenshots/ from beside this file to /output (or MAKEFUN_OUTPUT_DIR
// outside the grader) and writes /output/dossier.json with the vendored
// make.fun library — byte-identical on every run, so the grader's two
// runs agree exactly.
//
// Serve locally with any static server over game/, e.g.:
//   npx serve game        (or open game/index.html in desktop Chrome)
// Verify the hand-in locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Preflight: fail loudly here, with a readable message, rather than
// handing the grader a half-empty output directory.
const required = [
  join(here, 'game', 'index.html'),
  join(here, 'game', 'src', 'main.js'),
  join(here, 'screenshots'),
];
for (const path of required) {
  if (!existsSync(path)) {
    console.error(`Ashen Banner hand-in aborted: missing ${path}`);
    process.exit(1);
  }
}
const shots = readdirSync(join(here, 'screenshots'))
  .filter((name) => /\.(jpe?g|png)$/i.test(name));
if (shots.length < 3 || shots.length > 4) {
  console.error(`Ashen Banner hand-in aborted: expected 3-4 screenshots, found ${shots.length}`);
  process.exit(1);
}
for (const shot of shots) {
  const bytes = statSync(join(here, 'screenshots', shot)).size;
  if (bytes > 262144) {
    console.error(`Ashen Banner hand-in aborted: ${shot} is ${bytes} bytes (cap 262144)`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's caps: dossier text, screenshot count/size, game file budget.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Ashen Banner handed in: ${shots.length} screenshots, dossier.json ${dossier.length} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
