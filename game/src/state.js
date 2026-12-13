// The game's state and its rules: the day clock, coins, bait, owned gear and the ledger. Pure data
// and functions, no canvas and no browser APIs beyond a place to stash nothing: main.js owns the
// screen, cast.js and fight.js own the water. A catch is recorded here, priced here, and the day's
// value and grade come from here.

import {
  BAITS, DAY, LINES, LURES, RODS, SPECIES, START_BAIT, gradeFor, zoneAt,
} from './data.js';
import { randBell, stream } from './rng.js';
import { gearById, lineOf, lureOf, baitCount, shiftOf } from './gear.js';

export const SCREEN = {
  TITLE: 'title',
  CAST: 'cast',
  FIGHT: 'fight',
  CARD: 'card',
  SHOP: 'shop',
  SUMMARY: 'summary',
  PAUSE: 'pause',
  HELP: 'help',
};

export function createState(seed) {
  const s = {
    seed,
    dayT: 0,
    coins: 30,
    owned: {
      rods: { rod0: true },
      lines: { line0: true },
      lures: { lure0: true },
      baits: { ...START_BAIT },
    },
    equipped: { rod: 'rod0', line: 'line0', lure: 'lure0', bait: 'bait0' },
    catches: [],
    lastCatch: null,
    castCount: 0,
    dayOver: false,
    dayValue: 0,
    bestCatch: null,
    toast: [],
    live: null,
  };
  return s;
}

export function advanceTime(s, dt) {
  if (s.dayOver) return;
  s.dayT = Math.min(1, s.dayT + dt / DAY.realSeconds);
  if (s.dayT >= 1) s.dayOver = true;
}

export function addToast(s, text, kind = 'info') {
  s.toast.push({ text, kind, life: 3.2, max: 3.2 });
  if (s.toast.length > 4) s.toast.shift();
}

export function stepToasts(s, dt) {
  for (const t of s.toast) t.life -= dt;
  s.toast = s.toast.filter((t) => t.life > 0);
}

/**
 * Rarity multipliers sharpen the bell curve: a trophy weight is a lucky roll, not the norm.
 * `rollWeight` is called by the bite system and by the shop preview.
 */
export function rollWeight(species, random) {
  const [lo, hi] = species.size;
  let w = randBell(random, lo, hi);
  w = Math.max(lo * 0.7, Math.min(hi * 1.02, w));
  return Math.round(w * 100) / 100;
}

export function weightLength(species, weight) {
  const [lo, hi] = species.size;
  const [ll, lh] = species.len;
  const k = Math.max(0, Math.min(1, (weight - lo * 0.7) / (hi - lo * 0.7)));
  return Math.round((ll + (lh - ll) * k) * 10) / 10;
}

export function isTrophy(species, weight) {
  return weight >= species.size[0] + (species.size[1] - species.size[0]) * 0.86;
}

export function priceCatch(s, species, weight, isTrophyRoll) {
  const lure = lureOf(s);
  const base = weight * species.price * (1 + lure.luck);
  const trophy = isTrophyRoll ? 1.6 : 1;
  const rarity = 1 + (species.rarity - 1) * 0.08;
  return Math.max(1, Math.round(base * trophy * rarity));
}

/** Build a catch object (the thing the ledger lists), without adding it. */
export function makeCatch(s, species, weight) {
  const trophy = isTrophy(species, weight);
  return {
    id: `${species.id}-${s.catches.length}`,
    species: species.id,
    name: species.name,
    rarity: species.rarity,
    weight,
    length: weightLength(species, weight),
    price: priceCatch(s, species, weight, trophy),
    trophy,
  };
}

export function recordCatch(s, c) {
  s.catches.push(c);
  s.lastCatch = c;
  s.dayValue = s.catches.reduce((n, e) => n + e.price, 0);
  if (s.bestCatch === null || c.weight > s.bestCatch.weight) s.bestCatch = c;
  s.live = { species: c.species, weight: c.weight, price: c.price };
}

export function totalValue(s) {
  return s.catches.reduce((n, c) => n + c.price, 0);
}

export function speciesCount(s) {
  return new Set(s.catches.map((c) => c.species)).size;
}

export function summaryOf(s) {
  const grade = gradeFor(totalValue(s));
  const bySpecies = new Map();
  for (const c of s.catches) {
    const row = bySpecies.get(c.species) ?? { id: c.species, name: c.name, kg: 0, count: 0, coins: 0 };
    row.kg += c.weight;
    row.count += 1;
    row.coins += c.price;
    bySpecies.set(c.species, row);
  }
  return {
    total: totalValue(s),
    best: s.bestCatch,
    speciesN: speciesCount(s),
    catches: s.catches.length,
    grade,
    rows: [...bySpecies.values()].sort((a, b) => b.coins - a.coins),
    coins: s.coins,
  };
}

// ---------------------------------------------------------------- shop

export function gearTable(kind) {
  if (kind === 'rod') return RODS;
  if (kind === 'line') return LINES;
  if (kind === 'lure') return LURES;
  return BAITS;
}

/** A shop row's live status: price to pay, whether it is an upgrade, whether it can be bought. */
export function shopEntry(s, kind, item) {
  if (kind === 'bait') {
    return {
      kind, item,
      owned: (s.owned.baits[item.id] ?? 0) > 0,
      equipped: s.equipped.bait === item.id && baitCount(s) > 0,
      price: item.price,
      count: s.owned.baits[item.id] ?? 0,
      canBuy: s.coins >= item.price,
      action: 'buy',
    };
  }
  const bank = kind === 'rod' ? s.owned.rods : kind === 'line' ? s.owned.lines : s.owned.lures;
  const owned = bank[item.id] === true;
  const slot = kind === 'rod' ? 'rod' : kind === 'line' ? 'line' : 'lure';
  const equipped = s.equipped[slot] === item.id;
  return {
    kind, item,
    owned,
    equipped,
    price: item.price,
    canBuy: !owned && s.coins >= item.price,
    action: owned ? (equipped ? 'equipped' : 'equip') : 'buy',
  };
}

export function buyOrEquip(s, kind, item) {
  const row = shopEntry(s, kind, item);
  if (kind === 'bait') {
    if (s.coins < item.price) return 'No coins for that tin.';
    s.coins -= item.price;
    s.owned.baits[item.id] = (s.owned.baits[item.id] ?? 0) + item.pack;
    s.equipped.bait = item.id;
    return `${item.name}: +${item.pack} bait.`;
  }
  if (row.owned) {
    if (kind === 'rod') s.equipped.rod = item.id;
    else if (kind === 'line') s.equipped.line = item.id;
    else s.equipped.lure = item.id;
    return row.equipped ? `${item.name} is already fitted.` : `Equipped ${item.name}.`;
  }
  if (s.coins < item.price) return `Need ${item.price} coins for ${item.name}.`;
  s.coins -= item.price;
  if (kind === 'rod') {
    s.owned.rods[item.id] = true;
    s.equipped.rod = item.id;
  } else if (kind === 'line') {
    s.owned.lines[item.id] = true;
    s.equipped.line = item.id;
  } else {
    s.owned.lures[item.id] = true;
    s.equipped.lure = item.id;
  }
  return `Bought and fitted ${item.name}.`;
}

export function consumeBait(s) {
  autoPackBaits(s);
  const id = s.equipped.bait;
  const have = s.owned.baits[id] ?? 0;
  if (have <= 0) return false;
  s.owned.baits[id] = have - 1;
  return true;
}

export function autoPackBaits(s) {
  // When a tin runs dry, fall back to whatever bait remains; if nothing is left, note it.
  if (baitCount(s) > 0) return;
  for (const def of BAITS) {
    if ((s.owned.baits[def.id] ?? 0) > 0) {
      s.equipped.bait = def.id;
      return;
    }
  }
}

/**
 * Every species that can bite at `x` right now: the zone table, the shift, and the lure's pull all
 * narrow the pool. `poolForCast` is what cast.js asks before it plants a shadow.
 */
export function poolForCast(s, x) {
  const zone = zoneAt(x);
  const shift = shiftOf(s);
  const lure = lureOf(s);
  const inZone = SPECIES.filter((sp) => sp.zones.includes(zone.id) && sp.shifts.includes(shift));
  const pool = inZone.length > 0 ? inZone : SPECIES.filter((sp) => sp.zones.includes(zone.id));
  return { zone, shift, pool, lure };
}

/** A bite's species, drawn by weighted lottery from the legal pool; deterministic per cast. */
export function pickSpecies(s, pool, zone, lure) {
  const random = stream(s.seed, `species-${s.castCount}`);
  let total = 0;
  const weights = [];
  for (const sp of pool) {
    let w = 1 / sp.rarity;
    if (lure.attract.includes(sp.id)) w *= 3.2;
    if (sp.zones[0] === zone.id) w *= 1.25;
    w *= 1 + lure.luck;
    weights.push(w);
    total += w;
  }
  let r = random() * total;
  for (let i = 0; i < pool.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function speciesOf(id) {
  return SPECIES.find((sp) => sp.id === id) ?? SPECIES[0];
}
