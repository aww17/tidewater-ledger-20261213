// The sky and its lake: palettes blended across the day (dawn teal and gold, noon high blue, dusk
// orange), the sun's path, distant hills, a reed shore and the water's body with god-rays, weeds and
// rocks. Everything here draws under the action; render.js paints the dock, angler and fish on top.

import { LAYOUT, VIEW, WATER } from './data.js';

function mix(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbMix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${Math.round(mix(ca[0], cb[0], t))},${Math.round(mix(ca[1], cb[1], t))},${Math.round(mix(ca[2], cb[2], t))})`;
}

const PALETTES = [
  {
    at: 0,
    skyTop: '#123a55',
    skyMid: '#2f7d88',
    skyLow: '#f0b06a',
    waterTop: '#237a83',
    waterMid: '#155561',
    waterDeep: '#0a2b38',
    glow: '#ffd79a',
    sun: '#fff0c4',
    hillFar: '#4d7f86',
    hillNear: '#2c5a5e',
    reed: '#244a34',
    reedTip: '#5f7d3f',
  },
  {
    at: 0.5,
    skyTop: '#2c7fb8',
    skyMid: '#7fc0d8',
    skyLow: '#d9ecdf',
    waterTop: '#2d97a0',
    waterMid: '#166a75',
    waterDeep: '#0b3a47',
    glow: '#fdf3c0',
    sun: '#fffbe4',
    hillFar: '#6f9c9e',
    hillNear: '#3b7370',
    reed: '#2b5a3c',
    reedTip: '#789241',
  },
  {
    at: 1,
    skyTop: '#283a66',
    skyMid: '#a3626c',
    skyLow: '#f3a253',
    waterTop: '#2c7078',
    waterMid: '#174a58',
    waterDeep: '#0a2530',
    glow: '#ffc78a',
    sun: '#ffe2a0',
    hillFar: '#5d5470',
    hillNear: '#362f48',
    reed: '#26382f',
    reedTip: '#6a6a3a',
  },
];

/** Palette at dayT 0..1, the middle palette weighted by a triangle peak at noon. */
export function paletteAt(dayT) {
  const t = Math.max(0, Math.min(1, dayT));
  let lo = PALETTES[0];
  let hi = PALETTES[1];
  let k = t / 0.5;
  if (t > 0.5) {
    lo = PALETTES[1];
    hi = PALETTES[2];
    k = (t - 0.5) / 0.5;
  }
  k = Math.max(0, Math.min(1, k));
  k = k * k * (3 - 2 * k);
  const out = { dayT: t };
  for (const key of Object.keys(lo)) {
    if (key === 'at') continue;
    out[key] = rgbMix(lo[key], hi[key], k);
  }
  return out;
}

/** The sun's screen position: an arc from the right-eastern dawn to the western dusk. */
export function sunAt(dayT) {
  const t = Math.max(0, Math.min(1, dayT));
  const x = 1040 - 880 * t;
  const y = 232 - Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.04) / 0.92))) * 150;
  return { x, y };
}

/** A soft backdrop of hills: three layered silhouettes, low-frequency humps, fixed seed-free. */
function hillLayer(ctx, baseY, amp, color, offset, step) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, baseY);
  for (let x = 0; x <= VIEW.width + step; x += step) {
    const t = (x + offset) / 260;
    const y = baseY - (Math.sin(t) * 0.5 + Math.sin(t * 2.3 + 1.2) * 0.32 + Math.sin(t * 0.6) * 0.5) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
}

function reeds(ctx, pal, t) {
  // A reed band along the far shore, with cattail heads and reflections.
  const y = LAYOUT.shoreY;
  ctx.fillStyle = pal.reed;
  ctx.fillRect(0, y + 8, VIEW.width, 26);
  const stems = 150;
  for (let i = 0; i < stems; i += 1) {
    const x = (i * 173 + 41) % VIEW.width;
    const h = 26 + ((i * 37) % 34);
    const sway = Math.sin(t * 0.7 + i * 0.9) * 3;
    ctx.strokeStyle = i % 5 === 0 ? pal.reedTip : pal.reed;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y + 20);
    ctx.quadraticCurveTo(x + sway, y + 20 - h * 0.6, x + sway * 1.6, y + 20 - h);
    ctx.stroke();
    if (i % 11 === 0) {
      ctx.fillStyle = i % 22 === 0 ? '#7a4c2e' : '#5c3c24';
      ctx.beginPath();
      ctx.ellipse(x + sway * 1.6, y + 20 - h + 3, 2.6, 7, sway * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A near clump of reeds on the left bank for depth.
  ctx.fillStyle = pal.reed;
  for (let i = 0; i < 26; i += 1) {
    const x = 10 + i * 5.4;
    const h = 70 + ((i * 53) % 60);
    const sway = Math.sin(t * 0.9 + i * 0.7) * 5;
    ctx.strokeStyle = i % 4 === 0 ? pal.reedTip : pal.reed;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, LAYOUT.shoreY + 30);
    ctx.quadraticCurveTo(x + sway * 0.5, LAYOUT.shoreY + 30 - h * 0.6, x + sway, LAYOUT.shoreY + 30 - h);
    ctx.stroke();
  }
}

export function drawSky(ctx, dayT, t) {
  const pal = paletteAt(dayT);
  const g = ctx.createLinearGradient(0, 0, 0, LAYOUT.horizonY + 30);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, LAYOUT.horizonY + 30);

  agents(ctx, pal, t);

  // Sun and its halo.
  const sun = sunAt(dayT);
  const halo = ctx.createRadialGradient(sun.x, sun.y, 6, sun.x, sun.y, 150);
  halo.addColorStop(0, pal.glow);
  halo.addColorStop(0.25, 'rgba(255,224,160,0.55)');
  halo.addColorStop(1, 'rgba(255,224,160,0)');
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 160, sun.y - 160, 320, 320);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 26, 0, Math.PI * 2);
  ctx.fill();

  // Distant hills and shore.
  hillLayer(ctx, LAYOUT.horizonY - 6, 46, pal.hillFar, 0, 40);
  hillLayer(ctx, LAYOUT.horizonY + 4, 30, pal.hillNear, 120, 32);
  reeds(ctx, pal, t);
  return pal;
}

/** Birds for the open sky and a couple of drifting cloud banks; static shapes, tiny motion. */
function agents(ctx, pal, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + t * 6) % (VIEW.width + 300)) - 150;
    const cy = 90 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 110 - i * 12, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 6, 70, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,40,50,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const bx = 340 + i * 92 + Math.sin(t * 0.4 + i) * 20;
    const by = 84 + (i % 3) * 26;
    const flap = Math.sin(t * 3 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by - 2 + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 8, by - 2 + flap);
    ctx.stroke();
  }
  void pal;
}

/** The water body, its surface, rays, weeds, rocks and a far reflection of the shore. */
export function drawWater(ctx, dayT, t) {
  const pal = paletteAt(dayT);
  const g = ctx.createLinearGradient(0, LAYOUT.waterY, 0, VIEW.height);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(0.42, pal.waterMid);
  g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, LAYOUT.waterY, VIEW.width, VIEW.height - LAYOUT.waterY);

  // Sun reflection column on the surface.
  const sun = sunAt(dayT);
  ctx.save();
  ctx.globalAlpha = 0.16;
  const refl = ctx.createLinearGradient(0, LAYOUT.waterY, 0, VIEW.height);
  refl.addColorStop(0, pal.glow);
  refl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = refl;
  ctx.beginPath();
  ctx.moveTo(sun.x - 50, LAYOUT.waterY);
  ctx.lineTo(sun.x + 50, LAYOUT.waterY);
  ctx.lineTo(sun.x + 220, VIEW.height);
  ctx.lineTo(sun.x - 220, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // God rays slanting down from the surface, shimmering.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i += 1) {
    const x0 = 320 + i * 190;
    const drift = Math.sin(t * 0.3 + i * 1.7) * 26;
    const alpha = 0.045 + 0.025 * Math.sin(t * 0.6 + i);
    const rg = ctx.createLinearGradient(x0, LAYOUT.waterY, x0 - 120, VIEW.height);
    rg.addColorStop(0, `rgba(255,238,180,${alpha})`);
    rg.addColorStop(1, 'rgba(255,238,180,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x0 + drift, LAYOUT.waterY);
    ctx.lineTo(x0 + 42 + drift, LAYOUT.waterY);
    ctx.lineTo(x0 + 42 - 150 + drift, VIEW.height);
    ctx.lineTo(x0 - 150 + drift, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Depth bands: subtle darker lanes for the three fish zones.
  for (let i = 0; i < 3; i += 1) {
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#04202c';
    ctx.fillRect(WATER.x0 - 20, LAYOUT.waterY + 40 + i * 86, VIEW.width, 4);
  }
  ctx.globalAlpha = 1;

  rocks(ctx, pal);
  weeds(ctx, pal, t);
  bubbles(ctx, dayT, t);
}

function rocks(ctx, pal) {
  const list = [[392, 612, 46, 26], [470, 640, 30, 18], [1112, 600, 54, 30], [1030, 660, 40, 22], [640, 686, 64, 30], [905, 700, 50, 26]];
  for (const [x, y, rx, ry] of list) {
    const g = ctx.createLinearGradient(x, y - ry, x, y + ry);
    g.addColorStop(0, '#3a5a58');
    g.addColorStop(1, '#152e30');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,200,190,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, Math.min(rx, ry), Math.PI, Math.PI * 1.7);
    ctx.stroke();
  }
  void pal;
}

function weeds(ctx, pal, t) {
  const clumps = [[368, 330], [430, 392], [520, 356], [580, 410], [612, 372], [1010, 340], [1180, 388], [760, 322], [860, 348]];
  for (let c = 0; c < clumps.length; c += 1) {
    const [bx, top] = clumps[c];
    for (let i = 0; i < 7; i += 1) {
      const x = bx + (i - 3) * 7;
      const h = 60 + ((c * 31 + i * 47) % 84);
      const sway = Math.sin(t * 0.8 + c * 1.3 + i * 0.5) * 10;
      ctx.strokeStyle = i % 3 === 0 ? pal.reedTip : pal.reed;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.height);
      ctx.bezierCurveTo(x + sway, VIEW.height - h * 0.4, x - sway, VIEW.height - h * 0.7, x + sway * 1.4, VIEW.height - h);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function bubbles(ctx, dayT, t) {
  ctx.strokeStyle = 'rgba(220,245,240,0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 26; i += 1) {
    const speed = 16 + (i % 5) * 6;
    const baseX = 380 + ((i * 149) % 820);
    const y = VIEW.height - ((t * speed + i * 53) % (VIEW.height - LAYOUT.waterY - 20));
    const x = baseX + Math.sin(t * 1.6 + i) * 6;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 2 + i);
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + (i % 3) * 0.9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  void dayT;
}

/** Animated ripples on the surface line: small arcs drifting right |
 */
export function drawSurface(ctx, dayT, t) {
  const pal = paletteAt(dayT);
  ctx.save();
  ctx.strokeStyle = 'rgba(220,250,245,0.4)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 97 + t * 18) % (VIEW.width + 80)) - 40;
    const y = LAYOUT.waterY + 6 + (i % 3) * 9;
    const w = 18 + (i % 4) * 8;
    ctx.globalAlpha = 0.25 + 0.12 * Math.sin(t + i);
    ctx.beginPath();
    ctx.arc(x, y, w, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  // Surface highlight line.
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = pal.glow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, LAYOUT.waterY + 1);
  ctx.lineTo(VIEW.width, LAYOUT.waterY + 1);
  ctx.stroke();
  ctx.restore();
}
