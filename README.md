# Tideledger — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xnightgarap-95jp/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xnightgarap-95jp/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

Chart the drowned road. Spend ink, not blood.

You are the Ink Cartographer, crossing a flooded causeway of nine floors.
Every room is a choice on a branching map — battle, elite, shop, rest, event —
and the road ends at the Drowned Archivist, who has already written your name
in his ledger.

## How it plays

- **Map first.** Pick the next room; elites pay relics, rests and shops keep
  you alive, and the boss waits at the top of every road.
- **Read the intent.** Every enemy telegraphs its next move — ATTACK 11,
  BLOCK 16, HEX: WEAK — before it lands. Every loss is a plan that failed.
- **Spend energy.** Draw 5 cards, pay from a 3-energy counter, end the turn
  when you mean it (button, `E`, or Space). Keys `1`–`9` play cards, `D`
  opens your deck.
- **Combine statuses.** Soaked foes take +50% damage; Burning ticks before
  the enemy acts and can cancel its intent; Weak cuts attacks by a quarter.
  Soak Jet → Crosscurrent, Ember Ink → Boiling Ink, Deep Breath → The Final
  Page: the deck is a set of plans, not a pile of numbers.
- **Grow by choice.** After each fight draft 1 of 3 cards (or skip — a thin
  deck draws its best cards more often), win relics from elites, buy and
  remove cards at the Salt Shop, heal or sharpen at a rest.

20 cards, 6 enemy kinds with readable patterns, 6 relics, seeded runs
(`?seed=1234`), WebAudio paper-and-brass sounds, zero network requests.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or serve `game/` with any static file server. No build step, no dependencies.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

## Layout

- `game/src/cards.js` — every card and relic, as data
- `game/src/enemies.js` — enemy kinds and their intent patterns
- `game/src/map.js` — the branching nine-floor run map
- `game/src/combat.js` — the turn engine: energy, block, statuses, intents
- `game/src/render.js` — parchment cards, ink icons, hero and creatures
- `game/src/screens.js` — combat, map, reward, shop, rest, event, end screens
- `game/src/input.js` — mouse/keyboard mapped to the 1280×720 stage
- `game/src/audio.js` — tiny WebAudio voices, no audio files
- `game/src/main.js` — run state and screen flow
- `screenshots/` — combat, map, reward and boss, rendered by the game itself

MIT licensed. Original idea, art, names and sounds.
