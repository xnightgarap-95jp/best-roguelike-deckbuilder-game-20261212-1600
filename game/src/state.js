// Run state: the branching map of rooms, the player's deck/gold/relics, and
// the generators for rewards, shops and events. Combat lives in combat.js.
import { RUN } from './config.js';
import { CARDS, ENCOUNTERS, EVENTS, RELICS, REWARD_POOL, STARTER_DECK } from './data.js';
import { makeRng } from './random.js';

let uid = 1;
export const cardInstance = (id) => ({ uid: uid++, id });

const ROW_TYPES = [
  ['battle'], // row 0: always a first fight
  ['battle', 'battle', 'event'],
  ['battle', 'event', 'shop'],
  ['battle', 'battle', 'rest'],
  ['elite', 'battle', 'event'],
  ['battle', 'shop', 'rest'],
  ['elite', 'battle', 'battle'],
  ['rest', 'battle', 'event'],
  ['boss'],
];

export function newRun(seed) {
  const rng = makeRng(seed);
  const rows = [];
  for (let r = 0; r < RUN.rows; r++) {
    const cols = r === RUN.rows - 1 ? [2] : rng.sample([0, 1, 2, 3, 4], r === 0 ? 3 : rng.int(3, 4)).sort((a, b) => a - b);
    rows.push(cols.map((col) => ({
      row: r, col, type: rng.pick(ROW_TYPES[r]), next: [], done: false,
    })));
  }
  // Wire each room to 1-2 rooms in the row above (nearest columns first),
  // then guarantee every room above has at least one way in.
  for (let r = 0; r < RUN.rows - 1; r++) {
    for (const node of rows[r]) {
      const above = rows[r + 1].slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next = above.slice(0, rng.chance(0.55) ? 2 : 1).map((n) => n.col);
    }
    for (const up of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(up.col))) {
        const near = rows[r].slice().sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        near.next.push(up.col);
      }
    }
  }
  return {
    seed, rng, screen: 'title', rows, at: null, // at = {row,col} of last cleared room
    hp: RUN.maxHp, maxHp: RUN.maxHp, gold: RUN.startGold,
    deck: STARTER_DECK.map(cardInstance), relics: [], potions: 1,
    combat: null, reward: null, shop: null, event: null, message: '',
    stats: { battles: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    log: [],
  };
}

/** Rooms the player may enter next: row 0 at the start, else the wired exits. */
export function reachable(run) {
  if (!run.at) return run.rows[0];
  const here = run.rows[run.at.row].find((n) => n.col === run.at.col);
  return run.rows[run.at.row + 1].filter((n) => here.next.includes(n.col));
}

export function encounterFor(run, type) {
  return run.rng.pick(ENCOUNTERS[type] ?? ENCOUNTERS.battle);
}

/** Three reward cards, weighted so rares stay rare; elites guarantee an uncommon+. */
export function rollReward(run, elite = false) {
  const byRarity = (r) => REWARD_POOL.filter((id) => CARDS[id].rarity === r);
  const picks = [];
  while (picks.length < 3) {
    const roll = run.rng.next();
    const rarity = roll < 0.08 ? 'rare' : roll < (elite ? 0.75 : 0.42) ? 'uncommon' : 'common';
    const id = run.rng.pick(byRarity(rarity));
    if (!picks.includes(id)) picks.push(id);
  }
  const base = elite ? run.rng.int(38, 55) : run.rng.int(14, 26);
  const gold = run.relics.includes('ledger') ? Math.round(base * 1.25) : base;
  return { cards: picks, gold, relic: elite ? rollRelic(run) : null, taken: false };
}

export function rollRelic(run) {
  const left = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return left.length ? run.rng.pick(left) : null;
}

export function rollShop(run) {
  const cards = run.rng.sample(REWARD_POOL, 4).map((id) => ({
    id, price: CARDS[id].rarity === 'rare' ? 150 : CARDS[id].rarity === 'uncommon' ? 95 : 55, sold: false,
  }));
  const relicId = rollRelic(run);
  return {
    cards,
    relic: relicId ? { id: relicId, price: 160, sold: false } : null,
    potion: { price: 50, sold: false },
    removePrice: 75, removed: false,
  };
}

export const rollEvent = (run) => run.rng.pick(EVENTS);

export function gainGold(run, amount) {
  run.gold = Math.max(0, run.gold + amount);
  if (amount > 0) run.stats.goldEarned += amount;
}

export function heal(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}
