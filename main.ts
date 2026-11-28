// A working turkey-run-game-01 entry (Node 22, standard library only): the game is this directory's
// game/ folder, plain static files a desktop browser loads offline (game/index.html and its ES
// modules, no library and no network request), and the program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library. Leave vendor/makefun-game.ts as it is: the scorer
// requires dossier.json to be byte for byte what its own copy writes.
//
// The game: Turkey Run, an original side-scrolling escape. A turkey runs 1000 m to the forest while
// the farmer chases it from behind. Jump the fences, pumpkins and hay bales; duck under the swinging
// carving knives; clear the oven. Every stumble lets the farmer gain; three stumbles and he catches
// the turkey. Corn is points, a golden cob is worth more, and a rare feather buys a life back. Title
// screen, HUD (score, distance, corn, lives, escape progress), paused, caught and escaped screens
// with restart — all drawn from code, no images, no network.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The game must be complete before it is handed in: the page, its modules, and
// at least three screenshots of it running.
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
if (!existsSync(join(gameDir, 'index.html'))) throw new Error('game/index.html is missing');
if (!existsSync(join(gameDir, 'src', 'main.js'))) throw new Error('game/src/main.js is missing');
if (!existsSync(join(gameDir, 'src', 'world.js'))) throw new Error('game/src/world.js is missing');
if (!existsSync(join(gameDir, 'src', 'render.js'))) throw new Error('game/src/render.js is missing');
if (!existsSync(join(gameDir, 'src', 'input.js'))) throw new Error('game/src/input.js is missing');
if (!existsSync(join(gameDir, 'src', 'config.js'))) throw new Error('game/src/config.js is missing');
if (!existsSync(join(gameDir, 'src', 'random.js'))) throw new Error('game/src/random.js is missing');
if (!existsSync(join(gameDir, 'src', 'shots.js'))) throw new Error('game/src/shots.js is missing');
if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing: take 3 or 4 renders of the game first');

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const dossierPath = join(out, 'dossier.json');
writeFileSync(
  dossierPath,
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Say what was handed in, so a failed run is loud instead of silent: the game,
// its screenshots and the dossier the judge reads.
if (!existsSync(dossierPath)) throw new Error('dossier.json was not written');
console.log(`turkey-run: wrote ${dossierPath} from game/ and screenshots/`);
