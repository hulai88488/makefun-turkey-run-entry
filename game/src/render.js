// The renderer: draws the world on a canvas, scaled from the fixed 1280x720 logical
// field to whatever window the browser gives it. Everything is drawn from code —
// no images, no network — so the game looks the same offline.
import { ESCAPE_DISTANCE, FIELD, OBSTACLES, PALETTE, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyBottom);
    g.addColorStop(1, '#7a2d12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // The low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1060, 150, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.25)';
    ctx.beginPath();
    ctx.arc(1060, 150, 78, 0, Math.PI * 2);
    ctx.fill();
    // Clouds.
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    for (const c of state.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 56 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 34 * c.s, c.y + 6 * c.s, 40 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(state) {
    ctx.fillStyle = PALETTE.hillFar;
    for (const h of state.hills) {
      ctx.beginPath();
      ctx.arc(h.x, FIELD.groundY + 40, h.r, Math.PI, 0);
      ctx.fill();
    }
    // A line of trees on the near hill.
    for (const tr of state.trees) {
      const x = tr.x;
      const y = FIELD.groundY - 6;
      const s = tr.s;
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(x - 3 * s, y - 34 * s, 6 * s, 34 * s);
      ctx.fillStyle = '#4a7a2e';
      ctx.beginPath();
      ctx.moveTo(x, y - 78 * s);
      ctx.lineTo(x - 26 * s, y - 28 * s);
      ctx.lineTo(x + 26 * s, y - 28 * s);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - 96 * s);
      ctx.lineTo(x - 18 * s, y - 52 * s);
      ctx.lineTo(x + 18 * s, y - 52 * s);
      ctx.closePath();
      ctx.fill();
    }
    // The ground.
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY + 10, FIELD.width, FIELD.height - FIELD.groundY - 10);
    // Grass tufts, scrolling with the run.
    ctx.strokeStyle = PALETTE.grass;
    ctx.lineWidth = 3;
    const off = (state.distance * 24) % 90;
    for (let x = -off; x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 8);
      ctx.lineTo(x + 6, FIELD.groundY - 4);
      ctx.moveTo(x + 12, FIELD.groundY + 8);
      ctx.lineTo(x + 18, FIELD.groundY - 6);
      ctx.stroke();
    }
  }

  function drawTurkey(state, x, y, opts) {
    const t = state.turkey;
    const ducking = opts.ducking ?? t.ducking;
    const stumbling = opts.stumbling ?? t.stumbling;
    const bob = opts.bob ?? Math.sin(state.time * 14) * 2;
    const h = ducking ? PLAYER.duckHeight : PLAYER.height;
    const bodyY = y - h;
    if (stumbling > 0 && Math.floor(state.time * 12) % 2 === 0) return; // flash while hurt
    ctx.save();
    ctx.translate(x, bodyY);
    // Tail feathers, fanned behind.
    const tailCols = PALETTE.tail;
    for (let i = 0; i < 4; i++) {
      const a = -0.9 + i * 0.42;
      ctx.save();
      ctx.translate(6, 26);
      ctx.rotate(a);
      ctx.fillStyle = tailCols[i % tailCols.length];
      ctx.beginPath();
      ctx.ellipse(-14, 0, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(30, 30, 32, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(28, 32, 20, 13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Legs, running.
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 4;
    const legSwing = Math.sin(state.time * 16) * 8;
    ctx.beginPath();
    ctx.moveTo(22, 52);
    ctx.lineTo(22 + legSwing, 58 + Math.max(0, -bob));
    ctx.moveTo(38, 52);
    ctx.lineTo(38 - legSwing, 58 + Math.max(0, bob));
    ctx.stroke();
    // Head and neck.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(52, 2, 10, 26);
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(58, 6, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak and wattle.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(68, 4);
    ctx.lineTo(80, 8);
    ctx.lineTo(68, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(60, 16, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(61, 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state) {
    // The farmer chases from the left, his distance set by the gap behind the turkey.
    const gap = state.farmerGap;
    const x = PLAYER.x - gap - 40;
    const bob = Math.sin(state.time * 12) * 3;
    ctx.save();
    ctx.translate(x, FIELD.groundY - 96 + bob);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 7;
    const swing = Math.sin(state.time * 12) * 10;
    ctx.beginPath();
    ctx.moveTo(-6, 60);
    ctx.lineTo(-6 + swing, 92);
    ctx.moveTo(8, 60);
    ctx.lineTo(8 - swing, 92);
    ctx.stroke();
    // Body: shirt and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -18, 22, 38, 42, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-14, 44, 30, 22);
    // Arms, pumping.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-14, 30);
    ctx.lineTo(-26, 44 - swing * 0.5);
    ctx.moveTo(16, 30);
    ctx.lineTo(28, 44 + swing * 0.5);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(1, 8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(1, -2, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-9, -14, 20, 12);
    ctx.restore();
    // His shout, when he is close.
    if (gap < 110) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 20px ' + 'system-ui, sans-serif';
      ctx.fillText('Come back here!', x - 10, FIELD.groundY - 116);
    }
  }

  function drawObstacle(o, state) {
    const def = OBSTACLES[o.kind];
    if (o.kind === 'fence') {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(o.x, o.y + 6, 6, def.height - 6);
      ctx.fillRect(o.x + def.width - 6, o.y + 6, 6, def.height - 6);
      ctx.fillRect(o.x, o.y + 10, def.width, 8);
      ctx.fillRect(o.x, o.y + 28, def.width, 8);
    } else if (o.kind === 'pumpkin') {
      ctx.fillStyle = PALETTE.pumpkin;
      ctx.beginPath();
      ctx.ellipse(o.x + def.width / 2, o.y + def.height / 2 + 6, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b95c14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(o.x + def.width / 2 - 10, o.y + 8);
      ctx.quadraticCurveTo(o.x + def.width / 2, o.y + 26, o.x + def.width / 2 - 10, o.y + 40);
      ctx.moveTo(o.x + def.width / 2 + 10, o.y + 8);
      ctx.quadraticCurveTo(o.x + def.width / 2, o.y + 26, o.x + def.width / 2 + 10, o.y + 40);
      ctx.stroke();
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(o.x + def.width / 2 - 3, o.y - 4, 6, 10);
    } else if (o.kind === 'hay') {
      ctx.fillStyle = PALETTE.hay;
      roundRect(ctx, o.x, o.y + 4, def.width, def.height - 4, 12);
      ctx.fill();
      ctx.strokeStyle = '#b8933f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x + 8, o.y + 14);
      ctx.lineTo(o.x + def.width - 8, o.y + 14);
      ctx.moveTo(o.x + 8, o.y + 26);
      ctx.lineTo(o.x + def.width - 8, o.y + 26);
      ctx.stroke();
    } else if (o.kind === 'knife') {
      // A carving knife swings from a branch above: duck under it. It hangs from o.y,
      // the rope from the branch, then the handle and the blade down to head height.
      const swing = Math.sin(state.time * 2.2 + o.x * 0.01) * 0.22;
      ctx.save();
      ctx.translate(o.x + def.width / 2, o.y);
      ctx.rotate(swing);
      // The rope runs from the branch above the screen down to the handle.
      ctx.strokeStyle = '#5d3a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -o.y);
      ctx.lineTo(0, 60);
      ctx.stroke();
      ctx.fillStyle = PALETTE.knifeHandle;
      roundRect(ctx, -6, 58, 12, 26, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-8, 84);
      ctx.lineTo(8, 84);
      ctx.lineTo(4, 150);
      ctx.lineTo(-4, 150);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (o.kind === 'oven') {
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, o.x, o.y, def.width, def.height, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenDoor;
      roundRect(ctx, o.x + 14, o.y + 34, def.width - 28, 62, 6);
      ctx.fill();
      // The fire inside, and the heat shimmer above.
      ctx.fillStyle = PALETTE.ovenFire;
      ctx.beginPath();
      ctx.moveTo(o.x + 26, o.y + 88);
      ctx.quadraticCurveTo(o.x + 34, o.y + 58, o.x + 48, o.y + 66);
      ctx.quadraticCurveTo(o.x + 62, o.y + 58, o.x + 70, o.y + 88);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff5a4e';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('OVEN', o.x + 26, o.y + 22);
    }
  }

  function drawPickup(p, state) {
    if (p.kind === 'feather') {
      const sway = Math.sin(state.time * 3 + p.x * 0.02) * 4;
      ctx.save();
      ctx.translate(p.x + sway, p.y);
      ctx.rotate(-0.4);
      ctx.fillStyle = PALETTE.feather;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9bfa8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 16);
      ctx.stroke();
      ctx.restore();
    } else {
      const golden = p.kind === 'golden';
      const pulse = golden ? 1 + Math.sin(state.time * 6) * 0.12 : 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = golden ? PALETTE.golden : PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 16, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = golden ? '#b8860b' : '#c9a227';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5, -12);
        ctx.lineTo(i * 5, 12);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7a2e';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(-8, -26);
      ctx.lineTo(8, -26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHUD(state, best) {
    // Top bar: score, distance, corn and lives.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, 14, 560, 56, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px ' + 'system-ui, sans-serif';
    ctx.fillText('Score ' + Math.floor(state.score), 32, 50);
    ctx.font = '20px ' + 'system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(Math.floor(state.distance) + ' m', 210, 49);
    ctx.fillText('Corn ' + state.corn, 330, 49);
    // Lives as hearts.
    for (let i = 0; i < 3; i++) {
      const x = 452 + i * 36;
      const y = 42;
      ctx.fillStyle = i < state.lives ? '#ff5a4e' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 6);
      ctx.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
      ctx.fill();
    }
    // The escape progress: a bar to the forest, with the turkey's mark on it.
    const w = 420;
    const x0 = FIELD.width - w - 24;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x0, 14, w, 56, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px ' + 'system-ui, sans-serif';
    ctx.fillText('Forest', x0 + 14, 34);
    const frac = Math.min(state.distance / ESCAPE_DISTANCE, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, x0 + 14, 42, w - 28, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    roundRect(ctx, x0 + 14, 42, Math.max(10, (w - 28) * frac), 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px ' + 'system-ui, sans-serif';
    ctx.fillText(Math.floor(ESCAPE_DISTANCE - state.distance) + ' m to go', x0 + w - 118, 34);
    if (best > 0) {
      const label = 'Best ' + Math.floor(best);
      ctx.font = '15px ' + 'system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, FIELD.width - tw - 34, 80, tw + 20, 26, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(label, FIELD.width - tw - 24, 98);
    }
  }

  function drawPanel(title, lines, hint, accent) {
    ctx.fillStyle = 'rgba(10, 6, 3, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 640;
    const h = 320 + lines.length * 30;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = accent || PALETTE.text;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 18);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, FIELD.width / 2, y + 72);
    ctx.font = '20px ' + 'system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    let ly = y + 122;
    for (const line of lines) {
      ctx.fillText(line, FIELD.width / 2, ly);
      ly += 32;
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + 'system-ui, sans-serif';
    ctx.fillText(hint, FIELD.width / 2, y + h - 30);
    ctx.textAlign = 'left';
  }

  function draw(screen, state, best) {
    drawSky(state);
    drawHills(state);
    if (screen === SCREEN_TITLE) {
      // A calm farm behind the title: the turkey at rest, the farmer far off.
      drawTurkey(state, 420, FIELD.groundY, { ducking: false, stumbling: 0, bob: 0 });
      drawPanel(
        'TURKEY RUN',
        ['Thanksgiving is coming. The farmer is coming for you.', 'Run 600 m to the forest and escape dinner.', 'Space / click — jump      Down — duck under the knives'],
        'Press Space or click to run',
        '#f5a623',
      );
      return;
    }
    for (const o of state.obstacles) drawObstacle(o, state);
    for (const p of state.pickups) drawPickup(p, state);
    drawTurkey(state, PLAYER.x, FIELD.groundY - state.turkey.y, {});
    drawFarmer(state);
    drawHUD(state, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The turkey is catching its breath.'], 'Press P or Space to keep running', '#f5a623');
    } else if (screen === SCREEN_CAUGHT) {
      drawPanel(
        'CAUGHT!',
        ['The farmer got you at ' + Math.floor(state.distance) + ' m.', 'Score ' + Math.floor(state.score) + '   ·   Corn ' + state.corn + '   ·   Best ' + Math.floor(Math.max(best, state.score))],
        'Press Space or click to try again',
        '#ff5a4e',
      );
    } else if (screen === SCREEN_ESCAPED) {
      drawPanel(
        'ESCAPED!',
        ['You made the forest — no Thanksgiving dinner this year.', 'Score ' + Math.floor(state.score) + '   ·   Corn ' + state.corn + '   ·   Best ' + Math.floor(Math.max(best, state.score))],
        'Press Space or click to run again',
        '#4ade80',
      );
    }
  }

  return { draw, fit };
}
