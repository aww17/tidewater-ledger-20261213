// Casting and the bite: charging a cast with a sweet-spot power window, the arc through the air,
// the splash, the bobber floating, and the fish that comes to read it. A bite is one of three tells:
// a timid species nibbles the bobber down in small dips before the real plunge, a bold one plunges
// fast, a thief tugs and runs off with bait. Reel in too early or too late and the fish is gone.
// Nothing here draws; render.js reads the phase object, main.js drives the clock.

import { LAYOUT, WATER } from './data.js';
import { pickSpecies, poolForCast } from './state.js';
import { stream } from './rng.js';

export const CAST_PHASE = {
  AIM: 'aim',
  FLY: 'fly',
  WAIT: 'wait',
  BITE: 'bite',
  REEL: 'reel',
};

/** Power meter travel: a full left-to-right sweep in this many seconds, sweet spot near the top third. */
export const POWER = { sweepSeconds: 1.1, sweetLo: 0.62, sweetHi: 0.8, perfectLo: 0.68, perfectHi: 0.755 };

/** The launch point at the rod tip while the angler stands on the dock. */
export function rodTip() {
  return { x: 178, y: 262 };
}

/** Cast power 0..1 maps to a target x across the fishable water; spot shown by zone. */
export function powerToX(power) {
  return WATER.x0 + (WATER.x1 - WATER.x0) * Math.min(1, Math.max(0, power));
}

/** Depth bias: a slightly long/perfect cast reaches deeper water. Kept small. */
export function powerToY(power) {
  const t = Math.min(1, Math.max(0, power));
  return LAYOUT.waterY + 74 + t * 150;
}

export function spotAccuracy(power) {
  const c = (POWER.perfectLo + POWER.perfectHi) / 2;
  return Math.max(0, 1 - Math.abs(power - c) / 0.22);
}

export function isSweet(power) {
  return power >= POWER.sweetLo && power <= POWER.sweetHi;
}

export function isPerfect(power) {
  return power >= POWER.perfectLo && power <= POWER.perfectHi;
}

export function createCast(seed) {
  const c = {
    phase: CAST_PHASE.AIM,
    power: 0,
    powerDir: 1,
    aim: 0.56,
    launched: false,
    flyT: 0,
    flyDuration: 0.8,
    bob: { x: 700, y: 430, restY: 430 },
    wait: null,
    fish: null,
    splash: [],
    splashSeed: stream(seed, 'cast-splash'),
    faint: [],
    hint: '',
    zone: null,
  };
  return c;
}

export function resetCast(c) {
  c.phase = CAST_PHASE.AIM;
  c.power = 0;
  c.powerDir = 1;
  c.launched = false;
  c.wait = null;
  c.fish = null;
  c.hint = '';
  c.zone = null;
}

export function stepPower(c, dt) {
  if (c.phase !== CAST_PHASE.AIM) return;
  c.power += c.powerDir * dt / POWER.sweepSeconds;
  if (c.power >= 1) {
    c.power = 1;
    c.powerDir = -1;
  } else if (c.power <= 0) {
    c.power = 0;
    c.powerDir = 1;
  }
}

/** Begin the flight at the chosen power. Returns the splash target. */
export function launch(c, power) {
  c.power = power;
  c.launched = true;
  c.phase = CAST_PHASE.FLY;
  c.flyT = 0;
  const x = powerToX(power);
  const y = powerToY(power);
  c.flyDuration = 0.55 + power * 0.55;
  c.flight = { x0: rodTip().x, y0: rodTip().y, x1: x, y1: y, peak: 76 + power * 60 };
  c.zone = null;
  return { x, y };
}

/** The lure's position along its arc at t in 0..1. */
export function flightPoint(c, t) {
  const f = c.flight;
  if (f === undefined) return { x: f.x0, y: f.y0 };
  const x = f.x0 + (f.x1 - f.x0) * t;
  const base = f.y0 + (f.y1 - f.y0) * t;
  const y = base - Math.sin(Math.PI * t) * f.peak;
  return { x, y };
}

/**
 * The bobber is down: work out who is coming, on what schedule, with which tell. Deterministic in
 * the seeded stream so screenshots and replays agree.
 */
export function startWait(s, c) {
  const random = stream(s.seed, `wait-${s.castCount}`);
  const info = poolForCast(s, c.bob.x);
  const species = pickSpecies(s, info.pool, info.zone, info.lure);
  const bait = s.owned.baits[s.equipped.bait] ?? 0;
  const biteBoost = bait > 0 ? 1 : 0.55;

  // Distance from the dock (px) grows the wait a touch; dusk and dawn quicken it.
  const far = (c.bob.x - WATER.x0) / (WATER.x1 - WATER.x0);
  const shiftCheer = info.shift === 'dawn' ? 0.82 : info.shift === 'dusk' ? 0.9 : 1.05;
  const baseWait = (2.0 + random() * 4.4 + far * 2.2) * shiftCheer / biteBoost;

  const nibbles = species.bobber === 'timid' ? 2 + Math.floor(random() * 3) : species.bobber === 'thief' ? 2 : 1;
  const nibbleGap = species.bobber === 'timid' ? 0.7 + random() * 0.55 : 0.55 + random() * 0.4;
  const biteWindow = species.bobber === 'bold' ? 0.5 : species.bobber === 'timid' ? 0.8 : 0.66;

  // The fish shadow path: it comes from a side, under the surface, to the bobber.
  const fromRight = random() < 0.5;
  const approachX = c.bob.x + (fromRight ? 120 + random() * 160 : -(120 + random() * 160));
  const depth = WATER.yMid + (random() - 0.5) * 50;

  c.wait = {
    t: 0,
    total: baseWait + nibbles * nibbleGap + 0.9,
    biteAt: baseWait + nibbles * nibbleGap,
    nibbles,
    nibbleGap,
    biteWindow,
    state: 'approach',
    nibbleIndex: 0,
    hint: '',
    fromRight,
    baitLost: false,
  };
  c.fish = {
    species: species.id,
    speciesRef: species,
    x: approachX,
    y: depth,
    depth,
    vx: fromRight ? -1 : 1,
    scare: 0,
    visible: true,
  };
  c.zone = info.zone;
  c.phase = CAST_PHASE.WAIT;
  s.castCount += 1;
  return species;
}

export const HOOK = { MISSED_EARLY: 'early', MISSED_LATE: 'late', BITE: 'on', THIEF: 'thief', NONE: 'none' };

/**
 * The player pressed to hook. Returns what happened given the bobber's clock. The caller decides
 * whether a "bite" actually sets the hook, since the watchdog handles the late case.
 */
export function tryHook(c) {
  if (c.phase !== CAST_PHASE.WAIT || c.wait === null) return HOOK.NONE;
  const w = c.wait;
  if (w.state === 'gone') return HOOK.NONE;
  if (w.state !== 'bite') return HOOK.MISSED_EARLY;
  const over = w.state === 'bite' && c.bob.y > c.bob.restY + 3;
  if (!over && w.bobberPull < 0.35) return HOOK.MISSED_EARLY;
  if (c.fish.speciesRef.bobber === 'thief' && w.bobberPull > 0.72) return HOOK.THIEF;
  return HOOK.BITE;
}

export function markMissed(c, late) {
  if (c.wait === null) return;
  c.wait.state = 'gone';
  c.wait.hint = late ? 'Gone! You were too late.' : 'Too early! It bolted.';
  c.fish.scare = 1;
}

/** Advance the bobber and its visitor. Returns an event string for the caller to react to. */
export function stepWait(c, dt) {
  if (c.phase !== CAST_PHASE.WAIT || c.wait === null) return 'none';
  const w = c.wait;
  const bob = c.bob;
  const fish = c.fish;
  w.t += dt;

  // Bobber idle: sits at restY, with the faint lap of water.
  bob.y += (bob.restY - bob.y) * Math.min(1, dt * 6);

  // Fish approaches from its side until it is under the bobber.
  if (w.state === 'approach') {
    const target = bob.x;
    const dx = target - fish.x;
    const step = Math.sign(dx) * Math.min(Math.abs(dx), 70 * dt);
    fish.x += step;
    if (Math.abs(dx) < 8) w.state = 'nibble';
  } else if (w.state === 'nibble') {
    fish.x = bob.x + Math.sin(w.t * 2.2) * 18;
    const nibbleIndex = Math.floor((w.t - 0) / w.nibbleGap);
    if (nibbleIndex < w.nibbles) {
      // A small dip and a ring on the water as it noses the bait.
      const local = (w.t - nibbleIndex * w.nibbleGap) / 0.32;
      if (local < 1) {
        bob.y = bob.restY + Math.sin(local * Math.PI) * 3.2;
        w.lastNibble = nibbleIndex;
      } else bob.y = bob.restY;
    } else if (w.t >= w.biteAt) {
      w.state = 'bite';
      w.biteStart = w.t;
      bob.y = bob.restY - 4;
    }
  } else if (w.state === 'bite') {
    const local = w.t - w.biteStart;
    w.bobberPull = Math.min(1, local / 0.22);
    // Plunge: the bobber sinks hard, a ring spreads.
    bob.y = bob.restY + w.bobberPull * 22;
    fish.x = bob.x + Math.sin(w.t * 9) * 6;
    fish.y = fish.depth + 14;
    if (local > w.biteWindow) {
      w.state = 'gone';
      w.hint = 'Snapped the bait clean off. It was gone.';
      w.baitLost = true;
      fish.scare = 1;
    }
  } else if (w.state === 'gone') {
    bob.y += (bob.restY + 2 - bob.y) * Math.min(1, dt * 5);
    fish.x += fish.vx * 160 * dt;
    fish.y += 30 * dt;
    fish.visible = Math.abs(fish.x - bob.x) < 260;
  }
  return w.state;
}

/** Pick the fish and its weight after a successful hook. */