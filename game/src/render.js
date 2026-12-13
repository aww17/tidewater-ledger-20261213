// Scene renderer: paints sky, water, dock, angler, the line, bobber, the fish and every effect in
// the fixed 1280x800 frame, then hands off to the HUD. The view model is built by main.js each frame
// (play or a screenshot tableau) and describes what exists; this file decides how it looks. Nothing
// here mutates game state.

import { LAYOUT, VIEW, ZONES, zoneAt } from './data.js';
import { drawSky, drawWater, drawSurface, paletteAt } from './sky.js';
import { drawFish, drawSilhouette } from './fishart.js';
import { CAST_PHASE } from './cast.js';
import { drawHud, drawCatchCard, drawTitle, drawSummary, drawPause, drawHelp } from './hud.js';
import { drawShop } from './shop.js';

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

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

// ---------------------------------------------------------------- dock and angler

const ANGLER = { x: 152, footY: LAYOUT.dockY };

function drawDock(ctx, t) {
  // Posts down into the water.
  ctx.fillStyle = '#4a3120';
  for (const px of [30, 128, 226]) ctx.fillRect(px, LAYOUT.dockY, 16, VIEW.height - LAYOUT.dockY + 6);
  for (const px of [30, 128, 226]) {
    ctx.fillStyle = 'rgba(20,30,30,0.35)';
    ctx.fillRect(px, LAYOUT.waterY, 16, 6);
    ctx.fillStyle = '#4a3120';
  }
  // Plank deck.
  const g = ctx.createLinearGradient(0, LAYOUT.dockY - 16, 0, LAYOUT.dockY + 12);
  g.addColorStop(0, '#b98a52');
  g.addColorStop(1, '#7d5731');
  ctx.fillStyle = g;
  ctx.fillRect(0, LAYOUT.dockY - 12, LAYOUT.dockW, 22);
  ctx.strokeStyle = 'rgba(60,38,20,0.55)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x < LAYOUT.dockW; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, LAYOUT.dockY - 12);
    ctx.lineTo(x, LAYOUT.dockY + 10);
    ctx.stroke();
  }
  // A second, lower plank strip on the near face.
  ctx.fillStyle = '#6b4a29';
  ctx.fillRect(0, LAYOUT.dockY + 10, LAYOUT.dockW, 8);
  // Post caps and a lantern post at the dock's end.
  ctx.fillStyle = '#5c3e26';
  ctx.fillRect(LAYOUT.dockW - 14, LAYOUT.dockY - 190, 9, 190);
  const sway = Math.sin(t * 1.2) * 2;
  ctx.fillStyle = 'rgba(255,214,140,0.35)';
  circle(ctx, LAYOUT.dockW + sway + 6, LAYOUT.dockY - 190, 26, 'rgba(255,214,140,0.14)');
  circle(ctx, LAYOUT.dockW + sway + 6, LAYOUT.dockY - 190, 8, '#ffd88a');
  ctx.strokeStyle = '#3d2716';
  ctx.lineWidth = 2;
  roundRect(ctx, LAYOUT.dockW - 8, LAYOUT.dockY - 206, 16, 22, 3);
  ctx.stroke();
  // Reflections of posts.
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#1c3a3c';
  for (const px of [30, 128, 226]) ctx.fillRect(px + Math.sin(t + px) * 2, LAYOUT.waterY + 4, 22, 120);
  ctx.restore();
}

/** The angler: felt hat, scarf, boots, jacket, and arms that follow the rod pose. */
function drawAngler(ctx, pose, t) {
  const { x, footY } = ANGLER;
  const bob = pose.lean * 2 + Math.sin(t * 2) * 0.8;
  const lean = pose.reel ? 6 : pose.lean * 3;
  ctx.save();
  ctx.translate(x, footY + bob);

  // Legs and boots.
  ctx.fillStyle = '#3f2f27';
  ctx.fillRect(-16, -46, 12, 46);
  ctx.fillRect(6, -46, 12, 46);
  ctx.fillStyle = '#2a1d17';
  roundRect(ctx, -20, -10, 18, 10, 3);
  ctx.fill();
  roundRect(ctx, 5, -10, 18, 10, 3);
  ctx.fill();

  // Body: padded jacket.
  const jg = ctx.createLinearGradient(-30, -120, 30, -40);
  jg.addColorStop(0, pose.reel ? '#b8663b' : '#9a5a34');
  jg.addColorStop(1, '#6d3d23');
  ctx.fillStyle = jg;
  roundRect(ctx, -28, -112, 56, 70, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,14,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, -28, -112, 56, 70, 14);
  ctx.stroke();
  // Quilted seams.
  ctx.strokeStyle = 'rgba(50,30,18,0.35)';
  ctx.lineWidth = 1.2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 14, -106);
    ctx.lineTo(i * 14, -48);
    ctx.stroke();
  }
  // Scarf.
  ctx.fillStyle = pose.reel ? '#dd7b4a' : '#c96f3f';
  roundRect(ctx, -22, -120, 44, 14, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, -116);
  ctx.quadraticCurveTo(34 + Math.sin(t * 2.3) * 3, -104, 30, -84);
  ctx.lineTo(22, -86);
  ctx.quadraticCurveTo(26, -102, 12, -112);
  ctx.fill();

  // Head.
  ctx.fillStyle = '#e7b98d';
  circle(ctx, 0 + lean * 0.4, -136, 17, '#e8bb8e');
  ctx.fillStyle = '#2b1f18';
  ctx.beginPath();
  ctx.arc(6 + lean * 0.4, -140, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8b5a37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(9 + lean * 0.4, -132, 5, -0.4, 1.1);
  ctx.stroke();
  // Hat with a rolling brim.
  ctx.fillStyle = '#6f8a4a';
  ctx.beginPath();
  ctx.ellipse(0 + lean * 0.4, -150, 30, 7, pose.reel ? -0.06 : 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#55703a';
  ctx.beginPath();
  ctx.moveTo(-16 + lean * 0.4, -150);
  ctx.quadraticCurveTo(-14 + lean * 0.4, -172, 0 + lean * 0.4, -172);
  ctx.quadraticCurveTo(15 + lean * 0.4, -172, 17 + lean * 0.4, -150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3c5129';
  ctx.fillRect(-17 + lean * 0.4, -156, 34, 4);

  // Arms and rod: the grip is at the right hand; the rod rises up-and-right out of the frame,
  // bent under load, with the tip at rodTipFor so the line starts exactly there.
  const hand = { x: 30, y: -92 + (pose.reel ? 3 : 0) };
  const tip = localTip(pose);
  // Back arm reaching to the grip.
  ctx.strokeStyle = '#7a4528';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -104);
  ctx.quadraticCurveTo(22, -100, hand.x - 2, hand.y + 4);
  ctx.stroke();
  // Rod butt below the hand, then the blank arcing up to the tip (local coords: tip above-right).
  const butt = { x: hand.x - 22, y: hand.y + 22 };
  const midX = (hand.x + tip.x) / 2 + 26;
  const midY = (hand.y + tip.y) / 2 - 22;
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(butt.x, butt.y);
  ctx.quadraticCurveTo(hand.x, hand.y, midX, midY);
  ctx.quadraticCurveTo(tip.x - 18, tip.y + 26, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#c99a5a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(butt.x + 2, butt.y - 2);
  ctx.quadraticCurveTo(hand.x, hand.y - 1, midX, midY - 1);
  ctx.quadraticCurveTo(tip.x - 18, tip.y + 24, tip.x, tip.y);
  ctx.stroke();
  // Reel just under the grip, with a crank that turns while reeling.
  circle(ctx, hand.x + 4, hand.y + 10, 8, '#bdb6a4');
  ctx.strokeStyle = '#6d675c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(hand.x + 4, hand.y + 10, 8, 0, Math.PI * 2);
  ctx.stroke();
  const crank = pose.reelAngle ?? 0;
  circle(ctx, hand.x + 4, hand.y + 10, 3, '#4c4640');
  ctx.strokeStyle = '#e6ddc4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hand.x + 4, hand.y + 10);
  ctx.lineTo(hand.x + 4 + Math.cos(crank) * 9, hand.y + 10 + Math.sin(crank) * 9);
  ctx.stroke();
  // Front hand wrapped on the grip.
  circle(ctx, hand.x, hand.y, 6, '#e8bb8e');
  ctx.restore();
}

/**
 * The rod tip in screen space. The angler stands at ANGLER.x with feet at ANGLER.footY, so the
 * tip is up-and-right of the dock, bent lower when a fish is pulling (pose.lift 0..1).
 */
export function rodTipFor(pose) {
  const lift = pose.lift ?? 0;
  return { x: ANGLER.x + 150, y: ANGLER.footY - 236 + lift * 14 };
}

/** The rod tip in the angler's local coordinates (before the drawAngler translate); matches rodTipFor. */
function localTip(pose) {
  const world = rodTipFor(pose);
  return { x: world.x - ANGLER.x, y: world.y - ANGLER.footY };
}

// ---------------------------------------------------------------- water life

function drawShadows(ctx, view, t) {
  const shadows = view.shadows ?? [];
  for (const sh of shadows) {
    const recipe = sh.recipe;
    const len = sh.size;
    const wig = t * 2.2 + sh.phase;
    const flip = sh.vx < 0;
    drawSilhouette(ctx, recipe, len, len * 0.42, {
      x: sh.x, y: sh.y + Math.sin(wig) * 2, flip, wobble: wig, alpha: sh.alpha ?? 0.45,
      color: 'rgba(10,52,60,0.55)',
    });
  }
}

function drawBubblesFx(ctx, list) {
  for (const b of list) {
    ctx.globalAlpha = Math.max(0, b.life);
    ctx.strokeStyle = 'rgba(224,250,245,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Splash crowns and expanding rings for a fish that broke the surface. */
function drawSplashes(ctx, splashes) {
  for (const p of splashes) {
    const k = Math.min(1, p.t / 0.55);
    ctx.globalAlpha = (1 - k) * p.strength;
    ctx.strokeStyle = 'rgba(240,255,250,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 6, 12 + k * 70, 4 + k * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,250,246,0.6)';
    for (let i = 0; i < 7; i += 1) {
      const ang = -Math.PI / 2 + (i - 3) * 0.28;
      const r = 10 + k * (60 + (i % 3) * 18);
      const dx = Math.cos(ang) * r;
      const dy = Math.sin(ang) * r - k * 20 + k * k * 40;
      ctx.beginPath();
      ctx.arc(p.x + dx, p.y + dy, 2.4 * (1 - k), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawBobber(ctx, bob, t, bitePull, ringT) {
  const dive = Math.min(1, Math.max(0, bitePull ?? 0));
  const x = bob.x;
  const y = bob.y;
  // Underwater stem.
  ctx.strokeStyle = 'rgba(20,30,30,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(t * 3) * 3, y + 30);
  ctx.stroke();
  // Float body: red top, cream belly.
  ctx.save();
  ctx.globalAlpha = 1 - dive * 0.35;
  ctx.fillStyle = '#e5483a';
  ctx.beginPath();
  ctx.arc(x, y, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f6eeD2';
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(x - 9, y - 1.4, 18, 2.8);
  ctx.fillStyle = '#d8dcd0';
  ctx.fillRect(x - 1.4, y - 22, 2.8, 12);
  ctx.fillStyle = '#7fd08a';
  ctx.beginPath();
  ctx.arc(x, y - 22, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (ringT !== undefined && ringT > 0) {
    const k = 1 - ringT;
    ctx.strokeStyle = `rgba(255,240,200,${ringT})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, LAYOUT.waterY + 3, 12 + k * 70, 4 + k * 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawNibbleMarks(ctx, bob, t) {
  // Three drifting dots and a small ripple: "it is only tasting".
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < 3; i += 1) {
    const ph = (t * 1.4 + i * 0.33) % 1;
    ctx.globalAlpha = (1 - ph) * 0.9;
    ctx.font = `${14 + i * 3}px Georgia, serif`;
    ctx.fillText('.', bob.x + 20 + i * 8, bob.y - 18 - i * 9 - ph * 4);
  }
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = 'rgba(240,255,250,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(bob.x, LAYOUT.waterY + 3, 16, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawBiteMark(ctx, bob, t) {
  // A bright "!" and a shock ring above the plunging bobber.
  const pulse = 1 + Math.sin(t * 18) * 0.08;
  ctx.save();
  ctx.translate(bob.x, bob.y - 58);
  ctx.scale(pulse, pulse);
  circle(ctx, 0, 0, 34, 'rgba(255,214,90,0.22)');
  ctx.fillStyle = '#ffe27a';
  ctx.strokeStyle = '#7a3b12';
  ctx.lineWidth = 3;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('!', 0, 2);
  ctx.fillText('!', 0, 2);
  ctx.restore();
  const k = (t * 1.6) % 1;
  ctx.strokeStyle = `rgba(255,226,150,${1 - k})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(bob.x, LAYOUT.waterY + 3, 20 + k * 90, 6 + k * 24, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Splash droplets thrown up by the plunge.
  for (let i = 0; i < 5; i += 1) {
    const ang = -Math.PI / 2 + (i - 2) * 0.32;
    const r = 18 + ((i * 13) % 22);
    ctx.globalAlpha = 0.7;
    circle(ctx, bob.x + Math.cos(ang) * r, bob.y - Math.sin(ang) * r * 0.9 + 6, 2.2, 'rgba(240,255,250,0.85)');
  }
  ctx.globalAlpha = 1;
}

/** A curved fishing line from the rod tip, with a sag, and a hook knot at the end. */
function drawLine(ctx, tip, end, sag, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const cx = (tip.x + end.x) / 2;
  const cy = (tip.y + end.y) / 2 + sag;
  ctx.quadraticCurveTo(cx, cy, end.x, end.y);
  ctx.stroke();
}

// ---------------------------------------------------------------- main draw

export function drawScene(ctx, view) {
  const t = view.t ?? 0;
  const dayT = view.dayT ?? 0.5;
  ctx.fillStyle = '#0a1a22';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, dayT, t);
  drawWater(ctx, dayT, t);
  drawShadows(ctx, view, t);
  drawBubblesFx(ctx, view.bubbles ?? []);

  // Depth guide labels (faint) so the player learns the zones.
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#eaf7f2';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const z of ZONES) {
    ctx.fillText(z.label.toUpperCase(), z.x0 + 10, LAYOUT.waterY + 28);
  }
  ctx.restore();

  drawSurface(ctx, dayT, t);
  drawDock(ctx, t);

  // The line and its end.
  const tip = rodTipFor(view.anglerPose ?? {});
  if (view.line) {
    drawLine(ctx, tip, view.line.end, view.line.sag, 'rgba(250,250,235,0.85)', 1.8);
  }
  if (view.shadowFish) {
    for (const sh of view.shadowFish) {
      const wig = t * 2.4 + sh.phase;
      drawSilhouette(ctx, sh.recipe, sh.size, sh.size * 0.4, {
        x: sh.x, y: sh.y, flip: sh.vx < 0, wobble: wig, alpha: sh.alpha ?? 0.55, color: 'rgba(8,44,52,0.6)',
      });
    }
  }
  if (view.hooked) drawHookedFish(ctx, view, t);
  if (view.bobber) drawBobber(ctx, view.bobber, t, view.bitePull, view.ringT);
  if (view.nibble) drawNibbleMarks(ctx, view.bobber, t);
  if (view.biting) drawBiteMark(ctx, view.bobber, t);
  if (view.lureInFlight) {
    const p = view.lureInFlight;
    circle(ctx, p.x, p.y, 5, '#f2c14e');
    circle(ctx, p.x - Math.cos(p.angle) * 8, p.y - Math.sin(p.angle) * 8, 3, '#f6f1cf');
  }
  drawSplashes(ctx, view.splashes ?? []);

  drawAngler(ctx, view.anglerPose ?? {}, t);

  // Purchase pops.
  drawFloaters(ctx, view.floaters ?? []);

  // HUD and overlays.
  drawHud(ctx, view);
  if (view.screen === 'title') drawTitle(ctx, view);
  else if (view.screen === 'card') drawCatchCard(ctx, view);
  else if (view.screen === 'shop') drawShop(ctx, view);
  else if (view.screen === 'summary') drawSummary(ctx, view);
  else if (view.screen === 'pause') drawPause(ctx, view);
  else if (view.screen === 'help') drawHelp(ctx, view);

  // Toasts.
  if (view.toasts && view.screen !== 'title' && view.screen !== 'summary') {
    let y = 86;
    ctx.textAlign = 'center';
    for (const toast of view.toasts) {
      const a = Math.min(1, toast.life / 0.5) * Math.min(1, (toast.max - toast.life) / 0.25);
      ctx.globalAlpha = a;
      ctx.font = '600 16px system-ui, sans-serif';
      const w = ctx.measureText(toast.text).width + 36;
      ctx.fillStyle = 'rgba(18,36,42,0.82)';
      roundRect(ctx, VIEW.width / 2 - w / 2, y - 18, w, 32, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(242,207,111,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f6ecd2';
      ctx.fillText(toast.text, VIEW.width / 2, y + 5);
      y += 40;
    }
    ctx.globalAlpha = 1;
  }
  if (view.cast !== undefined && view.cast.phase === CAST_PHASE.AIM) drawCastUi(ctx, view);
}

function drawHookedFish(ctx, view, t) {
  const fish = view.fish;
  if (fish === undefined) return;
  const recipe = fish.recipe;
  const len = fish.length;
  const height = fish.height;
  const inAir = fish.airY !== undefined;
  const x = fish.x;
  const y = inAir ? fish.airY : fish.y;
  const flip = !!fish.flip;
  const wobble = t * 9;
  // Underwater haze halo.
  if (!inAir) {
    ctx.save();
    ctx.globalAlpha = 0.25;
    circle(ctx, x, y, len * 0.62, 'rgba(200,240,235,0.5)');
    ctx.restore();
  }
  drawFish(ctx, recipe, len, height, {
    x, y, flip, wobble, alpha: inAir ? 1 : 0.92,
  });
  // Line from hook (mouth) up out of frame handled by caller; a hook glint:
  const hx = flip ? x - len * 0.42 : x + len * 0.42;
  circle(ctx, hx, y + height * 0.2, 2.6, '#f4f1d8');
}

function drawFloaters(ctx, list) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px system-ui, sans-serif';
  for (const f of list) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.fillStyle = f.color ?? '#ffe27a';
    ctx.strokeStyle = 'rgba(20,30,30,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawCastUi(ctx, view) {
  const cast = view.cast;
  if (cast === undefined) return;
  const pal = paletteAt(view.dayT ?? 0.5);
  // Power meter bottom-centre.
  if (cast.phase === CAST_PHASE.AIM) {
    const w = 340;
    const h = 22;
    const x = 60;
    const y = 766;
    ctx.save();
    ctx.fillStyle = 'rgba(14,30,34,0.78)';
    roundRect(ctx, x - 30, y - 42, w + 60, h + 74, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,207,111,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f6ecd2';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAST POWER', x, y - 18);
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.glow;
  ctx.fillText(`Aim: ${zoneAt(cast.aimX ?? 700).label}`, x + w, y - 18);
  ctx.textAlign = 'left';
    // Sweet spot.
    const sw = w;
    ctx.fillStyle = 'rgba(120,200,110,0.35)';
    ctx.fillRect(x + 0.62 * sw, y - 4, (0.8 - 0.62) * sw, h + 8);
    ctx.fillStyle = 'rgba(255,226,120,0.5)';
    ctx.fillRect(x + 0.68 * sw, y - 4, (0.755 - 0.68) * sw, h + 8);
    // Bar.
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    const pg = ctx.createLinearGradient(x, 0, x + w, 0);
    pg.addColorStop(0, '#e3703c');
    pg.addColorStop(0.6, '#e8c04c');
    pg.addColorStop(1, '#8fd06a');
    ctx.fillStyle = pg;
    const pw = Math.max(4, cast.power * w);
    roundRect(ctx, x, y, pw, h, 8);
    ctx.fill();
    // Marker.
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(x + cast.power * w - 2, y - 8, 4, h + 16);
    ctx.restore();
    // Bobber preview arc endpoint marker on the water.
    const ax = cast.aimX ?? 700;
    ctx.strokeStyle = 'rgba(255,230,170,0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.ellipse(ax, LAYOUT.waterY + 8, 16, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawPrompt(ctx, prompt) {
  if (prompt === '') return;
  ctx.save();
  ctx.font = '600 18px system-ui, sans-serif';
  const w = ctx.measureText(prompt).width + 56;
  const x = 840 - w / 2;
  const y = 748;
  ctx.fillStyle = 'rgba(10,24,28,0.82)';
  roundRect(ctx, x, y, w, 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,207,111,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f8ecc6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(prompt, 840, y + 21);
  ctx.restore();
}

