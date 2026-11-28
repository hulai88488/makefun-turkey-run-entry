// The simulation: the turkey, the farmer, the obstacles and the corn. It knows nothing
// about drawing or input — it takes a step in seconds and a pair of flags (jump, duck) and
// returns which events happened, so the loop can announce them and change screens.
import { ESCAPE_DISTANCE, FARMER, FIELD, LIVES, OBSTACLES, PLAYER, RUN, SPAWN, STEP } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1 << 0;
export const EVENT_CORN = 1 << 1;
export const EVENT_GOLDEN = 1 << 2;
export const EVENT_FEATHER = 1 << 3;
export const EVENT_CAUGHT = 1 << 4;
export const EVENT_ESCAPED = 1 << 5;

const OBSTACLE_KINDS = Object.keys(OBSTACLES);

function weightedKind(rng) {
  let total = 0;
  for (const k of OBSTACLE_KINDS) total += OBSTACLES[k].weight;
  let roll = rng.next() * total;
  for (const k of OBSTACLE_KINDS) {
    roll -= OBSTACLES[k].weight;
    if (roll <= 0) return k;
  }
  return OBSTACLE_KINDS[0];
}

export function createWorld(rng) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    corn: 0,
    lives: LIVES,
    speed: RUN.speedStart,
    over: false,
    escaped: false,
    turkey: { y: 0, vy: 0, ducking: false, stumbling: 0 },
    farmerGap: FARMER.startGap,
    obstacles: [],
    pickups: [],
    spawnIn: 1.1,
    featherIn: RUN.featherEverySeconds,
    // The scrolling scenery: three parallax layers, each a list of x positions.
    hills: [],
    trees: [],
    clouds: [],
  };

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.corn = 0;
    state.lives = LIVES;
    state.speed = RUN.speedStart;
    state.over = false;
    state.escaped = false;
    state.turkey = { y: 0, vy: 0, ducking: false, stumbling: 0 };
    state.farmerGap = FARMER.startGap;
    state.obstacles = [];
    state.pickups = [];
    state.spawnIn = 1.1;
    state.featherIn = RUN.featherEverySeconds;
    state.hills = [];
    state.trees = [];
    state.clouds = [];
    for (let i = 0; i < 5; i++) state.hills.push({ x: i * 320 + rng.range(0, 120), r: rng.range(120, 220) });
    for (let i = 0; i < 8; i++) state.trees.push({ x: i * 190 + rng.range(0, 90), s: rng.range(0.7, 1.3) });
    for (let i = 0; i < 5; i++) state.clouds.push({ x: i * 300 + rng.range(0, 140), y: rng.range(40, 170), s: rng.range(0.7, 1.4) });
  }

  function turkeyRect() {
    const t = state.turkey;
    const h = t.ducking ? PLAYER.duckHeight : PLAYER.height;
    return { x: PLAYER.x, y: FIELD.groundY - t.y - h, w: PLAYER.width, h };
  }

  function spawnObstacle() {
    const kind = weightedKind(rng);
    const def = OBSTACLES[kind];
    // A knife hangs from a branch above: it only threatens a standing turkey, so it is
    // placed so its blade ends at head height. Everything else stands on the ground.
    // The blade is 150 px tall and must end just below a standing turkey's head (562),
    // so the rope starts at groundY - 200 = 420 and the blade bottom lands at 570.
    const y = kind === 'knife' ? FIELD.groundY - 200 : FIELD.groundY - def.height;
    state.obstacles.push({ kind, x: FIELD.width + 40, y, w: def.width, h: def.height, duck: def.duck, passed: false });
  }

  function spawnPickup(kind) {
    // Corn floats at jump height or on the ground; a feather drifts at head height.
    const y = kind === 'feather'
      ? FIELD.groundY - 150
      : (rng.next() < 0.5 ? FIELD.groundY - 24 : FIELD.groundY - 130);
    state.pickups.push({ kind, x: FIELD.width + 40, y, r: kind === 'feather' ? 16 : 14, taken: false });
  }

  function step(dt, jump, duck, idle) {
    if (state.over || state.escaped) return EVENT_NONE;
    let events = EVENT_NONE;
    state.time += dt;

    // The run gets faster with distance, and the spawn gap shrinks with it.
    const hundred = Math.floor(state.distance / 100);
    state.speed = Math.min(RUN.speedStart + hundred * RUN.speedPer100m, RUN.speedMax);
    const pxPerSec = state.speed * 14;

    // The turkey: jump physics, ducking, and the stumble timer.
    const t = state.turkey;
    if (jump && t.y === 0 && t.stumbling <= 0) {
      t.vy = PLAYER.jumpVelocity;
      t.ducking = false;
    }
    t.ducking = duck && t.y === 0;
    if (t.y > 0 || t.vy !== 0) {
      t.vy -= PLAYER.gravity * dt;
      t.y += t.vy * dt;
      if (t.y <= 0) { t.y = 0; t.vy = 0; }
    }
    if (t.stumbling > 0) t.stumbling -= dt;

    // Distance and score: a metre a tick, plus the corn already banked.
    const metres = state.speed * dt;
    state.distance += metres;
    state.score += metres;

    // The farmer: he gains on every stumble and falls back while the turkey runs clean.
    if (t.stumbling > 0) state.farmerGap -= FARMER.stumbleGain * dt * 2;
    else state.farmerGap += FARMER.recoverPerSecond * dt;
    state.farmerGap = Math.max(FARMER.catchGap - 40, Math.min(FARMER.startGap + 60, state.farmerGap));

    // Spawn obstacles and pickups.
    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawnObstacle();
      if (rng.next() < 0.55) spawnPickup(rng.next() < 0.12 ? 'golden' : 'corn');
      const interval = Math.max(SPAWN.start - hundred * SPAWN.shrinkPer100m, SPAWN.min);
      state.spawnIn = interval * rng.range(0.85, 1.25);
    }
    state.featherIn -= dt;
    if (state.featherIn <= 0) {
      spawnPickup('feather');
      state.featherIn = RUN.featherEverySeconds * rng.range(0.9, 1.3);
    }

    // Scroll the scenery.
    for (const h of state.hills) { h.x -= pxPerSec * 0.12 * dt; if (h.x < -h.r) { h.x = FIELD.width + rng.range(0, 200); h.r = rng.range(120, 220); } }
    for (const tr of state.trees) { tr.x -= pxPerSec * 0.45 * dt; if (tr.x < -60) { tr.x = FIELD.width + rng.range(0, 200); tr.s = rng.range(0.7, 1.3); } }
    for (const c of state.clouds) { c.x -= pxPerSec * 0.06 * dt; if (c.x < -120) { c.x = FIELD.width + rng.range(0, 160); c.y = rng.range(40, 170); } }

    // Move obstacles; a passed one pays a point, a hit costs a life.
    const rect = turkeyRect();
    for (const o of state.obstacles) {
      o.x -= pxPerSec * dt;
      if (!o.passed && o.x + o.w < PLAYER.x) { o.passed = true; state.score += 1; }
      if (t.stumbling <= 0 && o.x < rect.x + rect.w && o.x + o.w > rect.x) {
        // A knife only hits a standing turkey; ground obstacles only hit a turkey on the ground.
        // The hitbox is forgiving: the turkey's feet need only clear 70% of the obstacle's
        // height, so a jump that looks clear plays clear.
        const clearHeight = o.h * 0.7;
        const verticalHit = o.duck
          ? (rect.y < o.y + o.h && !t.ducking)
          : (rect.y + rect.h > o.y + o.h - clearHeight + 6);
        if (verticalHit) {
          state.lives -= 1;
          t.stumbling = PLAYER.stumble;
          state.farmerGap -= FARMER.stumbleGain;
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            state.over = true;
            events |= EVENT_CAUGHT;
          }
        }
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -80);

    // Pickups: a collected cob pays, a feather buys a life back.
    for (const p of state.pickups) {
      p.x -= pxPerSec * dt;
      if (!p.taken && Math.abs(p.x - (PLAYER.x + PLAYER.width / 2)) < 44 && Math.abs(p.y - (rect.y + rect.h / 2)) < 52) {
        p.taken = true;
        if (p.kind === 'corn') { state.score += RUN.cornPoints; state.corn += 1; events |= EVENT_CORN; }
        else if (p.kind === 'golden') { state.score += RUN.goldenPoints; state.corn += 1; events |= EVENT_GOLDEN; }
        else if (p.kind === 'feather') { state.lives = Math.min(LIVES, state.lives + 1); events |= EVENT_FEATHER; }
      }
    }
    state.pickups = state.pickups.filter((p) => !p.taken && p.x > -60);

    // The forest: reach it and the turkey escapes.
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
