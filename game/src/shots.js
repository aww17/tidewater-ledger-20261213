// The four deterministic screenshot tableaux (?shot=1..4). Each one builds a real game state and
// view through the same functions the live game uses (makeCatch, recordCatch, startFight, startWait,
// lineCurve) and then nudges a few numbers so the frozen frame shows the exact moment wanted. No
// timers, no random at paint time: the same seed paints the same pixels every load.

import { LAYOUT, SPECIES_BY_ID, RODS, LINES, LURES, BAITS, gradeFor } from './data.js';
import { makeCatch, recordCatch } from './state.js';
import { startWait, CAST_PHASE } from './cast.js';
import { startFight, lineCurve } from './fight.js';
import { shadowsFor, bubblesFor } from './ambient.js';

const CATCH_LOG = [
  ['dace', 0.31],
  ['mooncarp', 3.84],
  ['silverbream', 2.12],
  ['reedpike', 2.67],
  ['embertrout', 1.74],
];

/** Populate a state with the mid-day log the cover and card show. */
function seedLog(state, entries) {
  for (const [id, kg] of entries) {
    const sp = SPECIES_BY_ID[id];
    const c = makeCatch(state, sp, kg);
    recordCatch(state, c);
  }
}

function baseView(game) {
  return {
    t: 0,
    dayT: game.state.dayT,
    seed: game.seed,
    live: {
      coins: game.state.coins,
      caught: game.state.catches.length,
      dayValue: game.state.dayValue,
      target: gradeFor(game.state.dayValue).min,
    },
    owned: game.state.owned,
    equipped: game.state.equipped,
    state: game.state,
    ledgerRows: game.state.catches.map((c) => ({ name: c.name, weight: c.weight, length: c.length, rarity: c.rarity, price: c.price, trophy: c.trophy })),
    shadows: shadowsFor(game.ambient, 0),
    bubbles: bubblesFor(game.ambient),
    floaters: [],
    splashes: [],
    toasts: [],
    hooked: false,
    anglerPose: { lean: 0, reel: false, reelAngle: 0 },
  };
}

function shot1(game) {
  // COVER: mid-fight, a good fish breaking the surface, yellow tension, five catches logged.
  const s = game.state;
  s.dayT = 0.36;
  seedLog(s, CATCH_LOG);
  s.coins = 142;
  const sp = SPECIES_BY_ID.mooncarp;
  startFight(game.fight, s, sp);
  const f = game.fight;
  f.weight = 4.2;
  f.x = 862;
  f.y = 446;
  f.distance = 0.46;
  f.tension = 0.68;
  f.stamina = 0.57;
  f.elapsed = 3.1;
  f.run = 0.9;
  f.runDir = -1;
  f.reeling = true;
  f.reelAngle = 2.1;
  f.jump = 0;
  f.splashes = [
    { x: 868, y: LAYOUT.waterY + 4, t: 0.12, strength: 1 },
    { x: 812, y: LAYOUT.waterY + 6, t: 0.34, strength: 0.7 },
  ];
  const v = baseView(game);
  const curve = lineCurve(f);
  v.screen = 'fight';
  v.hooked = true;
  v.fish = {
    recipe: sp.art,
    x: f.x,
    y: f.y,
    length: 168,
    height: 52,
    flip: true,
  };
  v.line = { end: curve.end, sag: (1 - f.tension) * 120 + 10 };
  v.fight = f;
  v.splashes = f.splashes;
  v.anglerPose = { lean: 1, reel: true, reelAngle: 2.1, lift: 1 };
  v.prompt = 'A run! Give line (let go) until the tension drops';
  v.floaters = [{ x: 980, y: 222, text: 'HOOKED!', color: '#ffe27a', life: 1.1, max: 1.5 }];
  return v;
}

function shot2(game) {
  // CATCH CARD: a trophy on the card, ledger already updated behind it.
  const s = game.state;
  s.dayT = 0.44;
  seedLog(s, CATCH_LOG);
  s.coins = 96;
  const sp = SPECIES_BY_ID.sturgeon;
  const c = makeCatch(s, sp, 17.8);
  recordCatch(s, c);
  game.catchCard = c;
  const v = baseView(game);
  v.screen = 'card';
  v.catchCard = c;
  v.anglerPose = { lean: 0.4, reel: false };
  v.floaters = [{ x: LAYOUT.dockW + 4, y: 470, text: 'LANDED!', color: '#ffe27a', life: 1.2, max: 1.5 }];
  return v;
}

function shot3(game) {
  // TACKLE SHOP: several upgrades owned, one line about to be bought, coins to spend.
  const s = game.state;
  s.dayT = 0.52;
  seedLog(s, CATCH_LOG);
  s.coins = 118;
  s.owned.rods.rod1 = true;
  s.owned.rods.rod2 = true;
  s.equipped.rod = 'rod2';
  s.owned.lines.line1 = true;
  s.equipped.line = 'line1';
  s.owned.lures.lure1 = true;
  s.owned.lures.lure3 = true;
  s.equipped.lure = 'lure3';
  s.owned.baits.bait1 = 40;
  s.owned.baits.bait2 = 0;
  s.equipped.bait = 'bait1';
  const v = baseView(game);
  v.screen = 'shop';
  v.tables = { rods: RODS, lines: LINES, lures: LURES, baits: BAITS };
  v.hover = 'line:line2';
  return v;
}

function shot4(game) {
  // DUSK BITE: bobber plunging, "!" ring, shadows converging, orange dusk.
  const s = game.state;
  s.dayT = 0.86;
  seedLog(s, CATCH_LOG.slice(0, 4));
  s.coins = 63;
  const c = game.cast;
  c.bob.x = 818;
  c.bob.restY = 452;
  c.bob.y = 452;
  c.phase = CAST_PHASE.WAIT;
  startWait(s, c);
  const w = c.wait;
  w.state = 'bite';
  w.biteStart = 0;
  w.t = 0.3;
  w.bobberPull = 0.9;
  w.lastBiteSound = true;
  c.bob.y = c.bob.restY;
  c.fish.x = c.bob.x;
  c.fish.y = c.fish.depth + 14;
  const v = baseView(game);
  v.screen = 'cast';
  v.cast = { phase: CAST_PHASE.WAIT, power: 0.7, aimX: c.bob.x };
  v.bobber = c.bob;
  v.shadowFish = [{
    recipe: c.fish.speciesRef.art,
    x: c.bob.x + 30,
    y: c.fish.y + 6,
    vx: -1,
    size: 70 + c.fish.speciesRef.size[1] * 4,
    phase: 0.6,
    alpha: 0.8,
  }];
  v.biting = true;
  v.bitePull = 0.18;
  v.ringT = 0.55;
  v.line = { end: { x: c.bob.x, y: c.bob.y - 20 }, sag: 30 };
  v.anglerPose = { lean: 0.2, reel: false };
  v.prompt = 'NOW. SPACE or click to set the hook';
  v.floaters = [];
  // Converging shadows around the float, plus the hooked shadow under it.
  const duskShadows = [
    { recipe: SPECIES_BY_ID.goldtench.art, x: 560, y: 430, vx: 1, size: 44, phase: 1, alpha: 0.5 },
    { recipe: SPECIES_BY_ID.duskcat.art, x: 860, y: 500, vx: -1, size: 52, phase: 2, alpha: 0.5 },
    { recipe: SPECIES_BY_ID.glasseel.art, x: 640, y: 540, vx: 1, size: 58, phase: 3, alpha: 0.42 },
    { recipe: SPECIES_BY_ID.goldtench.art, x: 960, y: 420, vx: -1, size: 40, phase: 4, alpha: 0.4 },
  ];
  v.shadows = [...shadowsFor(game.ambient, 0), ...duskShadows];
  v.dayT = s.dayT;
  v.live.target = gradeFor(s.dayValue).min;
  return v;
}

/**
 * Stage a shot over a fresh Game. Returns { view } which main.js paints. `game` carries the seed
 * and its ambient life; every other object here is built locally.
 */
export function stageShot(name, game) {
  const n = name.replace('shot', '');
  if (n === '2') return { view: shot2(game) };
  if (n === '3') return { view: shot3(game) };
  if (n === '4') return { view: shot4(game) };
  return { view: shot1(game) };
}

