// Ambient life and effects that drift over the scene without being the action: background fish
// shadows at three depths, rising bubbles, drifting motes, and the little floating "purchase" text
// that pops when a real cast can be read. The shadows are here for the first two seconds: the water
// should look alive before a single cast.

import { SPECIES_BY_ID, VIEW, WATER } from './data.js';
import { stream } from './rng.js';

const SHADOW_SPECIES = ['dace', 'mooncarp', 'glasseel', 'embertrout', 'silverbream', 'velvetperch', 'reedpike', 'lanternfish', 'goldtench', 'duskcat'];

export function createAmbient(seed) {
  const random = stream(seed, 'ambient');
  const shadows = [];
  for (let i = 0; i < 9; i += 1) {
    const sp = SPECIES_BY_ID[SHADOW_SPECIES[i % SHADOW_SPECIES.length]];
    shadows.push({
      recipe: sp.art,
      x: WATER.x0 + random() * (WATER.x1 - WATER.x0),
      y: WATER.yTop + 40 + random() * (WATER.yDeep - WATER.yTop - 10),
      vx: (random() < 0.5 ? -1 : 1) * (14 + random() * 18),
      size: 26 + random() * 26,
      phase: random() * Math.PI * 2,
      alpha: 0.24 + random() * 0.2,
    });
  }
  const bubbles = [];
  for (let i = 0; i < 14; i += 1) {
    bubbles.push({
      x: WATER.x0 + random() * (VIEW.width - WATER.x0),
      y: WATER.yMid + random() * (VIEW.height - WATER.yMid),
      r: 1.5 + random() * 2.5,
      speed: 14 + random() * 22,
      life: 0.4 + random() * 0.6,
    });
  }
  const motes = [];
  for (let i = 0; i < 30; i += 1) {
    motes.push({ x: random() * VIEW.width, y: 340 + random() * 420, r: 0.8 + random() * 1.6, speed: 4 + random() * 8, phase: random() * 6.28 });
  }
  return { shadows, bubbles, motes };
}

/** Advance ambient life. Pure drift: shadows turn at the water's edges, bubbles loop upward. */
export function stepAmbient(a, dt) {
  for (const sh of a.shadows) {
    sh.x += sh.vx * dt;
    if (sh.x < WATER.x0 - 40) {
      sh.x = WATER.x0 - 40;
      sh.vx = Math.abs(sh.vx);
    } else if (sh.x > WATER.x1 + 30) {
      sh.x = WATER.x1 + 30;
      sh.vx = -Math.abs(sh.vx);
    }
    sh.y += Math.sin(sh.phase + sh.x * 0.01) * 2 * dt;
  }
  for (const b of a.bubbles) {
    b.y -= b.speed * dt;
    if (b.y < WATER.yTop + 16) {
      b.y = VIEW.height - 20;
    }
  }
  for (const m of a.motes) {
    m.y -= m.speed * dt;
    m.x += Math.sin(m.phase + m.y * 0.01) * 4 * dt;
    if (m.y < 340) m.y = 760;
  }
}

/** Shadows for the renderer, with the drawing angle of the fish facing its travel direction. */
export function shadowsFor(a, t) {
  return a.shadows.map((sh) => ({
    recipe: sh.recipe,
    x: sh.x,
    y: sh.y,
    vx: sh.vx,
    size: sh.size,
    phase: sh.phase + t,
    alpha: sh.alpha,
  }));
}

export function bubblesFor(a) {
  return a.bubbles.map((b) => ({ x: b.x, y: b.y, r: b.r, life: 0.6 + 0.3 * Math.sin(b.y) }));
}
