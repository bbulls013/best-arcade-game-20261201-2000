// Vortex Harvest hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ folders into the output
// directory and writes dossier.json there with the vendored make.fun
// library, so the judge reads exactly the files the browser plays.
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer's gate so a local run fails where grading would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log('dossier.json written for Vortex Harvest');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: dossier refused — ' + err.message);
  for (const line of listProblems(outputDir)) console.error('  ' + line);
  process.exitCode = 1;
}

// Best-effort local diagnosis: name the files most likely over a cap.
function listProblems(dir: string): string[] {
  const notes: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length > 4) notes.push('screenshots/ holds ' + shots.length + ' files (max 4)');
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) notes.push('screenshots/' + name + ' is ' + size + ' bytes (max 262144)');
    }
  } else {
    notes.push('screenshots/ is missing');
  }
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) notes.push('game/index.html is missing');
  return notes;
}
