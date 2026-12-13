// HUD and paper overlays: the top bar (title, day clock, coins, catch count, day value, bait),
// the right-side parchment ledger, the fight meters (tension, stamina, distance), the bottom
// prompt, and the full-screen cards: title, catch card, day summary, pause, help. The ledger is the
// thing that makes the day legible at a glance, so it is always on screen during play.

import { BAITS, LAYOUT, LINES, LURES, RODS, SPECIES_BY_ID, VIEW, ZONES, gradeFor, shiftAt, SHIFT_LABEL, TARGETS } from './data.js';
import { formatClock, clockOf, baitCount, gearById, hoursLeft } from './gear.js';
import { drawFish } from './fishart.js';
import { TENSION } from './fight.js';

export const INK = '#3a2a1c';
export const INK_SOFT = '#6b5236';
export const PAPER = '#f3e6c6';
export const PAPER_DARK = '#e6d3a8';
export const GOLD = '#f2cf6f';

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function font(ctx, size, weight = '600', family = 'system-ui, sans-serif') {
  ctx.font = `${weight} ${size}px ${family}`;
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600', family) {
  font(ctx, size, weight, family);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function star(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.44;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawStars(ctx, x, y, n, size = 7) {
  for (let i = 0; i < n; i += 1) star(ctx, x + i * (size * 2.2), y, size, i < n ? (n >= 4 ? '#e8b53c' : '#c99f4a') : '#cdbd9a');
}

function paperPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.32)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f7ecd2');
  g.addColorStop(1, PAPER);
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.restore();
  // Deckle border.
  ctx.strokeStyle = '#a9875a';
  ctx.lineWidth = 2;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 10);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(169,135,90,0.45)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 5.5, y + 5.5, w - 11, h - 11, 7);
  ctx.stroke();
}

// ---------------------------------------------------------------- top bar

function drawTopBar(ctx, view) {
  const g = ctx.createLinearGradient(0, 0, 0, LAYOUT.topbar);
  g.addColorStop(0, 'rgba(10,26,30,0.92)');
  g.addColorStop(1, 'rgba(14,36,40,0.78)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, LAYOUT.topbar);
  ctx.fillStyle = 'rgba(242,207,111,0.75)';
  ctx.fillRect(0, LAYOUT.topbar - 3, VIEW.width, 3);

  // Title mark.
  text(ctx, 'The Tidewater Ledger', 22, 30, 22, '#f6e7c1', 'left', '700', 'Georgia, serif');
  text(ctx, `seed ${view.seed ?? 0}`, 22, 47, 10.5, 'rgba(230,212,170,0.7)', 'left', '500', 'ui-monospace, monospace');

  const s = view.live;
  // Day clock.
  const barX = 300;
  const barW = 340;
  const dayT = view.dayT ?? 0;
  const shift = shiftAt(dayT);
  text(ctx, SHIFT_LABEL[shift], barX, 22, 13, 'rgba(240,222,180,0.85)', 'left', '700');
  text(ctx, formatClock(clockOf({ dayT })), barX + 84, 36, 22, '#fff4d2', 'left', '700', 'ui-monospace, monospace');
  const hours = hoursLeft({ dayT });
  text(ctx, `${hours.toFixed(1)} h to dusk`, barX + 240, 34, 11, 'rgba(240,222,180,0.7)', 'left', '600');
  // Time bar with sun dot.
  const by = 44;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, barX, by, barW, 9, 5);
  ctx.fill();
  const tg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  tg.addColorStop(0, '#6fb7a6');
  tg.addColorStop(0.5, '#f1cf6b');
  tg.addColorStop(1, '#e0874c');
  ctx.fillStyle = tg;
  roundRect(ctx, barX, by, Math.max(6, barW * dayT), 9, 5);
  ctx.fill();
  const x = barX + barW * dayT;
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath();
  ctx.arc(x, by + 4.5, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.arc(x, by + 4.5, 4, 0, Math.PI * 2);
  ctx.fill();
  // Shift ticks.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(barX + barW / 3, by - 3, 1.5, 15);
  ctx.fillRect(barX + (2 * barW) / 3, by - 3, 1.5, 15);

  // Stats: coins, caught, value, bait.
  const stat = (x0, label, value, color) => {
    text(ctx, label, x0, 22, 11, 'rgba(228,212,172,0.7)', 'left', '700');
    text(ctx, value, x0, 46, 22, color, 'left', '700', 'ui-monospace, monospace');
  };
  // Coin.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(690, 36, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b9832a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(690, 36, 13, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, '$', 690, 42, 15, '#8a5e14', 'center', '700', 'Georgia, serif');
  text(ctx, 'COINS', 712, 22, 11, 'rgba(228,212,172,0.7)', 'left', '700');
  text(ctx, String(s.coins), 712, 46, 22, '#ffe9a8', 'left', '700', 'ui-monospace, monospace');

  stat(806, 'CAUGHT', String(s.caught), '#e8f6ee');
  const caughtN = s.caught;
  if (caughtN > 0) {
    ctx.fillStyle = '#8fd06a';
    ctx.beginPath();
    ctx.arc(888, 39, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  stat(928, 'DAY VALUE', `${s.dayValue}c`, '#ffe6a0');
  // Target progress: a thin fill toward the next grade target.
  const target = view.target ?? gradeFor(s.dayValue).min;
  const nextTier = TARGETS.find((t) => t.min > s.dayValue) ?? TARGETS[TARGETS.length - 1];
  const targetNext = nextTier.min || 1;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, 928, 52, 96, 5, 3);
  ctx.fill();
  ctx.fillStyle = '#e8c25a';
  roundRect(ctx, 928, 52, Math.max(3, 96 * Math.min(1, s.dayValue / Math.max(1, targetNext))), 5, 3);
  ctx.fill();
  text(ctx, `next ${targetNext}c`, 928, 48, 10, 'rgba(228,212,172,0.6)', 'left', '500');

  // Bait readout.
  const bait = gearById(BAITS, view.state?.equipped.bait);
  const baitN = view.state !== undefined ? baitCount(view.state) : 0;
  // Gear pips.
  const rod = gearById(RODS, view.state?.equipped.rod);
  const line = gearById(LINES, view.state?.equipped.line);
  const lure = gearById(LURES, view.state?.equipped.lure);
  text(ctx, `${rod.name}  .  ${line.name}  .  ${lure.name}`, 1090, 30, 12, '#f2e7c9', 'left', '600');
  text(ctx, `x${baitN} ${bait.name}`, 1090, 48, 12, '#a9e08a', 'left', '700');
  text(ctx, 'B Shop    ? Help    M Sound    P Pause', VIEW.width - 22, 56, 10.5, 'rgba(228,212,172,0.62)', 'right', '500');
}

// ---------------------------------------------------------------- ledger

export function drawLedger(ctx, view) {
  const x = LAYOUT.ledgerX;
  const y = LAYOUT.ledgerY;
  const w = LAYOUT.ledgerW;
  const h = LAYOUT.ledgerH;
  paperPanel(ctx, x, y, w, h);
  const s = view.live;
  text(ctx, 'THE LEDGER', x + 18, y + 28, 16, INK, 'left', '700', 'Georgia, serif');
  text(ctx, 'caught . weigh . price', x + 140, y + 27, 11, INK_SOFT, 'left', '500');
  // Action hint chip.
  ctx.fillStyle = 'rgba(120,90,50,0.14)';
  roundRect(ctx, x + w - 150, y + 12, 132, 22, 11);
  ctx.fill();
  text(ctx, 'ENTER  OPEN FULL LEDGER', x + w - 84, y + 27, 9, INK_SOFT, 'center', '700');
  // Column heads.
  const cols = [x + 22, x + 166, x + 250, x + 348, x + 430];
  const head = ['SPECIES', 'WEIGHT', 'LENGTH', 'RARITY', 'COINS'];
  text(ctx, head[0], cols[0], y + 52, 10, INK_SOFT, 'left', '700');
  text(ctx, head[1], cols[1], y + 52, 10, INK_SOFT, 'right', '700');
  text(ctx, head[2], cols[2], y + 52, 10, INK_SOFT, 'right', '700');
  text(ctx, head[3], cols[3], y + 52, 10, INK_SOFT, 'left', '700');
  text(ctx, head[4], cols[4], y + 52, 10, INK_SOFT, 'right', '700');
  ctx.strokeStyle = 'rgba(120,90,50,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 58);
  ctx.lineTo(x + w - 16, y + 58);
  ctx.stroke();

  const rows = view.ledgerRows ?? [];
  const maxRows = 6;
  const shown = rows.slice(-maxRows);
  for (let i = 0; i < shown.length; i += 1) {
    const row = shown[i];
    const ry = y + 78 + i * 15.5;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(160,120,70,0.07)';
      ctx.fillRect(x + 14, ry - 11, w - 28, 15.5);
    }
    if (row.trophy) {
      ctx.fillStyle = 'rgba(232,181,60,0.18)';
      ctx.fillRect(x + 14, ry - 11, w - 28, 15.5);
    }
    text(ctx, row.name, cols[0], ry, 12, INK, 'left', '600');
    if (row.trophy) {
      star(ctx, ctx.measureText(row.name).width + cols[0] + 8, ry - 3, 5.5, '#d9a63a');
    }
    text(ctx, `${row.weight.toFixed(2)} kg`, cols[1], ry, 11, INK, 'right', '600', 'ui-monospace, monospace');
    text(ctx, `${row.length.toFixed(1)}`, cols[2], ry, 11, INK, 'right', '500', 'ui-monospace, monospace');
    drawStars(ctx, cols[3], ry - 4, row.rarity, 4.2);
    text(ctx, `${row.price}c`, cols[4], ry, 12, '#7a4a12', 'right', '700', 'ui-monospace, monospace');
  }
  if (shown.length === 0) {
    text(ctx, 'The page is blank. No fish yet.', x + w / 2, y + 104, 14, INK_SOFT, 'center', '500', 'Georgia, serif');
  }
  // Totals.
  ctx.strokeStyle = 'rgba(120,90,50,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + h - 30);
  ctx.lineTo(x + w - 16, y + h - 34);
  ctx.stroke();
  text(ctx, 'TOTAL', cols[0], y + h - 11, 12, INK_SOFT, 'left', '700');
  text(ctx, `${rows.length} fish`, cols[1] - 60, y + h - 11, 12, INK, 'right', '600');
  const total = rows.reduce((n, r) => n + r.price, 0);
  text(ctx, `${total}c`, cols[4], y + h - 9, 19, '#7a4a12', 'right', '700', 'ui-monospace, monospace');
}

// ---------------------------------------------------------------- fight meters

export function drawFightMeters(ctx, view) {
  const f = view.fight;
  if (f === undefined) return;
  const x = 320;
  const y = 690;
  const w = 420;
  // Tension gauge.
  text(ctx, 'TENSION', x, y - 6, 11, '#f3e7c4', 'left', '700');
  const band = f.tension >= TENSION.red - 0.16 ? 'red' : f.tension >= TENSION.green ? 'yellow' : 'green';
  const gw = 250;
  const gx = x + 66;
  const gy = y - 18;
  ctx.fillStyle = 'rgba(10,24,28,0.75)';
  roundRect(ctx, gx - 4, gy - 4, gw + 8, 18, 9);
  ctx.fill();
  // Band regions.
  const seg = (from, to, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx + from * gw, gy, (to - from) * gw, 10);
  };
  seg(0, TENSION.green, 'rgba(90,170,90,0.35)');
  seg(TENSION.green, TENSION.red - 0.16, 'rgba(224,178,60,0.4)');
  seg(TENSION.red - 0.16, 1, 'rgba(200,70,50,0.5)');
  // Needle.
  const nx = gx + Math.min(1, f.tension) * gw;
  ctx.fillStyle = band === 'red' ? '#ff6a4d' : band === 'yellow' ? '#ffd45a' : '#8ff08a';
  ctx.beginPath();
  ctx.moveTo(nx, gy - 8);
  ctx.lineTo(nx - 6, gy - 18);
  ctx.lineTo(nx + 6, gy - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2, gy - 2, 4, 14);
  text(ctx, band.toUpperCase(), gx + gw + 12, gy + 12, 12, band === 'red' ? '#ff8a6a' : band === 'yellow' ? '#ffe08a' : '#a8f0a0', 'left', '700');

  // Stamina and distance bars beneath.
  const bar = (label, value, by, color) => {
    text(ctx, label, x, by + 10, 11, '#f3e7c4', 'left', '700');
    ctx.fillStyle = 'rgba(10,24,28,0.75)';
    roundRect(ctx, gx - 4, by, gw + 8, 13, 6);
    ctx.fill();
    const bg = ctx.createLinearGradient(gx, 0, gx + gw, 0);
    bg.addColorStop(0, color[0]);
    bg.addColorStop(1, color[1]);
    ctx.fillStyle = bg;
    roundRect(ctx, gx, by + 2, Math.max(4, value * gw), 9, 4);
    ctx.fill();
  };
  bar('STAMINA', f.stamina, y + 4, ['#d2603c', '#f3b45a']);
  // Distance-to-dock: fills as the fish nears.
  bar('TO DOCK', 1 - f.distance, y + 24, ['#4f9fae', '#8fd06a']);
  text(ctx, `${Math.round((1 - f.distance) * 100)}%`, gx + gw + 12, y + 34, 12, '#eaf6ee', 'left', '700', 'ui-monospace, monospace');
}

function drawPrompt(ctx, prompt) {
  if (!prompt) return;
  ctx.save();
  font(ctx, 18, '700');
  const w = ctx.measureText(prompt).width + 56;
  const x = VIEW.width / 2 - w / 2;
  const y = 750;
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(12,28,32,0.85)';
  roundRect(ctx, x, y, w, 36, 18);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(242,207,111,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, prompt, VIEW.width / 2, y + 24, 18, '#ffefc2', 'center', '700');
  ctx.restore();
}

export function drawHud(ctx, view) {
  if (view.screen === 'title') return;
  drawTopBar(ctx, view);
  const hideLedger = view.screen === 'card' || view.screen === 'shop' || view.screen === 'summary' || view.screen === 'pause';
  if (!hideLedger) drawLedger(ctx, view);
  if (view.screen === 'fight') drawFightMeters(ctx, view);
  drawPrompt(ctx, view.prompt ?? '');
  if (view.screen === 'cast' && view.cast !== undefined && view.cast.phase === 'wait') {
    // Nothing extra: the bobber tells the story.
  }
}

// ---------------------------------------------------------------- title

export function drawTitle(ctx, view) {
  ctx.fillStyle = 'rgba(6,18,22,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = 360;
  // Logo plaque.
  paperPanel(ctx, cx - 310, 132, 620, 300);
  text(ctx, 'Tidewater Ledger', cx, 244, 58, INK, 'center', '700', 'Georgia, serif');
  ctx.strokeStyle = 'rgba(120,90,50,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 210, 278);
  ctx.lineTo(cx + 210, 278);
  ctx.stroke();
  text(ctx, 'One dawn-to-dusk day on a reed-lined lake.', cx, 306, 17, INK_SOFT, 'center', '500', 'Georgia, serif');
  text(ctx, 'Cast, read the bobber, fight the fish, fill the ledger.', cx, 330, 15, INK_SOFT, 'center', '400', 'Georgia, serif');

  // Start button.
  const bx = cx - 128;
  const by = 356;
  const bw = 256;
  const bh = 50;
  const pulse = 1 + Math.sin((view.t ?? 0) * 3) * 0.02;
  ctx.save();
  ctx.translate(cx, by + bh / 2);
  ctx.scale(pulse, pulse);
  const bg = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
  bg.addColorStop(0, '#c8793f');
  bg.addColorStop(1, '#9a5428');
  ctx.fillStyle = bg;
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 12);
  ctx.fill();
  ctx.strokeStyle = '#f2cf6f';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'START THE DAY', 0, 8, 22, '#fff3d6', 'center', '700');
  ctx.restore();

  // How-to-play card.
  paperPanel(ctx, 58, 470, 604, 254);
  text(ctx, 'HOW TO PLAY', 82, 502, 15, INK, 'left', '700', 'Georgia, serif');
  const lines = [
    ['Hold', 'SPACE', 'or mouse to charge the cast; release in the sweet spot.'],
    ['Aim', 'A / D', 'or move the mouse; reeds, open water and the deep channel bite differently.'],
    ['When the bobber', 'plunges (!)', 'press SPACE or click to hook. Nibbles are just talk.'],
    ['Hold to reel,', 'let go', 'to give line. Keep tension out of the red or it snaps.'],
    ['Between casts', 'B', 'opens the tackle shop; ENTER reads the full ledger.'],
  ];
  let y = 530;
  for (const [a, key, rest] of lines) {
    text(ctx, a, 82, y, 14, INK_SOFT, 'left', '500');
    const aw = ctx.measureText(a).width;
    ctx.fillStyle = 'rgba(120,90,50,0.16)';
    roundRect(ctx, 82 + aw + 8, y - 13, ctx.measureText(key).width + 16, 18, 5);
    ctx.fill();
    font(ctx, 13, '700', 'ui-monospace, monospace');
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(key, 82 + aw + 16, y + 1);
    const kw = ctx.measureText(key).width;
    text(ctx, rest, 82 + aw + kw + 40, y, 14, INK_SOFT, 'left', '400');
    y += 38;
  }
  text(ctx, `Seed ${view.seed ?? 0}  |  the same seed fishes the same day`, 82, 712, 11, 'rgba(107,82,54,0.7)', 'left', '500', 'ui-monospace, monospace');

  // Seed info right side, a small ledger preview.
  paperPanel(ctx, 700, 470, 520, 254);
  text(ctx, "TODAY'S LEDGER", 724, 502, 15, INK, 'left', '700', 'Georgia, serif');
  text(ctx, 'Empty, until you fill it.', 724, 528, 13, INK_SOFT, 'left', '400', 'Georgia, serif');
  const target = gradeFor(0);
  void target;
  text(ctx, 'The market closes at dusk.', 724, 700, 12, 'rgba(107,82,54,0.7)', 'left', '500');
  text(ctx, 'Species on the ledger: 12', 1200, 700, 12, 'rgba(107,82,54,0.7)', 'right', '500');
  // Decorative little fish on the card.
  const preview = ['dace', 'reedpike', 'mooncarp', 'embertrout', 'sturgeon'];
  for (let i = 0; i < preview.length; i += 1) {
    const sp = SPECIES_BY_ID[preview[i]];
    drawFish(ctx, sp.art, 66, 16, { x: 760 + i * 96, y: 610, wobble: (view.t ?? 0) * 2 + i, alpha: 0.9 });
  }
  for (let i = 0; i < preview.length; i += 1) {
    const sp = SPECIES_BY_ID[preview[i]];
    text(ctx, sp.name, 760 + i * 96 - 28, 648, 9, INK_SOFT, 'left', '600');
  }
}

// ---------------------------------------------------------------- catch card

export function drawCatchCard(ctx, view) {
  const c = view.catchCard;
  if (c === undefined) return;
  const sp = SPECIES_BY_ID[c.species];
  ctx.fillStyle = 'rgba(4,16,20,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 560;
  const h = 460;
  const x = 230;
  const y = 150;
  // A lightsome plinth shadow; the card is a big paper catch card.
  paperPanel(ctx, x, y, w, h);

  // Big fish portrait behind the text: smaller and pushed off-centre for long-bodied species.
  const wig = (view.t ?? 0) * 2;
  const longBody = sp.art.length >= 2.1;
  const portraitLen = longBody ? 236 : 300;
  const portraitH = longBody ? 46 : 66;
  const portraitX = longBody ? x + w / 2 + 30 : x + w / 2;
  drawFish(ctx, sp.art, portraitLen, portraitH, { x: portraitX, y: y + 166, wobble: wig, alpha: 1, flip: false });

  // Header.
  text(ctx, c.trophy ? 'TROPHY CATCH' : 'CATCH OF THE MOMENT', x + 24, y + 38, 13, c.trophy ? '#a8610f' : INK_SOFT, 'left', '700');
  text(ctx, 'The Tackle Shop ledger', x + w - 24, y + 38, 12, 'rgba(107,82,54,0.7)', 'right', '500', 'Georgia, serif');
  ctx.strokeStyle = 'rgba(120,90,50,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 50);
  ctx.lineTo(x + w - 20, y + 50);
  ctx.stroke();
  text(ctx, sp.name, x + 26, y + 100, 34, INK, 'left', '700', 'Georgia, serif');
  drawStars(ctx, x + 30, y + 122, c.rarity, 10);
  text(ctx, c.trophy ? 'TROPHY SIZE' : sp.rarity >= 4 ? 'RARE' : 'MARKET FISH', x + w - 26, y + 122, 12, c.trophy ? '#a8610f' : INK_SOFT, 'right', '700');

  // Stats row.
  const stats = [
    ['WEIGHT', `${c.weight.toFixed(2)} kg`],
    ['LENGTH', `${c.length.toFixed(1)} cm`],
    ['RARITY', ['', 'Common', 'Common', 'Uncommon', 'Rare', 'Very Rare', 'Trophy'][c.rarity] ?? 'Common'],
    ['PRICE', `${c.price}c`],
  ];
  const sy = y + 272;
  ctx.strokeStyle = 'rgba(120,90,50,0.35)';
  ctx.beginPath();
  ctx.moveTo(x + 20, sy);
  ctx.lineTo(x + w - 20, sy);
  ctx.stroke();
  for (let i = 0; i < stats.length; i += 1) {
    const sx = x + 30 + i * ((w - 60) / stats.length);
    text(ctx, stats[i][0], sx, sy + 24, 10, INK_SOFT, 'left', '700');
    text(ctx, stats[i][1], sx, sy + 52, 21, i === 3 ? '#7a4a12' : INK, 'left', '700', 'ui-monospace, monospace');
  }
  // Blurb.
  text(ctx, `"${sp.blurb}"`, x + 30, y + 368, 13, INK_SOFT, 'left', '400', 'Georgia, serif');
  text(ctx, `${sp.price}c per kg  .  ${sp.zones.join(' / ')}  .  ${sp.shifts.join(' / ')}`, x + 30, y + 392, 11, 'rgba(107,82,54,0.8)', 'left', '600');

  // Entered-stamp, tucked top-right of the card body away from the price block.
  ctx.save();
  ctx.translate(x + w - 104, y + 196);
  ctx.rotate(-0.08);
  ctx.strokeStyle = 'rgba(150,60,40,0.7)';
  ctx.lineWidth = 2.5;
  roundRect(ctx, -78, -18, 156, 36, 6);
  ctx.stroke();
  text(ctx, 'ENTERED IN LEDGER', 0, 5, 12, 'rgba(150,60,40,0.85)', 'center', '700');
  ctx.restore();

  // Continue hint below card.
  text(ctx, 'SPACE  add another cast        ENTER  the full ledger        B  the tackle shop', VIEW.width / 2, y + h + 40, 15, '#ffefc2', 'center', '700');
}

// ---------------------------------------------------------------- summary

export function drawSummary(ctx, view) {
  const sum = view.summary;
  if (sum === undefined) return;
  ctx.fillStyle = 'rgba(4,16,20,0.58)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 780;
  const h = 560;
  const x = (VIEW.width - w) / 2;
  const y = 120;
  paperPanel(ctx, x, y, w, h);
  text(ctx, 'DAY-END SUMMARY', x + 40, y + 46, 14, INK_SOFT, 'left', '700');
  text(ctx, 'The Tidewater Ledger', x + w - 40, y + 46, 14, INK_SOFT, 'right', '700', 'Georgia, serif');
  text(ctx, sum.grade.grade, x + 40, y + 98, 40, INK, 'left', '700', 'Georgia, serif');
  text(ctx, sum.grade.note, x + 40, y + 122, 14, INK_SOFT, 'left', '400', 'Georgia, serif');
  // Grade tiers heat strip.
  const tiers = TARGETS;
  for (let i = 0; i < tiers.length; i += 1) {
    const tw = (w - 80) / tiers.length;
    const reached = sum.total >= tiers[i].min;
    ctx.fillStyle = reached ? 'rgba(200,140,40,0.55)' : 'rgba(120,90,50,0.16)';
    roundRect(ctx, x + 40 + i * tw + 2, y + 142, tw - 4, 8, 4);
    ctx.fill();
  }
  // Big stat blocks.
  const blocks = [
    ['TOTAL VALUE', `${sum.total}c`],
    ['BEST CATCH', sum.best === null ? 'none' : `${sum.best.weight.toFixed(2)} kg`],
    ['SPECIES', `${sum.speciesN}`],
    ['FISH LANDED', `${sum.catches}`],
  ];
  for (let i = 0; i < blocks.length; i += 1) {
    const bx = x + 40 + i * ((w - 80) / blocks.length);
    ctx.fillStyle = 'rgba(160,120,70,0.08)';
    roundRect(ctx, bx, y + 172, (w - 80) / blocks.length - 12, 74, 8);
    ctx.fill();
    text(ctx, blocks[i][0], bx + 14, y + 196, 10, INK_SOFT, 'left', '700');
    text(ctx, blocks[i][1], bx + 14, y + 230, 26, '#6a4212', 'left', '700', 'ui-monospace, monospace');
  }
  if (sum.best !== null) {
    text(ctx, `Best catch: ${sum.best.name}, ${sum.best.weight.toFixed(2)} kg`, x + 54, y + 268, 13, INK, 'left', '700', 'Georgia, serif');
    text(ctx, `${sum.best.length.toFixed(1)} cm  .  ${sum.best.price} coins${sum.best.trophy ? '  .  TROPHY' : ''}`, x + 54, y + 286, 11, INK_SOFT, 'left', '500');
  }
  // Per-species list.
  text(ctx, 'BY SPECIES', x + 40, y + 300, 11, INK_SOFT, 'left', '700');
  text(ctx, 'KG', x + 420, y + 300, 11, INK_SOFT, 'right', '700');
  text(ctx, 'COUNT', x + 540, y + 300, 11, INK_SOFT, 'right', '700');
  text(ctx, 'COINS', x + w - 40, y + 300, 11, INK_SOFT, 'right', '700');
  let ry = y + 324;
  for (const row of sum.rows.slice(0, 8)) {
    const sp = SPECIES_BY_ID[row.id];
    drawStars(ctx, x + 40, ry - 4, sp?.rarity ?? 1, 4.4);
    text(ctx, row.name, x + 88, ry, 13, INK, 'left', '600');
    text(ctx, `${row.kg.toFixed(2)}`, x + 420, ry, 12, INK, 'right', '600', 'ui-monospace, monospace');
    text(ctx, `${row.count}`, x + 540, ry, 12, INK, 'right', '600', 'ui-monospace, monospace');
    text(ctx, `${row.coins}c`, x + w - 40, ry, 12, '#7a4a12', 'right', '700', 'ui-monospace, monospace');
    ry += 22;
  }
  if (sum.rows.length === 0) text(ctx, 'Not a single fish made it ashore.', x + w / 2, ry + 10, 14, INK_SOFT, 'center', '400', 'Georgia, serif');
  text(ctx, 'SPACE  fish a new lake        R  fish this one again', VIEW.width / 2, y + h + 38, 15, '#ffefc2', 'center', '700');
}

// ---------------------------------------------------------------- pause & help

export function drawPause(ctx, view) {
  ctx.fillStyle = 'rgba(4,16,20,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  paperPanel(ctx, 440, 280, 400, 220);
  text(ctx, 'PAUSED', 640, 340, 38, INK, 'center', '700', 'Georgia, serif');
  text(ctx, 'The water will wait.', 640, 372, 15, INK_SOFT, 'center', '400', 'Georgia, serif');
  text(ctx, 'P or ESC  resume', 640, 424, 16, INK, 'center', '600');
  text(ctx, 'B  shop    ?  help    M  sound', 640, 456, 14, INK_SOFT, 'center', '500');
  void view;
}

export function drawHelp(ctx, view) {
  ctx.fillStyle = 'rgba(4,16,20,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  paperPanel(ctx, 190, 96, 900, 600);
  text(ctx, 'FIELD NOTES', 226, 146, 30, INK, 'left', '700', 'Georgia, serif');
  text(ctx, 'H  or  ESC  to close', 1054, 146, 14, INK_SOFT, 'right', '600');
  const sections = [
    ['THE CAST', [
      'Hold SPACE (or the mouse), release in the green sweet spot for a long cast.',
      'Aim across three zones: Reed Beds (pike, carp), Open Water (trout, bream), Deep Channel (eel, sturgeon).',
      'A perfect cast draws rarer fish and gives a longer bite window.',
    ]],
    ['THE BITE', [
      'Tiny dips and "..." mean a nibble. Do not strike.',
      'When the bobber plunges and the "!" flashes, press SPACE or click to set the hook.',
      'Strike too early and it bolts; too late and the bait is gone.',
    ]],
    ['THE FIGHT', [
      'Hold to reel, release to give line. Reeling against a run spikes tension.',
      'Green is safe, yellow is risky, red snaps the line.',
      'Drain stamina and bring the fish to the dock. Watch for leaps and last lunges.',
    ]],
    ['THE DAY', [
      'The clock runs dawn to dusk. Species change with light.',
      'Every catch is priced and entered in the ledger; total value sets your grade.',
      'Spend coins in the tackle shop (B) between casts.',
    ]],
  ];
  let cy = 190;
  for (const [title, lines] of sections) {
    text(ctx, title, 226, cy, 14, INK, 'left', '700', 'Georgia, serif');
    cy += 22;
    for (const line of lines) {
      text(ctx, `- ${line}`, 236, cy, 13, INK_SOFT, 'left', '400');
      cy += 20;
    }
    cy += 18;
  }
  // Zone legend.
  let zx = 226;
  for (const z of ZONES) {
    ctx.fillStyle = z.color;
    roundRect(ctx, zx, 660, 20, 12, 3);
    ctx.fill();
    text(ctx, z.label, zx + 28, 670, 12, INK_SOFT, 'left', '600');
    zx += 190;
  }
  text(ctx, 'SPACE / ESC close', 1040, 670, 12, INK_SOFT, 'right', '600');
  void view;
}

export { roundRect, paperPanel, font };
