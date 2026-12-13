// The tackle shop: a paper apron over the lake with a four-column grid of rods, lines, lures and
// bait. Every card shows price, owned/equipped state and the stat it changes, so the trade-offs are
// legible at a glance. Clicks or number keys 1-9 buy or equip the card under them.

import { VIEW } from './data.js';
import { drawFish } from './fishart.js';
import { shopEntry } from './state.js';
import { drawStars, roundRect, paperPanel, INK, INK_SOFT } from './hud.js';
import { SPECIES_BY_ID, RODS, LINES, LURES } from './data.js';

export const SHOP_LAYOUT = {
  x: 120,
  y: 104,
  w: 1040,
  h: 556,
  colX: [150, 402, 654, 906],
  colW: 228,
  rowY: [218, 330, 442],
  rowH: 98,
};

export const SHOP_COLUMNS = [
  { key: 'rod', title: 'RODS', table: 'RODS' },
  { key: 'line', title: 'LINES', table: 'LINES' },
  { key: 'lure', title: 'LURES', table: 'LURES' },
  { key: 'bait', title: 'BAIT', table: 'BAITS' },
];

function tone(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(160,120,70,0.06)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
}

function statLine(kind, item) {
  if (kind === 'rod') return [`power x${item.power.toFixed(2)}`, `reel x${item.reel.toFixed(2)}`];
  if (kind === 'line') return [`strain x${item.strength.toFixed(2)}`];
  if (kind === 'lure') return [`${item.attract.length} lures`, `luck +${Math.round(item.luck * 100)}%`];
  return [`+${item.pack} bites`, `speed x${item.bite.toFixed(2)}`];
}

function card(ctx, kind, item, index, sx, sy, sw, sh, state) {
  const row = shopEntry(state.state, kind, item);
  const hover = state.hover === `${kind}:${index}`;
  const selected = state.shopCursor === `${kind}:${item.id}`;
  ctx.save();
  if (hover || selected) {
    ctx.shadowColor = 'rgba(200,140,40,0.5)';
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = row.equipped ? 'rgba(232,196,110,0.28)' : 'rgba(255,250,236,0.55)';
  roundRect(ctx, sx, sy, sw, sh, 9);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = row.equipped ? '#b9862f' : selected ? 'rgba(190,130,40,0.85)' : 'rgba(140,105,60,0.35)';
  ctx.lineWidth = row.equipped ? 2.5 : 1.5;
  roundRect(ctx, sx, sy, sw, sh, 9);
  ctx.stroke();

  // Index chip (the number key that buys it).
  ctx.fillStyle = row.equipped ? '#b9862f' : 'rgba(120,90,50,0.18)';
  roundRect(ctx, sx + 10, sy + 10, 20, 18, 5);
  ctx.fill();
  ctx.font = '700 12px ui-monospace, monospace';
  ctx.fillStyle = row.equipped ? '#fff6dc' : INK_SOFT;
  ctx.textAlign = 'center';
  ctx.fillText(String(index + 1), sx + 20, sy + 23);

  ctx.textAlign = 'left';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(item.name, sx + 38, sy + 23);

  // Stats.
  ctx.font = '500 11px ui-monospace, monospace';
  ctx.fillStyle = INK_SOFT;
  const stat = statLine(kind, item);
  ctx.fillText(stat[0], sx + 14, sy + 46);
  if (stat[1]) ctx.fillText(stat[1], sx + 110, sy + 46);
  // Description, clipped short.
  ctx.font = '400 10.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(90,68,40,0.8)';
  ctx.fillText(item.desc, sx + 14, sy + 64);

  // Lure: small fish icons it attracts.
  if (kind === 'lure' && item.attract.length > 0) {
    for (let i = 0; i < item.attract.length; i += 1) {
      const sp = SPECIES_BY_ID[item.attract[i]];
      if (sp === undefined) continue;
      drawFish(ctx, sp.art, 22, 6, { x: sx + 26 + i * 28, y: sy + sh - 16, wobble: i, alpha: 0.8 });
    }
  }

  // Price and state.
  const priceY = sy + sh - 18;
  ctx.font = '700 15px ui-monospace, monospace';
  ctx.textAlign = 'left';
  if (row.equipped) {
    ctx.fillStyle = '#7a5a14';
    ctx.fillText('IN USE', sx + sw - 70, priceY);
  } else if (row.owned) {
    ctx.fillStyle = '#9a6f2c';
    ctx.fillText('OWNED', sx + sw - 78, priceY);
  } else if (kind === 'bait' && row.count > 0) {
    ctx.fillStyle = '#9a6f2c';
    ctx.fillText(`x${row.count}`, sx + sw - 54, priceY);
  } else {
    ctx.fillStyle = row.canBuy ? '#8a5a14' : 'rgba(150,80,50,0.85)';
    ctx.fillText(`${item.price}c`, sx + sw - 62, priceY);
    ctx.fillStyle = '#e3b23c';
    ctx.beginPath();
    ctx.arc(sx + sw - 26, priceY - 5, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (row.equipped) drawStars(ctx, sx + sw - 26, priceY - 4, 3, 3.6);
}

function gearSummary(ctx, state, x, y) {
  const s = state.state;
  const rod = RODS.find((g) => g.id === s.equipped.rod) ?? RODS[0];
  const line = LINES.find((g) => g.id === s.equipped.line) ?? LINES[0];
  const lure = LURES.find((g) => g.id === s.equipped.lure) ?? LURES[0];
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = INK_SOFT;
  ctx.textAlign = 'right';
  ctx.fillText(`Fitted: ${rod.name}  .  ${line.name}  .  ${lure.name}`, x, y);
}

export function drawShop(ctx, view) {
  const L = SHOP_LAYOUT;
  ctx.fillStyle = 'rgba(4,16,20,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  paperPanel(ctx, L.x, L.y, L.w, L.h);
  ctx.textAlign = 'left';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText('The Tackle Shop', L.x + 32, L.y + 44);
  ctx.font = '400 13px Georgia, serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText('"A better rod is a longer day."  Spend now, before the light goes.', L.x + 300, L.y + 44);
  // Coins.
  ctx.textAlign = 'right';
  ctx.font = '700 22px ui-monospace, monospace';
  ctx.fillStyle = '#7a4a12';
  ctx.fillText(`${view.live.coins}c`, L.x + L.w - 34, L.y + 46);
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText('TO SPEND', L.x + L.w - 34, L.y + 24);
  // Divider.
  ctx.strokeStyle = 'rgba(120,90,50,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(L.x + 24, L.y + 64);
  ctx.lineTo(L.x + L.w - 24, L.y + 64);
  ctx.stroke();

  const tables = { rod: view.tables.rods, line: view.tables.lines, lure: view.tables.lures, bait: view.tables.baits };
  for (let c = 0; c < SHOP_COLUMNS.length; c += 1) {
    const col = SHOP_COLUMNS[c];
    const cx = L.colX[c];
    ctx.textAlign = 'left';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = '#7a5a2c';
    ctx.fillText(col.title, cx, L.y + 92);
    ctx.fillStyle = 'rgba(122,90,44,0.5)';
    ctx.fillRect(cx, L.y + 98, L.colW, 1.5);
    const list = tables[col.key];
    for (let r = 0; r < list.length && r < L.rowY.length; r += 1) {
      card(ctx, col.key, list[r], c * 3 + r, cx, L.rowY[r], L.colW, L.rowH, {
        state: view.state,
        hover: view.hover,
        shopCursor: view.shopCursor,
      });
    }
  }
  // Footer.
  gearSummary(ctx, { state: view.state }, L.x + L.w - 30, L.y + L.h - 50);
  ctx.textAlign = 'left';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText('1-9  buy or equip a card     click a card     B / ESC  back to the dock', L.x + 32, L.y + L.h - 30);
}
