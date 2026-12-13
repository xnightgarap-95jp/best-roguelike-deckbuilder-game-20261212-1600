# Tidebound Ledger

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xnightgarap-95jp/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xnightgarap-95jp/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder in a drowned archive. You are the Cartographer:
chart a branching map of nine flooded depths, read every enemy's exact intent,
spend 3 energy a turn, and draft a deck before **The Sunken Index** reads you.

![Combat: a five-card hand against two telegraphed intents](screenshots/1-combat.jpg)

## Play

Serve the folder and open the game — no build step, no network, no dependencies:

```sh
node serve.ts            # then open http://localhost:8080/game/
```

Or hand the entry in exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How a run works

- **Map** — nine rows of branching rooms: battles, elites (relic + richer draft),
  rest alcoves, the Ferryman's stall, strange events, and the boss at depth 9.
  Gold rings mark the rooms you can enter; the chart shows the road ahead.
- **Combat** — draw 5, 3 energy, Block resets each turn. The bubble over each
  enemy is its exact next move, and the banner totals incoming damage against
  your Block, so every turn is a planning problem, not a dice roll.
- **Three build threads** — *Ember* stacks Burn that ticks before enemies act
  and can be doubled or detonated; *Tide* draws and refunds energy for long
  turns; *Ink* applies Weak (damage −25%) and Vulnerable (damage taken +50%).
  26 draftable cards, 6 relics, potions, shops with card removal.
- **Seeded runs** — `?seed=1234` fixes the map, encounters, draws and drafts.
  Same seed, same run; a new seed is a new descent.

Controls: click cards and targets (or keys `1`–`9`), `E` ends the turn,
`D` views the deck, `P` drinks a Tide Tonic, `M` mutes, `Esc` cancels.
Sound is synthesized with WebAudio — there are no audio or image assets;
every actor, card and room is drawn in code.

## Source layout

| File | Job |
| --- | --- |
| `game/src/data.js` | Card, enemy, relic and event tables (pure data) |
| `game/src/state.js` | Run state, branching map generation, rewards/shops |
| `game/src/combat.js` | Turn engine: energy, piles, intents, status effects |
| `game/src/render.js` | Canvas art for every screen + click hitboxes |
| `game/src/main.js` | Screen flow, room resolution, mouse/keyboard input |
| `game/src/shots.js` | The four screenshot scenes, staged through real rules |
| `game/src/audio.js` | WebAudio synth cues |
| `game/src/random.js` | Seeded RNG shared by map, combat and drafts |
| `game/src/config.js` | Stage size, palette, balance constants |

Screenshots under `screenshots/` are real renders of the game's own code
(`?shot=combat|map|reward|boss`). MIT licensed; all names, art and sounds are
original to this entry.
