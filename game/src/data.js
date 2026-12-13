// Data tables for The Tidewater Ledger: everything that is a number or a name lives here.
// Species carry their own fight character and a procedural-art recipe so one draw routine can
// paint ten very different fish. Gear tables hold upgrade tiers; zone tables say what bites where
// and when. No behaviour lives in this file, only the world it is made of.

export const VIEW = { width: 1280, height: 800 };

/** Top HUD bar, waterline, dock-between-posts and the ledger's column rectangle. */
export const LAYOUT = {
  topbar: 68,
  shoreY: 318,
  dockX: 0,
  dockW: 300,
  dockY: 432,
  horizonY: 330,
  waterY: 330,
  ledgerX: 768,
  ledgerW: 492,
  ledgerY: 596,
  ledgerH: 196,
};

/** The fishable water: cast targets live between x0 and x1 at the given depth range. */
export const WATER = {
  x0: 360,
  x1: 1216,
  yTop: 350,
  yNear: 404,
  yMid: 478,
  yDeep: 558,
};

export const FONT = {
  ui: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, monospace',
};

// ---------------------------------------------------------------- zones

export const ZONES = [
  { id: 'reeds', label: 'Reed Beds', color: '#6f9a4e', x0: WATER.x0, x1: 610 },
  { id: 'open', label: 'Open Water', color: '#4f9fae', x0: 610, x1: 930 },
  { id: 'deep', label: 'Deep Channel', color: '#3b6f9e', x0: 930, x1: WATER.x1 },
];

export function zoneAt(x) {
  if (x < 610) return ZONES[0];
  if (x < 930) return ZONES[1];
  return ZONES[2];
}

// ---------------------------------------------------------------- time of day

/**
 * The day runs dawn -> dusk over seventy minutes of game time mapped to real seconds. Shifts are
 * equal thirds; each species lists the shifts it is active in.
 */
export const SHIFTS = ['dawn', 'noon', 'dusk'];
export const SHIFT_LABEL = { dawn: 'Dawn', noon: 'Noon', dusk: 'Dusk' };
export const DAY = { startHour: 5.4, endHour: 19.2, realSeconds: 240 };

export function shiftAt(dayT) {
  if (dayT < 1 / 3) return 'dawn';
  if (dayT < 2 / 3) return 'noon';
  return 'dusk';
}

// ---------------------------------------------------------------- species
//
// `size`     [minKg, maxKg] typical; trophy rolls above.
// `len`      [minCm, maxCm] scaled with weight.
// `price`    coins per kilogram before lures.
// `zones`    where it bites, `shifts` when it bites.
// `bobber`   the bite tell: 'timid' small dips, 'bold' a plunge, 'thief' a sharp tug that steals bait.
// `fight`    run strength and stamina pool; `jumps` lifts it into the air.
// `art`      shape recipe for fishart.js.

export const SPECIES = [
  {
    id: 'dace',
    name: 'Copper Dace',
    rarity: 1,
    price: 9,
    size: [0.16, 0.44],
    len: [16, 27],
    zones: ['reeds', 'open'],
    shifts: ['dawn', 'noon', 'dusk'],
    bobber: 'timid',
    fight: { power: 0.45, stamina: 0.8, speed: 0.55, jumps: 0.1 },
    art: {
      body: 'lean', length: 1.9, height: 0.52, hue: 'copper', fin: '#b5643a',
      belly: '#f3d2a4', pattern: 'lateral', eye: '#241a12', tail: 'fan',
    },
    blurb: 'A modest starter fish, quick to bite and quick to give up.',
  },
  {
    id: 'reedpike',
    name: 'Reed Pike',
    rarity: 3,
    price: 14,
    size: [1.2, 3.6],
    len: [42, 66],
    zones: ['reeds'],
    shifts: ['dawn', 'noon'],
    bobber: 'bold',
    fight: { power: 0.85, stamina: 1.35, speed: 0.8, jumps: 0.25 },
    art: {
      body: 'pike', length: 2.3, height: 0.5, hue: 'reed', fin: '#3f6b34',
      belly: '#c7d6a2', pattern: 'bars', eye: '#e8b431', tail: 'square',
    },
    blurb: 'An ambush hunter of the shallows. It strikes hard and runs.',
  },
  {
    id: 'mooncarp',
    name: 'Moonbelly Carp',
    rarity: 2,
    price: 11,
    size: [2.4, 7.5],
    len: [38, 65],
    zones: ['open', 'deep'],
    shifts: ['noon', 'dusk'],
    bobber: 'timid',
    fight: { power: 0.7, stamina: 1.7, speed: 0.5, jumps: 0.12 },
    art: {
      body: 'round', length: 1.45, height: 0.95, hue: 'moon', fin: '#7d8fb5',
      belly: '#f1e2b8', pattern: 'scales', eye: '#2b2b3a', tail: 'fan',
    },
    blurb: 'Slow, round and stubborn. It fights like a bucket of water and wins.',
  },
  {
    id: 'glasseel',
    name: 'Glass Eel',
    rarity: 2,
    price: 12,
    size: [0.6, 2.4],
    len: [55, 88],
    zones: ['deep', 'reeds'],
    shifts: ['dawn', 'dusk'],
    bobber: 'thief',
    fight: { power: 0.65, stamina: 1.2, speed: 0.7, jumps: 0.02 },
    art: {
      body: 'eel', length: 2.6, height: 0.24, hue: 'glass', fin: '#5f7f8c',
      belly: '#d3e7e6', pattern: 'pectoral', eye: '#141a1d', tail: 'fin',
    },
    blurb: 'A ribbon of clear water. Quick, slippery and a known bait thief.',
  },
  {
    id: 'embertrout',
    name: 'Ember Trout',
    rarity: 3,
    price: 16,
    size: [0.9, 3.2],
    len: [32, 54],
    zones: ['open'],
    shifts: ['dawn'],
    bobber: 'timid',
    fight: { power: 0.8, stamina: 1.1, speed: 0.78, jumps: 0.55 },
    art: {
      body: 'trout', length: 1.9, height: 0.55, hue: 'ember', fin: '#b8482c',
      belly: '#f6d38f', pattern: 'spots', eye: '#2a1c14', tail: 'fork',
    },
    blurb: 'Dawn-lit and fiery. Famous for leaping when hooked.',
  },
  {
    id: 'velvetperch',
    name: 'Velvet Perch',
    rarity: 2,
    price: 13,
    size: [0.5, 1.8],
    len: [24, 38],
    zones: ['reeds', 'deep'],
    shifts: ['noon'],
    bobber: 'timid',
    fight: { power: 0.7, stamina: 0.85, speed: 0.6, jumps: 0.2 },
    art: {
      body: 'perch', length: 1.5, height: 0.7, hue: 'velvet', fin: '#5d3f74',
      belly: '#e9c6a0', pattern: 'bars', eye: '#f2c14e', tail: 'fan',
    },
    blurb: 'A purple-backed perch with a spiny crest and a proud wobble.',
  },
  {
    id: 'silverbream',
    name: 'Silver Bream',
    rarity: 2,
    price: 15,
    size: [1.0, 3.9],
    len: [30, 46],
    zones: ['open'],
    shifts: ['noon', 'dusk'],
    bobber: 'bold',
    fight: { power: 0.6, stamina: 1.0, speed: 0.6, jumps: 0.3 },
    art: {
      body: 'round', length: 1.55, height: 0.85, hue: 'silver', fin: '#8a99a8',
      belly: '#f7f7ee', pattern: 'sheen', eye: '#2a2f36', tail: 'fork',
    },
    blurb: 'A flat, bright coin of a fish. The market loves its shine.',
  },
  {
    id: 'duskcat',
    name: 'Dusk Catfish',
    rarity: 3,
    price: 18,
    size: [2.0, 6.4],
    len: [44, 72],
    zones: ['deep'],
    shifts: ['dusk'],
    bobber: 'bold',
    fight: { power: 0.95, stamina: 1.6, speed: 0.45, jumps: 0.05 },
    art: {
      body: 'cat', length: 1.8, height: 0.6, hue: 'dusk', fin: '#474a6c',
      belly: '#cbc3d2', pattern: 'mottle', eye: '#1d1a2a', tail: 'fork', whiskers: true,
    },
    blurb: 'A whiskered bottom-feeder that drags the line down at last light.',
  },
  {
    id: 'goldtench',
    name: 'Gold Tench',
    rarity: 3,
    price: 22,
    size: [1.4, 4.8],
    len: [34, 52],
    zones: ['reeds'],
    shifts: ['dawn', 'dusk'],
    bobber: 'thief',
    fight: { power: 0.75, stamina: 1.25, speed: 0.6, jumps: 0.15 },
    art: {
      body: 'round', length: 1.5, height: 0.82, hue: 'gold', fin: '#c8902f',
      belly: '#f8e8a6', pattern: 'scales', eye: '#3b2a12', tail: 'fan',
    },
    blurb: 'A golden ghost in green water. Skilled at sliding off a loose hook.',
  },
  {
    id: 'lanternfish',
    name: 'Lantern Ray',
    rarity: 4,
    price: 30,
    size: [1.8, 5.5],
    len: [50, 84],
    zones: ['deep'],
    shifts: ['noon'],
    bobber: 'timid',
    fight: { power: 0.9, stamina: 1.45, speed: 0.7, jumps: 0.2 },
    art: {
      body: 'ray', length: 1.7, height: 0.9, hue: 'lantern', fin: '#3d6f7a',
      belly: '#cfe9de', pattern: 'glow', eye: '#123038', tail: 'fin',
    },
    blurb: 'A winged drift of the deep channel, lit from beneath.',
  },
  {
    id: 'sturgeon',
    name: 'King Sturgeon',
    rarity: 5,
    price: 42,
    size: [9.0, 24.0],
    len: [110, 158],
    zones: ['deep'],
    shifts: ['dawn', 'dusk'],
    bobber: 'bold',
    fight: { power: 1.25, stamina: 2.4, speed: 0.6, jumps: 0.3 },
    art: {
      body: 'sturgeon', length: 2.4, height: 0.5, hue: 'king', fin: '#5a6470',
      belly: '#d8cfb6', pattern: 'scutes', eye: '#201a14', tail: 'fork', snout: true,
    },
    blurb: 'The trophy of the lake. Older than the dock and twice as stubborn.',
  },
  {
    id: 'bogcrab',
    name: 'Marsh Crab',
    rarity: 1,
    price: 7,
    size: [0.3, 0.8],
    len: [12, 18],
    zones: ['reeds'],
    shifts: ['dawn', 'noon', 'dusk'],
    bobber: 'thief',
    fight: { power: 0.35, stamina: 0.45, speed: 0.4, jumps: 0.0 },
    art: {
      body: 'crab', length: 1.2, height: 0.8, hue: 'marsh', fin: '#8c4a2e',
      belly: '#d8b28a', pattern: 'shell', eye: '#1a1410', tail: 'none', legs: true,
    },
    blurb: 'A grumpy little bait-robber. Not worth much, but never absent.',
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

// ---------------------------------------------------------------- gear

export const RODS = [
  { id: 'rod0', name: 'Reed Poles', price: 0, power: 1.0, reel: 1.0, desc: 'A bundle of cut reeds. It bends. That is all.' },
  { id: 'rod1', name: 'Hickory Rod', price: 45, power: 1.18, reel: 1.1, desc: 'Sturdy wood, honest action.' },
  { id: 'rod2', name: 'Split Cane', price: 110, power: 1.35, reel: 1.22, desc: 'Glued and varnished, casts true.' },
  { id: 'rod3', name: 'Tidecarbon', price: 240, power: 1.55, reel: 1.38, desc: 'Black as a storm, light as a reed.' },
];

export const LINES = [
  { id: 'line0', name: 'Linen Line', price: 0, strength: 1.0, desc: 'Coarse and soft. Snaps under a hard run.' },
  { id: 'line1', name: 'Braided Silk', price: 50, strength: 1.3, desc: 'Smooth, strong, forgiving.' },
  { id: 'line2', name: 'Tarred Flax', price: 120, strength: 1.65, desc: 'Waterproofed for the deep channel.' },
  { id: 'line3', name: 'Steel Core', price: 260, strength: 2.1, desc: 'Almost nothing down there can part it.' },
];

export const LURES = [
  { id: 'lure0', name: 'Plain Hook', price: 0, attract: [], luck: 0, desc: 'Bare hook and a prayer.' },
  { id: 'lure1', name: 'Copper Spinner', price: 40, attract: ['dace', 'reedpike', 'silverbream'], luck: 0.1, desc: 'Flashes for the bright fish.' },
  { id: 'lure2', name: 'Glow Bead', price: 95, attract: ['glasseel', 'lanternfish', 'duskcat', 'sturgeon'], luck: 0.18, desc: 'Deep fish see it in the dark.' },
  { id: 'lure3', name: 'Reed Swimmer', price: 130, attract: ['reedpike', 'mooncarp', 'goldtench', 'velvetperch'], luck: 0.22, desc: 'Creeps through the weeds like lunch.' },
];

export const BAITS = [
  { id: 'bait0', name: 'Hand Worms', price: 10, pack: 30, bite: 1.0, desc: 'Dug from the bank. Thirty to a tin.' },
  { id: 'bait1', name: 'Sweet Corn', price: 16, pack: 40, bite: 1.18, desc: 'Carp and bream cannot resist.' },
  { id: 'bait2', name: 'Herring Strip', price: 26, pack: 35, bite: 1.35, desc: 'For the teeth in the deep.' },
];

export const START_BAIT = { bait0: 30 };

// ---------------------------------------------------------------- lures' effect

export function lureAttract(lureId, speciesId) {
  const lure = LURES.find((l) => l.id === lureId);
  return lure !== undefined && lure.attract.includes(speciesId);
}

// ---------------------------------------------------------------- rarity labels

export const RARITY_LABEL = ['Common', 'Common', 'Uncommon', 'Rare', 'Very Rare', 'Trophy'];

// ---------------------------------------------------------------- grade thresholds

export const TARGETS = [
  { min: 0, grade: 'Hollow Net', note: 'A quiet day on the water.' },
  { min: 90, grade: 'Working Dip', note: 'Enough for bread and bait.' },
  { min: 200, grade: 'Steady Hand', note: 'The ledger is honest and full.' },
  { min: 360, grade: 'Tidewater Striker', note: 'The dock folk will talk about this.' },
  { min: 560, grade: 'Keeper of the Ledger', note: 'A day for the town records.' },
  { min: 820, grade: 'Legend of Reedwater', note: 'Old King Sturgeon would nod.' },
];

export function gradeFor(value) {
  let out = TARGETS[0];
  for (const tier of TARGETS) if (value >= tier.min) out = tier;
  return out;
}
