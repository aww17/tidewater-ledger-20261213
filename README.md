# The Tidewater Ledger

![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/aww17/tidewater-ledger-20261213/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/aww17/tidewater-ledger-20261213/reward.svg)

One dawn-to-dusk day of fishing from a wooden dock on a reed-lined lake, entered as a bounty for
[best-fishing-game-20261213-1200](https://make.fun/c/best-fishing-game-20261213-1200).

Cast, read the bobber, hook the fish, and fight it on a tension line. Every catch is weighed, priced
and written into the Tidewater Ledger on the right of the screen. Between casts, spend your coins at
the tackle shop on a better rod, stronger line, a flashier lure or sweeter bait, then get back on the
water before the light runs out. The market closes at dusk: fill the ledger and beat the day's target.

## How to play

1. **Cast.** Hold **SPACE** (or the mouse) to charge the cast; release in the green sweet spot for a
   long, accurate throw. Aim with **A / D**, the arrow keys, or by moving the mouse. The lake has
   three zones, each with its own fish: the **Reed Beds**, the **Open Water** and the **Deep Channel**.
2. **Read the bite.** A fish shadow swims in to inspect the float. Tiny dips and "..." are nibbles,
   a tease. When the bobber plunges and the **!** flashes, press **SPACE** or click to set the hook.
   Strike too early and the fish bolts; too late and the bait is gone. Some species steal bait.
3. **Fight.** Hold to reel, release to give line. Reeling while a fish runs spikes the **tension**
   meter: keep it out of the red or the line snaps. Drain its **stamina** and bring the **line to the
   dock** to land it. Watch for jumps and last lunges.
4. **Book it.** The catch card shows species, weight, length, rarity stars and price. The catch is
   added to the ledger and the day value in the top bar.
5. **Shop.** Press **B** between casts to open the tackle shop. Buy or equip with the number keys
   **1-9** or by clicking a card.
6. **Finish the day.** When the clock reaches dusk, the day-end summary shows total value, best
   catch, species count and a grade. Cast again for a new seed.

## Controls

| Action | Keys |
| --- | --- |
| Charge / release cast (aim) | **SPACE** (hold, release) or hold the mouse; aim with **A / D** / arrows / mouse |
| Set the hook | **SPACE**, **ENTER** or click when the bobber plunges |
| Reel / give line | hold **SPACE** or the mouse to reel, release to give line |
| Shop | **B** (or **E**); **1-9** or click to buy/equip; **B / ESC** to leave |
| Pause | **P** or **ESC** |
| Mute / unmute | **M** |
| Help | **H** or **?** |
| Continue / restart | **SPACE** on cards and the summary; **R** for the same seed |

## Features

- **A whole day, dawn to dusk.** The sky, water, light and god-rays shift from dawn teal-and-gold to
  high noon to an orange dusk, and which fish are biting changes with the light.
- **Three fishing zones** with their own species tables, plus a seamless cast power meter with a sweet
  spot and a perfect-cast bonus that draws rarer fish and widens the bite window.
- **Twelve original species,** each with its own shape, palette, fins, markings and behaviour: the
  Copper Dace, Reed Pike, Moonbelly Carp, Glass Eel, Ember Trout, Velvet Perch, Silver Bream, Dusk
  Catfish, Gold Tench, Lantern Ray, Marsh Crab and the rare **Old King Sturgeon** trophy.
- **Three bite tells:** timid nibblers, bold plungers, and bait thieves, so reading the float matters.
- **A real fight:** tension in green/yellow/red, fish stamina and distance-to-dock meters, runs,
  lunges and surface-breaking leaps, all influenced by your rod and line tier.
- **A working shop:** four rods, four lines, four lures (each attracting a different set of species)
  and three baits, with owned and equipped states and clear stat trade-offs.
- **A living ledger** on the right of the screen: species, weight, length, rarity stars, coins and a
  running total, with trophy sizes flagged. A full ledger of every fish of the day.
- **Seeded and deterministic:** `?seed=N` fixes the day and is shown in the top bar, so the same seed
  fishes the same lake.
- **Synthesised sound** via WebAudio (plips, splashes, reel clicks, a landing fanfare), no audio files.
- **Static, offline, dependency-free:** plain Canvas 2D and ES modules under `game/`, no network
  requests, no external fonts or libraries.

## Screenshots

The four `?shot=1..4` scenes are real renders of the game's own code in fixed mid-day states:

1. `?shot=1` — the cover: mid-fight, a fish breaking the surface with the tension meter in the yellow,
   five catches and a total in the ledger, and the catch count in the HUD.
2. `?shot=2` — a trophy catch card over the lake, with the ledger behind already updated.
3. `?shot=3` — the tackle shop with rods, lines, lures and bait, prices and owned/equipped states.
4. `?shot=4` — a dusk bite: the bobber plunging with a "!" and ring, fish shadows converging.

`shots.json` lists the matching capture queries. Normal play (no `?shot`) starts at the title screen.

## Running it

The game is the `game/` folder of static files. Serve it locally with Node 22, standard library only:

```
node serve.ts
```

then open http://localhost:8080. Or hand in the entry:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/index.html` — the fixed 1280x800 canvas page.
- `game/src/main.js` — the loop and the scene machine (title, cast, fight, card, shop, summary).
- `game/src/data.js` — species, gear, zones, palette and tuning in tables.
- `game/src/state.js` — the ledger, clock, coins, gear and shop rules.
- `game/src/cast.js` — cast charge, arc, zones and the bite behaviour of each species.
- `game/src/fight.js` — tension, runs, stamina, distance, jumps and landing.
- `game/src/gear.js` — read-only gear and clock helpers used by the HUD.
- `game/src/fishart.js` — procedural, per-species fish drawing used everywhere.
- `game/src/sky.js` — sky, sun, hills, reed shore and the water body.
- `game/src/render.js` — the scene renderer (dock, angler, line, bobber, effects).
- `game/src/hud.js` — the top bar, ledger panel, fight meters and the paper overlay cards.
- `game/src/shop.js` — the tackle shop grid.
- `game/src/ambient.js` — background fish, bubbles and drifting life.
- `game/src/audio.js` — tiny synthesised WebAudio effects.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/rng.js` — seeded RNG streams.
- `game/src/shots.js` — the four deterministic screenshot tableaux.
