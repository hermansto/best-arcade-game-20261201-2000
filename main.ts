// Comet Courier — entrypoint. Copies the game and its screenshots into the
// output directory and writes the dossier the scorer compares byte for
// byte. Node 22 standard library only; no network, no model calls.
//
// The grader mounts a writable /output; outside it, MAKEFUN_OUTPUT_DIR
// stands in for /output. The output directory itself is never removed —
// only the files inside it are cleared, because the grader mounts it.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_SCHEMA } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function clearInside(dir) {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(name) {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from) || !statSync(from).isDirectory()) {
    throw new Error(`main.ts: ${name}/ is missing from the repository`);
  }
  cpSync(from, to, { recursive: true });
}

// Counts every plain file under a directory, recursively.
function countFiles(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) total += countFiles(path);
    else if (entry.isFile()) total += 1;
  }
  return total;
}

clearInside(outputDir);
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

// Guard: the dossier we just wrote must parse, name its own schema, and
// describe the exact trees we copied — a stale or truncated write fails
// loudly here instead of reaching the grader.
const written = JSON.parse(readFileSync(dossierPath, 'utf8'));
if (written.schema !== DOSSIER_SCHEMA) {
  throw new Error(`main.ts: dossier.json names schema ${written.schema}, expected ${DOSSIER_SCHEMA}`);
}
const gameFiles = countFiles(join(outputDir, 'game'));
const shotFiles = countFiles(join(outputDir, 'screenshots'));
if (gameFiles !== countFiles(join(repoRoot, 'game')) || shotFiles !== countFiles(join(repoRoot, 'screenshots'))) {
  throw new Error('main.ts: the copied game/ or screenshots/ does not match the repository');
}
if (!existsSync(join(outputDir, 'game', 'index.html'))) {
  throw new Error('main.ts: game/index.html did not reach the output directory');
}
