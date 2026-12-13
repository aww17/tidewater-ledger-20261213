// Procedural fish art: every species is a small recipe (body silhouette, palette, pattern, tail) and
// this file turns the recipe into a canvas path plus fins, eye, gill and markings. The same routine
// paints a 40px background shadow and a 300px catch-card portrait, so a species always reads as
// itself. Shapes are built from a handful of typed curves; no bitmaps, no assets.

const SHAPES = {
  lean: [[0, 0], [0.16, -0.34], [0.42, -0.5], [0.68, -0.42], [0.88, -0.16], [1, 0], [0.88, 0.14], [0.68, 0.32], [0.42, 0.34], [0.16, 0.22]],
  round: [[0, 0], [0.14, -0.48], [0.44, -0.72], [0.72, -0.6], [0.9, -0.24], [1, 0], [0.9, 0.2], [0.72, 0.5], [0.44, 0.56], [0.14, 0.38]],
  pike: [[0, 0], [0.16, -0.28], [0.46, -0.38], [0.74, -0.34], [0.9, -0.18], [1, 0], [0.9, 0.15], [0.74, 0.3], [0.46, 0.32], [0.16, 0.22]],
  trout: [[0, 0], [0.15, -0.32], [0.45, -0.44], [0.72, -0.34], [0.9, -0.16], [1, 0], [0.9, 0.15], [0.72, 0.29], [0.45, 0.33], [0.15, 0.26]],
  perch: [[0, 0], [0.14, -0.42], [0.4, -0.6], [0.66, -0.48], [0.86, -0.2], [1, 0], [0.86, 0.2], [0.66, 0.42], [0.4, 0.46], [0.14, 0.34]],
  eel: [[0, -0.1], [0.2, -0.28], [0.5, -0.24], [0.8, -0.18], [1, -0.06], [1, 0.06], [0.8, 0.18], [0.5, 0.24], [0.2, 0.28], [0, 0.1]],
  cat: [[0, -0.18], [0.18, -0.38], [0.5, -0.36], [0.78, -0.24], [0.92, -0.1], [1, 0], [0.92, 0.1], [0.78, 0.24], [0.5, 0.3], [0.18, 0.26]],
  sturgeon: [[0, -0.2], [0.2, -0.3], [0.55, -0.26], [0.82, -0.16], [0.94, -0.08], [1, 0], [0.94, 0.08], [0.82, 0.18], [0.55, 0.26], [0.2, 0.26]],
  ray: [[0, -0.6], [0.25, -0.55], [0.5, -0.1], [0.72, -0.02], [1, 0], [0.72, 0.06], [0.5, 0.22], [0.25, 0.7], [0.08, 0.6]],
  crab: [[0, -0.4], [0.3, -0.6], [0.7, -0.5], [1, 0], [0.7, 0.5], [0.3, 0.6], [0, 0.4], [-0.1, 0]],
};

const BODY = {
  copper: ['#e3a46a', '#a7612f', '#6f3a17'],
  reed: ['#a8bc6e', '#6f8a3f', '#3f5a28'],
  moon: ['#d9d0b2', '#b09a6b', '#7a6a44'],
  glass: ['#d8f1ef', '#9bc9cf', '#567f88'],
  ember: ['#f3b46b', '#d0642f', '#8a3520'],
  velvet: ['#b493cb', '#7b5592', '#4a2f60'],
  silver: ['#eef1ee', '#b9c4c9', '#7b8a94'],
  dusk: ['#8f8fae', '#5b5b7c', '#33344c'],
  gold: ['#f3d27a', '#d0a23c', '#8a6a1e'],
  lantern: ['#c7e8dc', '#7fc4be', '#3f7d7c'],
  king: ['#b9b29a', '#7f816e', '#4d5044'],
  marsh: ['#c97c4e', '#9a4f2e', '#5e2f1b'],
};

function bodyPath(ctx, recipe, length, height) {
  const base = SHAPES[recipe.body] ?? SHAPES.lean;
  const cx = 0;
  const cy = 0;
  ctx.beginPath();
  for (let i = 0; i < base.length; i += 1) {
    const [u, v] = base[i];
    const x = cx + (u - 0.5) * length;
    const y = cy + v * height * 1.9;
    if (i === 0) ctx.moveTo(x, y);
    else {
      const [pu, pv] = base[(i - 1 + base.length) % base.length];
      const px = cx + (pu - 0.5) * length;
      const py = cy + pv * height * 1.9;
      ctx.quadraticCurveTo((px + x) / 2, (py + y) / 2, x, y);
    }
  }
  const [lu, lv] = base[base.length - 1];
  const lx = cx + (lu - 0.5) * length;
  const ly = cy + lv * height * 1.9;
  ctx.quadraticCurveTo(lx - 6, cy, lx, ly);
  ctx.closePath();
}

function tailPath(ctx, kind, x, height, wobble) {
  const swing = Math.sin(wobble) * height * 0.22;
  ctx.beginPath();
  if (kind === 'none') return;
  if (kind === 'fin') {
    ctx.moveTo(x, -2);
    ctx.quadraticCurveTo(x + height * 0.7, -height * 0.25 + swing, x + height * 0.55, height * 0.35 + swing);
    ctx.quadraticCurveTo(x + height * 0.3, height * 0.1, x, 2);
    ctx.closePath();
    return;
  }
  if (kind === 'fork') {
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + height * 0.5, -height * 0.55 + swing, x + height * 0.62, -height * 0.6 + swing);
    ctx.quadraticCurveTo(x + height * 0.4, -height * 0.15 + swing, x + height * 0.36, swing);
    ctx.quadraticCurveTo(x + height * 0.4, height * 0.15 + swing, x + height * 0.62, height * 0.6 + swing);
    ctx.quadraticCurveTo(x + height * 0.5, height * 0.55 + swing, x, 0);
    ctx.closePath();
    return;
  }
  if (kind === 'square') {
    ctx.moveTo(x, -height * 0.1);
    ctx.quadraticCurveTo(x + height * 0.6, -height * 0.5 + swing, x + height * 0.58, -height * 0.4 + swing);
    ctx.lineTo(x + height * 0.5, height * 0.45 + swing);
    ctx.quadraticCurveTo(x + height * 0.55, height * 0.5 + swing, x, height * 0.1);
    ctx.closePath();
    return;
  }
  // fan
  ctx.moveTo(x, -1);
  ctx.quadraticCurveTo(x + height * 0.5, -height * 0.65 + swing, x + height * 0.78, -height * 0.35 + swing);
  ctx.quadraticCurveTo(x + height * 0.5, 0 + swing, x + height * 0.78, height * 0.42 + swing);
  ctx.quadraticCurveTo(x + height * 0.5, height * 0.65 + swing, x, 1);
  ctx.closePath();
}

function dorsalPath(ctx, kind, x, height, length, arc) {
  // A top fin; the crab and ray skip it, the pike gets a raked sail.
  ctx.beginPath();
  if (kind === 'sail') {
    ctx.moveTo(x + length * 0.34, -height * arc * 0.95);
    ctx.lineTo(x + length * 0.2, -height * 1.5);
    ctx.lineTo(x + length * 0.3, -height * 1.45);
    ctx.lineTo(x + length * 0.34, -height * 1.7);
    ctx.lineTo(x + length * 0.38, -height * 1.4);
    ctx.lineTo(x + length * 0.46, -height * 1.42);
    ctx.closePath();
    return;
  }
  ctx.moveTo(x + length * 0.16, -height * arc);
  ctx.quadraticCurveTo(x + length * 0.42, -height * (arc + 0.6), x + length * 0.66, -height * arc * 1.05);
  ctx.closePath();
}

function pattern(ctx, recipe, length, height, colors) {
  const id = recipe.pattern;
  ctx.save();
  bodyPath(ctx, recipe, length, height);
  ctx.clip();
  if (id === 'bars') {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = colors[2];
    const n = recipe.body === 'pike' ? 6 : 5;
    for (let i = 0; i < n; i += 1) {
      const bx = -length * 0.32 + i * (length * 0.72 / n);
      ctx.beginPath();
      ctx.ellipse(bx, 0, length * 0.032, height * 1.1, 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = colors[2];
    for (let i = 0; i < n; i += 1) {
      const bx = -length * 0.32 + i * (length * 0.72 / n);
      ctx.beginPath();
      ctx.ellipse(bx + length * 0.026, 0, length * 0.011, height * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'scales' || id === 'shell') {
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = Math.max(0.5, height * 0.03);
    const row = height * 0.18;
    const col = length * 0.075;
    for (let r = -3; r <= 3; r += 1) {
      for (let c = -6; c <= 6; c += 1) {
        const sx = c * col + (r % 2) * col * 0.5;
        ctx.beginPath();
        ctx.arc(sx, r * row, Math.min(col, row) * 0.75, Math.PI * 0.15, Math.PI * 0.95);
        ctx.stroke();
      }
    }
  } else if (id === 'spots') {
    const spots = [[-0.3, -0.15, 0.03], [-0.18, 0.1, 0.022], [-0.06, -0.22, 0.026], [0.06, 0.06, 0.024], [0.16, -0.12, 0.02], [-0.36, 0.16, 0.018], [0.26, 0.14, 0.018], [0.38, -0.04, 0.014]];
    for (const [u, v, r] of spots) {
      ctx.fillStyle = v < -0.05 ? colors[2] : '#f3e2b0';
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(u * length, v * height * 1.9, r * height * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'lateral') {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#f0d6a2';
    ctx.beginPath();
    ctx.ellipse(0, 0, length * 0.34, height * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'sheen') {
    const g = ctx.createLinearGradient(-length * 0.3, -height, length * 0.3, height);
    g.addColorStop(0, 'rgba(255,255,255,0.5)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    g.addColorStop(1, 'rgba(120,150,170,0.25)');
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = g;
    ctx.fillRect(-length * 0.5, -height, length, height * 2);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = colors[2];
    ctx.beginPath();
    ctx.ellipse(0, 0, length * 0.32, height * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'mottle') {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = colors[2];
    for (let i = 0; i < 7; i += 1) {
      const u = -0.35 + (i * 0.11) % 0.6;
      const v = ((i * 37) % 100) / 100 - 0.5;
      ctx.beginPath();
      ctx.ellipse(u * length, v * height * 1.4, length * 0.05, height * 0.18, i * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'glow') {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#f4f0a6';
    for (let i = 0; i < 6; i += 1) {
      const x = -length * 0.3 + i * (length * 0.11);
      ctx.beginPath();
      ctx.arc(x, height * 0.7, height * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'scutes') {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = colors[2];
    for (let i = 0; i < 6; i += 1) {
      const u = -0.3 + i * 0.13;
      ctx.beginPath();
      ctx.moveTo(u * length, -height * 0.95);
      ctx.lineTo(u * length + length * 0.025, -height * 1.18);
      ctx.lineTo(u * length + length * 0.05, -height * 0.95);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === 'pectoral') {
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = Math.max(0.6, height * 0.04);
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-length * 0.35 + i * length * 0.1, -height * 0.8);
      ctx.quadraticCurveTo(-length * 0.2 + i * length * 0.1, 0, -length * 0.05 + i * length * 0.12, height * 0.8);
      ctx.stroke();
    }
  }
  // Belly gradient: every fish lightens below the spine.
  const g = ctx.createLinearGradient(0, -height * 1.1, 0, height * 1.1);
  g.addColorStop(0, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.0)');
  g.addColorStop(1, recipe.belly);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = g;
  ctx.fillRect(-length * 0.55, -height * 1.2, length * 1.1, height * 2.4);
  ctx.restore();
}

function eye(ctx, x, y, r, color) {
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + r * 0.16, y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x + r * 0.32, y - r * 0.32, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Paint a species. `length` is nose-to-tail pixels, `height` the body's half-height scale; the eye
 * and (for crab) legs need `legs` set. `wobble` animates the tail; `flip` faces left.
 */
export function drawFish(ctx, recipe, length, height, opts = {}) {
  const colors = BODY[recipe.hue] ?? BODY.copper;
  const wobble = opts.wobble ?? 0;
  const flip = opts.flip ?? false;
  const alpha = opts.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(opts.x ?? 0, opts.y ?? 0);
  if (flip) ctx.scale(-1, 1);
  const flare = 1 + Math.sin(wobble * 0.7) * 0.03;

  // Tail behind the body.
  if (recipe.tail !== 'none') {
    const t = ctx.createLinearGradient(length * 0.42, 0, length * 0.78, 0);
    t.addColorStop(0, colors[1]);
    t.addColorStop(1, colors[2]);
    ctx.fillStyle = t;
    ctx.globalAlpha *= 0.95;
    tailPath(ctx, recipe.tail, length * 0.44, height * 0.95, wobble);
    ctx.fill();
    ctx.globalAlpha /= 0.95;
  }

  if (recipe.body === 'crab') {
    // Shell, legs, claws.
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = Math.max(1, height * 0.09);
    for (let i = 0; i < 3; i += 1) {
      const sx = -length * 0.3 + i * length * 0.12;
      ctx.beginPath();
      ctx.moveTo(sx, height * 0.2);
      ctx.quadraticCurveTo(sx - length * 0.1, height * 0.9, sx - length * 0.16, height * 1.05);
      ctx.moveTo(sx, height * 0.2);
      ctx.quadraticCurveTo(sx + length * 0.02, height * 0.95, sx + length * 0.04, height * 1.15);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(-length * 0.1, -height * 0.3, height * 0.2, 0, 0, length * 0.6);
    g.addColorStop(0, colors[0]);
    g.addColorStop(1, colors[2]);
    ctx.fillStyle = g;
    bodyPath(ctx, recipe, length, height);
    ctx.fill();
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.ellipse(length * 0.34, -height * 0.1, length * 0.12, height * 0.22, 0.4, 0, Math.PI * 2);
    ctx.ellipse(length * 0.34, height * 0.18, length * 0.12, height * 0.22, -0.4, 0, Math.PI * 2);
    ctx.fill();
    eye(ctx, length * 0.3, -height * 0.4, Math.max(2, height * 0.12), recipe.eye);
    eye(ctx, length * 0.3, height * 0.05, Math.max(2, height * 0.12), recipe.eye);
    ctx.restore();
    return;
  }

  // Dorsal fin behind the body.
  if (recipe.body !== 'eel' && recipe.body !== 'ray') {
    ctx.fillStyle = recipe.fin;
    ctx.globalAlpha *= 0.9;
    ctx.beginPath();
    const arc = recipe.body === 'pike' ? 0.96 : 1;
    if (recipe.body === 'pike') {
      dorsalPath(ctx, 'sail', 0, height, length, arc);
    } else {
      dorsalPath(ctx, 'round', 0, height, length, arc);
    }
    ctx.fill();
    ctx.globalAlpha /= 0.9;
  }

  // Main body.
  const g = ctx.createLinearGradient(0, -height, 0, height * 1.2);
  g.addColorStop(0, colors[0]);
  g.addColorStop(0.55, colors[1]);
  g.addColorStop(1, colors[2]);
  ctx.fillStyle = g;
  bodyPath(ctx, recipe, length * flare, height);
  ctx.fill();
  ctx.save();
  bodyPath(ctx, recipe, length * flare, height);
  ctx.strokeStyle = 'rgba(20,26,30,0.42)';
  ctx.lineWidth = Math.max(0.6, height * 0.035);
  ctx.stroke();
  ctx.restore();

  pattern(ctx, recipe, length * flare, height, colors);

  // Pectoral fin flapping with the wobble.
  ctx.fillStyle = recipe.fin;
  ctx.globalAlpha *= 0.9;
  ctx.save();
  ctx.translate(length * 0.06, height * 0.5);
  ctx.rotate(-0.5 + Math.sin(wobble * 1.3) * 0.18);
  ctx.beginPath();
  ctx.ellipse(length * 0.06, height * 0.16, length * 0.09, height * 0.16, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha /= 0.9;

  // Gill line.
  ctx.strokeStyle = 'rgba(30,35,40,0.4)';
  ctx.lineWidth = Math.max(0.5, height * 0.03);
  ctx.beginPath();
  ctx.moveTo(length * 0.3, -height * 0.6);
  ctx.quadraticCurveTo(length * 0.24, 0, length * 0.3, height * 0.55);
  ctx.stroke();

  if (recipe.whiskers) {
    ctx.strokeStyle = 'rgba(60,50,70,0.85)';
    ctx.lineWidth = Math.max(0.8, height * 0.035);
    ctx.beginPath();
    ctx.moveTo(length * 0.44, height * 0.1);
    ctx.quadraticCurveTo(length * 0.62, height * 0.2, length * 0.78, height * 0.02);
    ctx.moveTo(length * 0.44, -height * 0.05);
    ctx.quadraticCurveTo(length * 0.6, -height * 0.35, length * 0.8, -height * 0.42);
    ctx.stroke();
  }

  eye(ctx, length * 0.4, -height * 0.16, Math.max(1.6, height * 0.15), recipe.eye);

  if (recipe.body === 'ray') {
    ctx.fillStyle = recipe.fin;
    ctx.globalAlpha *= 0.55;
    ctx.beginPath();
    ctx.moveTo(-length * 0.2, 0);
    ctx.quadraticCurveTo(-length * 0.2, height * 1.4, -length * 0.55, height * 1.2);
    ctx.quadraticCurveTo(-length * 0.3, height * 0.6, -length * 0.1, 0);
    ctx.fill();
    ctx.globalAlpha /= 0.55;
  }
  ctx.restore();
}

/** A compact silhouette for the water/background: flat colour, no patterns, fast. */
export function drawSilhouette(ctx, recipe, length, height, opts = {}) {
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 0.5;
  ctx.fillStyle = opts.color ?? 'rgba(25,70,80,0.8)';
  ctx.translate(opts.x ?? 0, opts.y ?? 0);
  if (opts.flip) ctx.scale(-1, 1);
  tailPath(ctx, recipe.tail === 'none' ? 'fin' : recipe.tail, length * 0.44, height * 0.95, opts.wobble ?? 0);
  ctx.fill();
  bodyPath(ctx, recipe, length, height);
  ctx.fill();
  ctx.restore();
}
