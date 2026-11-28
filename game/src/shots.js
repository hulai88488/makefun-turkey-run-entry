// Staging for screenshots: ?shot=start|play|end (with &seed=N) paints one scene instead
// of running the loop, twice, and sets window.__shotReady so the shot can be taken.
//   start — the title screen, turkey at rest on the farm.
//   play  — mid-run: the turkey jumping a fence, the farmer behind, corn ahead.
//   end   — the caught screen, after a short run.
import { SCREEN_CAUGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function stageShot(name, world) {
  if (name === 'start') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Run the world forward until the turkey is well into the run.
    let guard = 0;
    while (world.state.distance < 120 && guard < 60 * 20) {
      world.step(1 / 60, guard % 90 === 0, false, false);
      guard += 1;
    }
    // Stage the shot cleanly: the turkey mid-jump over a fence, corn ahead, and
    // the farmer behind — never mid-stumble, so the turkey is always visible.
    world.state.turkey.y = 60;
    world.state.turkey.vy = -200;
    world.state.turkey.stumbling = 0;
    world.state.turkey.ducking = false;
    world.state.lives = 3;
    // The farmer has fallen back: the turkey is running clean, mid-jump.
    world.state.farmerGap = 190;
    world.state.obstacles = world.state.obstacles.filter((o) => o.x > 900 || o.x < 100);
    world.state.obstacles.push({ kind: 'fence', x: 520, y: 568, w: 46, h: 52, duck: false, passed: false });
    world.state.pickups = world.state.pickups.filter((p) => p.x > 900 || p.x < 100);
    world.state.pickups.push({ kind: 'corn', x: 700, y: 496, r: 14, taken: false });
    world.state.pickups.push({ kind: 'golden', x: 780, y: 496, r: 14, taken: false });
    return { screen: SCREEN_PLAY, best: 1840 };
  }
  // end: run until the farmer catches the turkey.
  let guard = 0;
  while (!world.state.over && guard < 60 * 60) {
    world.step(1 / 60, false, false, false);
    // Never jump, so the obstacles land their hits.
    guard += 1;
  }
  return { screen: SCREEN_CAUGHT, best: 2140 };
}
