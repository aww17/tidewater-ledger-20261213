// The frame loop and the game's scene machine: title -> cast -> fight -> catch card -> shop ->
// summary -> restart. Every frame builds a plain view object and render.js paints it; every rule
// lives in cast.js, fight.js or state.js. ?seed=N fixes the day; ?shot=1..4 swaps the loop for a
// deterministic tableau that is painted twice then frozen for a screenshot.
import { VIEW, LAYOUT, gradeFor, WATER } from './data.js';
import {
  createState, SCREEN, recordCatch, advanceTime, stepToasts, addToast, summaryOf,
  consumeBait, autoPackBaits, buyOrEquip,
} from './state.js';
import {
  createCast, stepPower, launch, flightPoint, startWait, tryHook, markMissed, stepWait,
  resetCast, CAST_PHASE, HOOK, POWER,
} from './cast.js';
import {
  createFight, startFight, stepFight, lineCurve, tensionBand, finishCatch, FIGHT_RESULT,
} from './fight.js';
import { createAmbient, stepAmbient, shadowsFor, bubblesFor } from './ambient.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { SHOP_LAYOUT, SHOP_COLUMNS } from './shop.js';
import { RODS, LINES, LURES, BAITS } from './data.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.2;
const CARD_MIN_SECONDS = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const input = createInput(canvas);

const SHOP_TABLES = { rod: RODS, line: LINES, lure: LURES, bait: BAITS };

function resize() {
  const ratio = window.devicePixelRatio || 1;
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  const s = Math.min(cssW / VIEW.width, cssH / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.round(VIEW.width * s)}px`;
  canvas.style.height = `${Math.round(VIEW.height * s)}px`;
  input.toView.scale = 1;
  input.toView.x = 0;
  input.toView.y = 0;
}
window.addEventListener('resize', resize);
resize();

function announce(message) {
  if (status) status.textContent = message;
}

class Game {
  constructor(daySeed) {
    this.seed = daySeed;
    this.t = 0;
    this.charging = false;
    this.floaters = [];
    this.splashes = [];
    this.ringT = 0;
    this.cardT = 0;
    this.catchCard = null;
    this.prevScreen = SCREEN.CAST;
    this.shopCursor = 'rod:rod1';
    this.hover = '';
    this.reelAcc = 0;
    this.newDay(daySeed);
    this.screen = SCREEN.TITLE;
  }

  newDay(daySeed) {
    if (daySeed !== undefined) this.seed = daySeed >>> 0;
    this.state = createState(this.seed);
    this.ambient = createAmbient(this.seed);
    this.cast = createCast(this.seed);
    this.cast.aimX = 760;
    this.fight = createFight();
    this.floaters = [];
    this.splashes = [];
    this.ringT = 0;
    this.charging = false;
  }

  startDay() {
    if (this.state.dayOver) this.newDay();
    this.screen = SCREEN.CAST;
    resetCast(this.cast);
    this.cast.aimX = 760;
    audio.unlock();
    announce(`Day ${this.seed}. Hold Space, then release in the sweet spot to cast.`);
  }

  toShop() {
    this.screen = SCREEN.SHOP;
    audio.click();
  }

  toSummary() {
    this.screen = SCREEN.SUMMARY;
    audio.low();
    announce(`Day over: ${this.state.catches.length} fish for ${this.state.dayValue} coins.`);
  }

  // ------------------------------------------------------------ cast

  releaseCast() {
    if (!this.charging || this.cast.phase !== CAST_PHASE.AIM) return;
    this.charging = false;
    const power = this.cast.power;
    if (!consumeBait(this.state)) {
      addToast(this.state, 'Out of bait. Visit the shop (B).', 'bad');
      audio.low();
      this.cast.power = 0;
      return;
    }
    const target = launch(this.cast, power);
    this.cast.aimX = target.x;
    this.lastCastPerfect = power >= POWER.perfectLo && power <= POWER.perfectHi;
    audio.castWhoosh();
  }

  landLure() {
    startWait(this.state, this.cast);
    this.cast.bob.y = this.cast.bob.restY;
    audio.splash();
    this.splashes.push({ x: this.cast.bob.x, y: this.cast.bob.y, t: 0, strength: 0.9 });
    this.ringT = 1;
    if (this.lastCastPerfect) {
      this.addFloater(this.cast.bob.x, this.cast.bob.y - 50, 'PERFECT CAST', '#ffe27a');
    } else if (this.lastCastPower > 0.95) {
      this.addFloater(this.cast.bob.x, this.cast.bob.y - 50, 'TOO FAR', '#ffb070');
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 1.5, max: 1.5 });
  }

  hookNow() {
    const result = tryHook(this.cast);
    if (result === HOOK.BITE) {
      const species = this.cast.fish.speciesRef;
      startFight(this.fight, this.state, species);
      this.screen = SCREEN.FIGHT;
      audio.hook();
      this.addFloater(this.cast.bob.x, this.cast.bob.y - 30, 'HOOKED!', '#ffd85a');
      announce(`Hooked a ${species.name}. Hold Space to reel, let go to give line.`);
    } else if (result === HOOK.MISSED_EARLY) {
      markMissed(this.cast, false);
      audio.low();
      addToast(this.state, 'Too early. It bolted.', 'bad');
    } else if (result === HOOK.THIEF) {
      const species = this.cast.fish.speciesRef;
      const id = this.state.equipped.bait;
      this.state.owned.baits[id] = Math.max(0, (this.state.owned.baits[id] ?? 0) - 1);
      this.cast.wait.hint = `${species.name} stole the bait!`;
      this.cast.wait.state = 'gone';
      this.cast.fish.scare = 1;
      this.cast.fish.vx = this.cast.fish.fromRight ? 1 : -1;
      audio.nibble();
      this.addFloater(this.cast.bob.x, this.cast.bob.y - 32, 'STOLEN!', '#ff9a4a');
      autoPackBaits(this.state);
    }
  }

  // ------------------------------------------------------------ fight

  fightStep(dt, reeling) {
    const f = this.fight;
    const before = f.tension;
    const result = stepFight(f, this.state, dt, reeling);
    if (reeling) {
      this.reelAcc += dt;
      if (this.reelAcc > 0.075) {
        this.reelAcc = 0;
        audio.reelTick();
      }
    } else this.reelAcc = 0;
    if (f.run > 0 && result === null && Math.abs(f.run - 0.5) < dt) {
      this.splashBurst(f.x, 0.55);
    }
    if (tensionBand(f) === 'red' && before < 0.86) {
      addToast(this.state, 'Line in the red. Give it line!', 'bad');
    }
    if (result === FIGHT_RESULT.LANDED) {
      const c = finishCatch(this.state, f);
      recordCatch(this.state, c);
      audio.land();
      this.catchCard = c;
      this.cardT = 0;
      this.screen = SCREEN.CARD;
      announce(`${c.name}: ${c.weight.toFixed(2)} kilograms, ${c.price} coins.`);
      for (let i = 0; i < 3; i += 1) this.splashes.push({ x: LAYOUT.dockW - 14, y: LAYOUT.waterY + 4, t: -i * 0.12, strength: 0.8 });
    } else if (result === FIGHT_RESULT.SNAP) {
      audio.snap();
      addToast(this.state, f.hint, 'bad');
      this.splashBurst(f.x, 1);
      this.screen = SCREEN.CAST;
      resetCast(this.cast);
    } else if (result === FIGHT_RESULT.LOST) {
      audio.low();
      addToast(this.state, f.hint, 'bad');
      this.splashBurst(f.x, 0.8);
      this.screen = SCREEN.CAST;
      resetCast(this.cast);
    }
  }

  splashBurst(x, strength) {
    this.splashes.push({ x, y: LAYOUT.waterY + 4, t: 0, strength });
  }

  // ------------------------------------------------------------ shop

  shopHit(x, y) {
    const L = SHOP_LAYOUT;
    if (x < L.x || x > L.x + L.w || y < L.y || y > L.y + L.h) return null;
    for (let c = 0; c < SHOP_COLUMNS.length; c += 1) {
      for (let r = 0; r < L.rowY.length; r += 1) {
        const sx = L.colX[c];
        const sy = L.rowY[r];
        if (x >= sx && x <= sx + L.colW && y >= sy && y <= sy + L.rowH) {
          return `${SHOP_COLUMNS[c].key}:${r}`;
        }
      }
    }
    return null;
  }

  shopBuy(kind, r) {
    // r is the row index in that kind's table (0-3).
    const item = SHOP_TABLES[kind]?.[r];
    if (item === undefined) return;
    const message = buyOrEquip(this.state, kind, item);
    const bad = message.startsWith('Need') || message.startsWith('No coins');
    addToast(this.state, message, bad ? 'bad' : 'good');
    if (bad) audio.low();
    else audio.coin();
  }

  // ------------------------------------------------------------ input

  handle() {
    const presses = input.take();
    for (const press of presses) {
      if (press === 'mute') {
        const muted = audio.toggle();
        addToast(this.state, muted ? 'Sound off' : 'Sound on', 'info');
        continue;
      }
      if (press === 'help') {
        this.toggleHelp();
        continue;
      }
      switch (this.screen) {
        case SCREEN.TITLE:
          if (press === 'space' || press === 'confirm' || press === 'click') this.startDay();
          break;
        case SCREEN.HELP:
          if (press === 'pause' || press === 'space' || press === 'confirm' || press === 'click') this.closeHelp();
          break;
        case SCREEN.CAST:
          this.castPress(press);
          break;
        case SCREEN.FIGHT:
          if (press === 'pause') this.pause();
          break;
        case SCREEN.CARD:
          this.cardPress(press);
          break;
        case SCREEN.SHOP:
          this.shopPress(press);
          break;
        case SCREEN.SUMMARY:
          this.summaryPress(press);
          break;
        case SCREEN.PAUSE:
          this.pausePress(press);
          break;
        default:
          break;
      }
    }
    if (this.screen === SCREEN.CAST && this.cast.phase === CAST_PHASE.AIM) {
      // Space held from any moment starts a fresh charge; the first frame just primes it.
      if (input.held.space && !this.charging) {
        this.charging = true;
        this.cast.power = 0;
        this.cast.powerDir = 1;
      } else if (this.charging) stepPower(this.cast, STEP);
      if (this.charging && !input.held.space && !input.held.pointer) this.releaseCast();
      const steer = input.steer();
      if (steer !== 0) this.cast.aimX = Math.max(WATER.x0, Math.min(1210, this.cast.aimX + steer * 520 * STEP));
      else if (input.pointer.inside) this.cast.aimX = Math.max(WATER.x0, Math.min(1210, input.pointer.x));
    }
  }

  pause() {
    this.prevScreen = this.screen;
    this.screen = SCREEN.PAUSE;
    announce('Paused.');
  }

  toggleHelp() {
    if (this.screen === SCREEN.HELP) this.closeHelp();
    else {
      this.prevScreen = this.screen;
      this.screen = SCREEN.HELP;
    }
  }

  closeHelp() {
    this.screen = this.prevScreen ?? SCREEN.CAST;
  }

  pausePress(press) {
    if (press === 'pause' || press === 'space') {
      this.screen = this.prevScreen ?? SCREEN.CAST;
      this.charging = false;
    } else if (press === 'shop') this.toShop();
  }

  castPress(press) {
    const phase = this.cast.phase;
    if (press === 'pause') {
      this.pause();
      return;
    }
    if (press === 'shop') {
      this.toShop();
      return;
    }
    if (phase === CAST_PHASE.AIM) {
      // Space starts charging through the held-key path; a click starts charging here.
      if (press === 'click') {
        this.charging = true;
        this.cast.power = 0;
        this.cast.powerDir = 1;
      }
    } else if (phase === CAST_PHASE.WAIT) {
      // Only a fish that is actually biting can be struck.
      if (this.cast.wait?.state === 'bite' && (press === 'space' || press === 'confirm' || press === 'click')) this.hookNow();
      else if (this.cast.wait?.state === 'gone' && (press === 'space' || press === 'confirm' || press === 'click')) resetCast(this.cast);
    } else if (phase === CAST_PHASE.REEL) {
      resetCast(this.cast);
    }
  }

  cardPress(press) {
    if (this.cardT < CARD_MIN_SECONDS) return;
    if (press === 'space' || press === 'confirm' || press === 'click') {
      this.screen = SCREEN.CAST;
      resetCast(this.cast);
    } else if (press === 'shop') this.toShop();
    else if (press === 'pause') this.pause();
  }

  summaryPress(press) {
    if (press === 'restart') {
      // R: fish the same lake again, with a fresh day.
      this.newDay(this.seed);
      this.startDay();
    } else if (press === 'space' || press === 'confirm' || press === 'click') {
      // A new seed is a new lake: re-roll the water and start a fresh day.
      this.newDay((this.seed + 1) >>> 0);
      this.startDay();
    }
  }

  shopPress(press) {
    if (press === 'pause' || press === 'shop') {
      if (this.state.dayOver) {
        this.screen = SCREEN.SUMMARY;
      } else {
        this.screen = SCREEN.CAST;
        resetCast(this.cast);
      }
      return;
    }
    if (press.startsWith('digit:')) {
      const n = Number.parseInt(press.slice(6), 10) - 1;
      if (n >= 0 && n < 12) this.shopBuy(SHOP_COLUMNS[Math.floor(n / 3)].key, n % 3);
    } else if (press === 'click') {
      const hit = this.shopHit(input.pointer.x, input.pointer.y);
      if (hit !== null) {
        const [kind, r] = hit.split(':');
        this.shopBuy(kind, Number.parseInt(r, 10));
      }
    }
  }

  // ------------------------------------------------------------ steps

  update(dt) {
    this.t += dt;
    stepAmbient(this.ambient, this.screen === SCREEN.TITLE ? dt * 0.6 : dt);
    stepToasts(this.state, dt);
    for (const f of this.floaters) f.life -= dt;
    this.floaters = this.floaters.filter((f) => f.life > 0);
    for (const p of this.splashes) p.t += dt;
    this.splashes = this.splashes.filter((p) => p.t < 0.85);
    if (this.ringT > 0) this.ringT = Math.max(0, this.ringT - dt * 1.1);

    if (this.screen === SCREEN.FIGHT) {
      this.fightStep(dt, input.reeling());
      return;
    }
    if (this.screen === SCREEN.CARD) {
      this.cardT += dt;
      return;
    }
    if (this.screen === SCREEN.CAST) {
      advanceTime(this.state, dt);
      if (this.state.dayOver) {
        this.toSummary();
        return;
      }
      this.updateCast(dt);
      return;
    }
    if (this.screen === SCREEN.SHOP) advanceTime(this.state, dt * 0.35);
  }

  updateCast(dt) {
    const c = this.cast;
    if (c.phase === CAST_PHASE.FLY) {
      c.flyT += dt / c.flyDuration;
      if (c.flyT >= 1) {
        c.flyT = 1;
        c.bob.x = c.flight.x1;
        c.bob.restY = c.flight.y1;
        c.bob.y = c.flight.y1;
        c.phase = CAST_PHASE.WAIT;
        this.landLure();
      }
    } else if (c.phase === CAST_PHASE.WAIT) {
      const prevNibble = c.wait?.lastNibble;
      const state = stepWait(c, dt);
      if (state === 'bite' && c.wait.lastBiteSound !== true) {
        c.wait.lastBiteSound = true;
        audio.bite();
        this.splashBurst(c.bob.x, 0.65);
        announce('A fish is biting. Press Space or click to hook it.');
      }
      if (state === 'nibble' && c.wait.lastNibble !== prevNibble && c.wait.lastNibble !== undefined) {
        audio.nibble();
      }
      if (c.wait?.state === 'gone' && !c.goneNoted) {
        c.goneNoted = true;
        if (c.wait.hint) addToast(this.state, c.wait.hint, 'bad');
      }
    }
  }

  hoverUpdate() {
    if (this.screen !== SCREEN.SHOP || !input.pointer.inside) {
      this.hover = '';
      return;
    }
    this.hover = this.shopHit(input.pointer.x, input.pointer.y) ?? '';
  }

  // ------------------------------------------------------------ view

  makeView() {
    const s = this.state;
    const screenMap = {
      [SCREEN.TITLE]: 'title',
      [SCREEN.CAST]: 'cast',
      [SCREEN.FIGHT]: 'fight',
      [SCREEN.CARD]: 'card',
      [SCREEN.SHOP]: 'shop',
      [SCREEN.SUMMARY]: 'summary',
      [SCREEN.PAUSE]: 'pause',
      [SCREEN.HELP]: 'help',
    };
    const v = {
      t: this.t,
      dayT: s.dayT,
      seed: this.seed,
      screen: screenMap[this.screen] ?? 'cast',
      live: {
        coins: s.coins,
        caught: s.catches.length,
        dayValue: s.dayValue,
        target: gradeFor(s.dayValue).min,
      },
      owned: s.owned,
      equipped: s.equipped,
      state: s,
      ledgerRows: s.catches.map((c) => ({ name: c.name, weight: c.weight, length: c.length, rarity: c.rarity, price: c.price, trophy: c.trophy })),
      shadows: shadowsFor(this.ambient, this.t),
      bubbles: bubblesFor(this.ambient),
      floaters: this.floaters,
      splashes: this.splashes,
      toasts: s.toast,
      hooked: false,
      anglerPose: { lean: 0, reel: false, reelAngle: 0 },
    };
    if (this.screen === SCREEN.FIGHT) {
      const f = this.fight;
      const curve = lineCurve(f);
      v.line = { end: curve.end, sag: (1 - f.tension) * 120 + 10 };
      v.fish = {
        recipe: f.species.art,
        x: f.x,
        y: f.y,
        airY: f.jump > 0 ? f.airY : undefined,
        length: 70 + Math.min(120, f.weight * 12),
        height: 20 + Math.min(30, f.weight * 3),
        flip: f.runDir > 0,
      };
      v.hooked = true;
      v.fight = f;
      v.anglerPose = { lean: f.run > 0 ? 1 : 0.2, reel: f.reeling, reelAngle: f.reelAngle, lift: f.run > 0 ? 1 : 0 };
      v.prompt = f.run > 0 ? 'A run! Give line (let go) until the tension drops' : 'HOLD to reel  .  let go to give line';
    } else if (this.screen === SCREEN.CAST) {
      const c = this.cast;
      v.cast = { phase: c.phase, power: c.power, aimX: c.aimX };
      if (c.phase === CAST_PHASE.FLY) {
        const p = flightPoint(c, c.flyT);
        v.lureInFlight = { x: p.x, y: p.y, angle: -Math.PI / 4 };
      } else if (c.phase === CAST_PHASE.WAIT) {
        v.bobber = c.bob;
        const w = c.wait;
        v.line = { end: { x: c.bob.x, y: c.bob.y - 20 }, sag: 30 };
        // The approaching fish is visible in the water, drawn near the surface.
        if (c.fish && c.phase === CAST_PHASE.WAIT) {
          v.shadowFish = [{
            recipe: c.fish.speciesRef.art,
            x: c.fish.x,
            y: c.fish.y,
            vx: c.fish.fromRight ? -1 : 1,
            size: 54 + c.fish.speciesRef.size[1] * 4,
            phase: 0.6,
            alpha: 0.7,
          }];
        }
        if (w?.state === 'bite') {
          v.biting = true;
          v.bitePull = w.bobberPull ?? 1;
        } else if (w?.state === 'nibble') v.nibble = true;
        v.ringT = this.ringT;
        v.anglerPose = { lean: 0.2, reel: false };
        if (w?.state === 'bite') v.prompt = 'NOW. SPACE or click to set the hook';
        else if (w?.state === 'gone') v.prompt = 'It is gone. Press SPACE to cast again';
        else v.prompt = 'Watch the bobber. Strike on the plunge, not the nibble';
      } else {
        v.anglerPose = { lean: 0.6, reel: false };
        v.prompt = this.charging ? 'Release in the green sweet spot' : 'HOLD SPACE or mouse to charge the cast';
      }
    } else if (this.screen === SCREEN.CARD) {
      v.catchCard = this.catchCard;
    } else if (this.screen === SCREEN.SHOP) {
      v.tables = SHOP_TABLES || { rod: RODS, line: LINES, lure: LURES, bait: BAITS };
      v.hover = this.hover;
    } else if (this.screen === SCREEN.SUMMARY) {
      v.summary = summaryOf(s);
    }
    return v;
  }
}

// ------------------------------------------------------------ shots

function runShot(name) {
  const index = Number.parseInt(name, 10);
  const sceneName = Number.isInteger(index) ? `shot${index}` : name;
  const g = new Game(seed);
  g.newDay(seed);
  g.screen = SCREEN.TITLE;
  const scene = stageShot(sceneName, g);
  const v = scene.view;
  let painted = 0;
  function paint() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawScene(ctx, v);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const g = new Game(seed);
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    g.handle();
    g.hoverUpdate();
    while (acc >= STEP) {
      g.update(STEP);
      acc -= STEP;
    }
    drawScene(ctx, g.makeView());
  }
  announce(`The Tidewater Ledger. Seed ${seed}. Press Space or click to start the day.`);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

export { Game };
