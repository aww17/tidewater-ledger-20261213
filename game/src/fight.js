// The fight: a hooked fish that runs, tires, lunges and sometimes jumps, a line whose tension climbs
// when you reel against a run and slackens when you give line, and a distance to the dock that only
// shrinks while you win. Gear tiers multiply the rod's reeling, the line's breaking strain and the
// stamina a fish must spend. The result is a pure state object that render.js draws and main.js
// steps while the key is held.

import { LAYOUT, WATER } from './data.js';
import { rollWeight, makeCatch } from './state.js';
import { lineOf, rodOf } from './gear.js';
import { stream } from './rng.js';

export const FIGHT_RESULT = { LANDED: 'landed', SNAP: 'snap', LOST: 'lost' };

export const TENSION = { green: 0.52, yellow: 0.78, red: 1.0 };

export function createFight() {
  return {
    active: false,
    species: null,
    weight: 0,
    x: 880,
    y: 470,
    distance: 1,
    tension: 0.35,
    stamina: 1,
    reeling: false,
    run: 0,
    runDir: 0,
    runTimer: 0,
    restTimer: 1.2,
    surge: 0,
    jump: 0,
    jumpDir: 0,
    splashT: 0,
    splashes: [],
    reelAngle: 0,
    elapsed: 0,
    result: null,
    hint: '',
    flash: 0,
    bobbing: 0,
    reelRate: 1,
    torque: 1,
    strain: 1,
    hold: 0,
    lastPress: 0,
    random: null,
    nearMiss: 0,
    landedAt: 0,
  };
}

export function startFight(f, s, species) {
  const random = stream(s.seed, `fight-${s.castCount}-${species.id}`);
  const weight = rollWeight(species, random);
  const rod = rodOf(s);
  const line = lineOf(s);
  const sizeK = Math.min(1.6, Math.max(0.6, weight / ((species.size[0] + species.size[1]) / 2)));
  f.active = true;
  f.species = species;
  f.weight = weight;
  f.x = 900;
  f.y = WATER.yMid + 30;
  f.distance = 1;
  f.tension = 0.32;
  f.stamina = 1;
  f.reeling = false;
  f.run = 0;
  f.runDir = 0;
  f.runTimer = 0.6;
  f.restTimer = 1.4;
  f.surge = 0;
  f.jump = 0;
  f.jumpDir = 0;
  f.splashT = 0;
  f.splashes = [];
  f.reelAngle = 0;
  f.elapsed = 0;
  f.result = null;
  f.hint = '';
  f.flash = 0;
  f.random = random;
  f.reelRate = rod.reel * (0.9 + 0.1 * line.strength);
  f.torque = rod.power;
  f.strain = line.strength * 0.72;
  f.sizeK = sizeK;
  f.power = species.fight.power;
  f.staminaPool = species.fight.stamina;
  f.jumpiness = species.fight.jumps;
  f.hits = 0;
  return weight;
}

/** The line from the rod tip to the fish, with a sag that shrinks as tension rises. */
/**
 * The tip sits up-and-right of the angler's hands on the dock; render.js's rod is drawn to this
 * same point, so the line visibly starts at the rod tip; it mirrors render.js's rodTipFor.
 */
export function fightTip(f) {
  const lift = f.run > 0 ? 1 : 0.2;
  return { x: 302, y: 196 + lift * 14 };
}

export function lineCurve(f) {
  const tip = fightTip(f);
  const end = f.jump > 0 ? { x: f.x, y: f.airY } : { x: f.x, y: f.y };
  const sag = (1 - f.tension) * 120 + 10;
  const mid = { x: (tip.x + end.x) / 2, y: (tip.y + end.y) / 2 + sag };
  return { tip, end, mid };
}

function addSplash(f, strength) {
  f.splashes.push({ x: f.x, y: Math.min(f.y, LAYOUT.waterY + 6), t: 0, strength });
  if (f.splashes.length > 12) f.splashes.shift();
}

/**
 * One fixed step with the reel key held or not. Returns a result string when the fight ends, or
 * null. `dt` seconds. Fish AI: rests, then runs (tension spikes if you keep reeling), and for agile
 * species leaps clear of the water mid-run.
 */
export function stepFight(f, s, dt, reeling) {
  if (!f.active) return null;
  f.elapsed += dt;
  f.reeling = reeling;
  const random = f.random;

  // The fish's behaviour clock: a run every few seconds, shorter as it tires.
  if (f.jump > 0) {
    f.jump -= dt / 0.55;
    f.airY = WATER.yNear - 54 - Math.sin(Math.max(0, f.jump) * Math.PI) * 92;
    if (f.jump <= 0) {
      f.jump = 0;
      addSplash(f, 1);
      f.tension = Math.min(1, f.tension + 0.08);
    }
  } else if (f.run > 0) {
    f.run -= dt;
    f.x += f.runDir * (60 + 90 * (1 - f.stamina)) * dt;
    f.x = Math.max(WATER.x0 + 60, Math.min(1210, f.x));
    if (reeling) {
      f.tension += dt * (1.15 + f.power * 0.9) / f.torque;
    } else {
      f.tension -= dt * 0.55;
      f.distance = Math.min(1, f.distance + dt * 0.06);
    }
    if (f.run <= 0) {
      f.restTimer = 0.9 + random() * 1.6 * (1 - f.stamina * 0.5);
      f.runDir = 0;
    }
  } else {
    f.restTimer -= dt;
    if (reeling) {
      f.distance -= dt * 0.11 * f.reelRate / Math.max(0.75, f.sizeK);
      f.tension += dt * 0.12;
      f.reelAngle += dt * 9 * f.reelRate;
      if (f.stamina > 0.2 && random() < dt * 0.25) {
        // A tired fish still makes a last lunge now and then.
        f.run = 0.6 + random() * 0.5;
        f.runDir = random() < 0.5 ? -1 : 1;
      }
    } else {
      f.tension -= dt * 0.7;
      f.distance = Math.min(1, f.distance + dt * 0.035);
      f.reelAngle += dt * 1.4;
    }
    if (f.restTimer <= 0) {
      f.run = 0.55 + random() * 1.15 * (0.4 + f.stamina);
      f.runDir = random() < 0.55 ? 1 : -1;
      f.restTimer = 1.1 + random() * 1.8;
      if (random() < f.jumpiness && f.stamina > 0.25) {
        f.jump = 1;
        f.airY = WATER.yNear - 54;
      } else {
        addSplash(f, 0.5);
      }
    }
    f.distance = Math.max(0, f.distance);
  }

  f.tension = Math.max(0.05, Math.min(1.04, f.tension));
  // Exhaustion: a fish that is reeled hard loses stamina; giving line lets it recover a hair.
  const strain = Math.max(0.7, f.sizeK);
  const drain = reeling ? 0.1 / strain : 0.01 / strain;
  f.stamina = Math.max(0, f.stamina - drain * dt);
  if (f.stamina < 0.05) f.distance = Math.max(0, f.distance - dt * 0.08);

  // Follow the hook with the fish's depth so it reads under the bobber.
  const targetY = WATER.yMid + 26 + Math.sin(f.elapsed * 1.4) * 16 + (1 - f.distance) * -10;
  f.y += (targetY - f.y) * Math.min(1, dt * 3);
  f.bobbing = Math.sin(f.elapsed * 3.1) * 3;

  // Reel clicks: the renderer reads reelAngle; main.js plays a tick on crossings.
  if (reeling) f.hold += dt;
  else f.hold = 0;

  // Splashes grow and fade.
  for (const p of f.splashes) p.t += dt;
  f.splashes = f.splashes.filter((p) => p.t < 0.7);

  if (f.tension >= TENSION.red - 0.005) {
    f.active = false;
    f.result = FIGHT_RESULT.SNAP;
    f.hint = 'Snap! The line parted.';
    f.flash = 1;
    return FIGHT_RESULT.SNAP;
  }
  if (f.distance <= 0.02 && f.tension < TENSION.red) {
    f.active = false;
    f.result = FIGHT_RESULT.LANDED;
    f.landedAt = f.elapsed;
    f.hint = '';
    return FIGHT_RESULT.LANDED;
  }
  if (f.elapsed > 70) {
    f.active = false;
    f.result = FIGHT_RESULT.LOST;
    f.hint = 'It tired you out and slipped the hook.';
    return FIGHT_RESULT.LOST;
  }
  return null;
}

export function tensionBand(f) {
  if (f.tension >= TENSION.red - 0.16) return 'red';
  if (f.tension >= TENSION.green) return 'yellow';
  return 'green';
}

export function finishCatch(s, f) {
  return makeCatch(s, f.species, f.weight);
}

