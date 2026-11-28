// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
//
// The game: a turkey runs for the forest, 1000 m away, while the farmer chases it from behind.
// Jump the fences, pumpkins and hay bales; duck under the swinging carving knives; clear the oven
// (it is tall — only a full jump makes it). Every stumble lets the farmer gain; three stumbles and
// he catches the turkey. Corn is points; a golden cob is worth more; a rare feather buys a life back.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The distance, in metres, the turkey must cover to reach the forest and escape. */
export const ESCAPE_DISTANCE = 600;

export const PLAYER = {
  x: 260,
  width: 64,
  height: 58,
  duckHeight: 36,
  jumpVelocity: 900,
  gravity: 1200,
  /** Seconds of stumble after a hit: the turkey cannot be hurt again while it flashes. */
  stumble: 1.4,
};

export const LIVES = 3;

export const RUN = {
  /** Metres per second at the start, and how much faster the run gets per 100 m. */
  speedStart: 9,
  speedPer100m: 1.1,
  speedMax: 20,
  /** How many metres a corn cob is worth, and the points it pays. */
  cornPoints: 10,
  goldenPoints: 25,
  /** A feather is rare: one every ~45 s of clean running, and it buys one life back. */
  featherEverySeconds: 45,
};

/** Obstacle kinds. `h` is its height in px; `duck` means the turkey must duck under it. */
export const OBSTACLES = {
  fence: { width: 46, height: 52, duck: false, weight: 3 },
  pumpkin: { width: 52, height: 40, duck: false, weight: 3 },
  hay: { width: 60, height: 44, duck: false, weight: 2 },
  knife: { width: 34, height: 150, duck: true, weight: 2 },
  oven: { width: 96, height: 120, duck: false, weight: 0.4 },
};

/** Seconds between obstacle spawns, shrinking as the run gets faster. */
export const SPAWN = { start: 2.6, min: 1.3, shrinkPer100m: 0.12 };

/** The farmer: how far behind the turkey he starts, and how a stumble moves him. */
export const FARMER = {
  startGap: 210,
  catchGap: 46,
  stumbleGain: 62,
  /** He falls back this many px per second while the turkey runs clean. */
  recoverPerSecond: 14,
};

export const PALETTE = {
  skyTop: '#f7b733',
  skyBottom: '#fc4a1a',
  sun: '#fff3c4',
  hillFar: '#c98a3d',
  hillNear: '#a8652a',
  ground: '#7a4a22',
  groundTop: '#8f5a2b',
  grass: '#5d8a3c',
  turkeyBody: '#8a5230',
  turkeyWing: '#6b3d22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c0392b'],
  head: '#f5e6d0',
  beak: '#e8a33c',
  wattle: '#e5534b',
  leg: '#e8a33c',
  farmerShirt: '#3b6ea5',
  farmerOveralls: '#2c4a6e',
  farmerHat: '#d9a441',
  farmerSkin: '#e8b98a',
  knifeBlade: '#dfe3e8',
  knifeHandle: '#4a2c14',
  oven: '#3a3f4a',
  ovenDoor: '#23262e',
  ovenFire: '#ff7b24',
  fence: '#8a5a2b',
  pumpkin: '#e67e22',
  hay: '#d9b45b',
  corn: '#f2c94c',
  golden: '#ffd700',
  feather: '#f5efe6',
  panel: 'rgba(20, 14, 8, 0.82)',
  text: '#fff8ec',
  muted: '#e8cfa8',
  danger: '#ff5a4e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
