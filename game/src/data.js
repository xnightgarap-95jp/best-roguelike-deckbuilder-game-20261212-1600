// All content tables: cards, enemies, relics and events. Pure data — combat.js
// interprets the effect fields, render.js draws the glyph and tint named here.
// Three build threads run through the pool: Ember (Burn stacks that tick and
// detonate), Tide (draw + energy, rewarding long turns) and Ink (Weak/Vulnerable).

export const CARDS = {
  jab:      { name: 'Harpoon Jab', cost: 1, type: 'attack', rarity: 'starter', glyph: 'harpoon', dmg: 6, text: 'Deal 6 damage.' },
  bulkhead: { name: 'Bulkhead', cost: 1, type: 'skill', rarity: 'starter', glyph: 'shield', block: 5, text: 'Gain 5 Block.' },
  chart:    { name: 'Tide Chart', cost: 0, type: 'skill', rarity: 'starter', glyph: 'chart', draw: 2, exhaust: true, text: 'Draw 2 cards. Exhaust.' },

  // Ember thread — Burn ticks at the start of the enemy turn, then fades by 1.
  cinder:   { name: 'Cinder Toss', cost: 1, type: 'attack', rarity: 'common', glyph: 'flame', dmg: 4, burn: 3, text: 'Deal 4 damage. Apply 3 Burn.' },
  oilskin:  { name: 'Oilskin Coat', cost: 1, type: 'skill', rarity: 'common', glyph: 'coat', block: 6, burnAll: 1, text: 'Gain 6 Block. Apply 1 Burn to ALL enemies.' },
  bellows:  { name: 'Bellows Breath', cost: 1, type: 'skill', rarity: 'uncommon', glyph: 'bellows', burnDouble: true, text: 'Double the Burn on an enemy.' },
  backdraft:{ name: 'Backdraft', cost: 2, type: 'attack', rarity: 'uncommon', glyph: 'blast', dmg: 5, detonate: 2, text: 'Deal 5 damage, +2 per Burn. Remove its Burn.' },
  kiln:     { name: 'Kiln Heart', cost: 2, type: 'power', rarity: 'rare', glyph: 'kiln', power: 'kiln', text: 'Power: at the start of your turn, apply 2 Burn to ALL enemies.' },
  slag:     { name: 'Slag Hammer', cost: 2, type: 'attack', rarity: 'common', glyph: 'hammer', dmg: 11, text: 'Deal 11 damage.' },
  flare:    { name: 'Signal Flare', cost: 0, type: 'attack', rarity: 'common', glyph: 'flare', dmg: 3, burn: 2, exhaust: true, text: 'Deal 3 damage. Apply 2 Burn. Exhaust.' },

  // Tide thread — draw and energy that chain into longer turns.
  undertow: { name: 'Undertow', cost: 1, type: 'attack', rarity: 'common', glyph: 'wave', dmg: 5, draw: 1, text: 'Deal 5 damage. Draw 1 card.' },
  riptide:  { name: 'Riptide', cost: 1, type: 'skill', rarity: 'uncommon', glyph: 'swirl', energy: 1, draw: 1, flowEnergy: 2, text: 'Gain 1 Energy. Draw 1. 3rd+ card this turn: +1 Energy.' },
  sluice:   { name: 'Open the Sluice', cost: 0, type: 'skill', rarity: 'uncommon', glyph: 'gate', draw: 2, discardRandom: 1, text: 'Draw 2 cards. Discard 1 at random.' },
  maelstrom:{ name: 'Maelstrom', cost: 3, type: 'attack', rarity: 'rare', glyph: 'vortex', dmg: 7, hits: 2, aoe: true, text: 'Deal 7 damage to ALL enemies, twice.' },
  secondwind:{ name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', glyph: 'wind', block: 4, draw: 1, text: 'Gain 4 Block. Draw 1 card.' },
  barnacle: { name: 'Barnacle Shell', cost: 2, type: 'skill', rarity: 'uncommon', glyph: 'shell', block: 12, text: 'Gain 12 Block.' },
  moonpull: { name: 'Moonpull', cost: 2, type: 'power', rarity: 'rare', glyph: 'moon', power: 'moonpull', text: 'Power: draw 1 extra card at the start of your turn.' },

  // Ink thread — Weak blunts attacks, Vulnerable makes yours land half again as hard.
  inkpot:   { name: 'Inkpot Lob', cost: 1, type: 'skill', rarity: 'common', glyph: 'ink', weak: 2, text: 'Apply 2 Weak.' },
  redpen:   { name: 'Red Pen', cost: 1, type: 'attack', rarity: 'common', glyph: 'pen', dmg: 5, vuln: 2, text: 'Deal 5 damage. Apply 2 Vulnerable.' },
  marginalia:{ name: 'Marginalia', cost: 1, type: 'skill', rarity: 'uncommon', glyph: 'note', vulnAll: 1, draw: 1, text: 'Apply 1 Vulnerable to ALL enemies. Draw 1 card.' },
  erasure:  { name: 'Erasure', cost: 2, type: 'attack', rarity: 'uncommon', glyph: 'erase', dmg: 8, weak: 1, vuln: 1, text: 'Deal 8 damage. Apply 1 Weak and 1 Vulnerable.' },
  footnote: { name: 'Footnote', cost: 0, type: 'skill', rarity: 'common', glyph: 'note', block: 3, flowBlock: 3, text: 'Gain 3 Block. Attacked this turn: gain 3 more.' },
  heavytome:{ name: 'Heavy Tome', cost: 2, type: 'attack', rarity: 'common', glyph: 'book', dmg: 14, selfWeak: 1, text: 'Deal 14 damage. Gain 1 Weak.' },
  bookmark: { name: 'Brass Bookmark', cost: 1, type: 'power', rarity: 'uncommon', glyph: 'bookmark', power: 'bookmark', text: 'Power: gain 2 Block whenever you play a Skill.' },
  pressgang:{ name: 'Press-Gang', cost: 1, type: 'attack', rarity: 'uncommon', glyph: 'hook', dmg: 4, hits: 2, text: 'Deal 4 damage twice.' },
  gaff:     { name: 'Gaff Hook', cost: 1, type: 'attack', rarity: 'common', glyph: 'hook', dmg: 7, flowDmg: 4, text: 'Deal 7 damage. 3rd+ card this turn: deal 4 more.' },
  ration:   { name: 'Salt Ration', cost: 1, type: 'skill', rarity: 'uncommon', glyph: 'ration', heal: 4, exhaust: true, text: 'Heal 4 HP. Exhaust.' },
  doubloon: { name: 'Doubloon Trick', cost: 0, type: 'skill', rarity: 'rare', glyph: 'coin', energy: 1, gold: 12, exhaust: true, text: 'Gain 1 Energy and 12 gold. Exhaust.' },
  capstan:  { name: 'Capstan Turn', cost: 2, type: 'skill', rarity: 'rare', glyph: 'wheel', strength: 2, text: 'Gain 2 Strength. Attacks deal +2 damage.' },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
export const STARTER_DECK = ['jab', 'jab', 'jab', 'jab', 'jab', 'bulkhead', 'bulkhead', 'bulkhead', 'bulkhead', 'chart'];

// Intent scripts cycle in order, so a fight is readable and plannable; the
// number shown over an enemy is exactly what it will do on its turn.
export const ENEMIES = {
  siltcrab: { name: 'Silt Crab', hp: [26, 32], kind: 'crab', tint: '#c97b4a',
    moves: [{ k: 'attack', v: 7 }, { k: 'block', v: 8 }, { k: 'attack', v: 9 }] },
  lantern:  { name: 'Lantern Eel', hp: [22, 28], kind: 'eel', tint: '#7fc4c9',
    moves: [{ k: 'attack', v: 5, hits: 2 }, { k: 'debuff', v: 1 }, { k: 'attack', v: 10 }] },
  wraith:   { name: 'Paper Wraith', hp: [24, 30], kind: 'wraith', tint: '#d9c69a',
    moves: [{ k: 'attack', v: 8 }, { k: 'buff', v: 2 }, { k: 'attack', v: 6, hits: 2 }] },
  barnacle: { name: 'Barnacle Brute', hp: [38, 46], kind: 'brute', tint: '#5da85c',
    moves: [{ k: 'block', v: 10 }, { k: 'attack', v: 12 }, { k: 'attack', v: 8 }] },
  bell:     { name: 'Bell Golem', hp: [40, 48], kind: 'golem', tint: '#e8b34b',
    moves: [{ k: 'attack', v: 11 }, { k: 'attack', v: 6, hits: 3 }, { k: 'block', v: 14 }] },
  archivist:{ name: 'Drowned Archivist', hp: [60, 68], kind: 'archivist', tint: '#7a5fb0', elite: true,
    moves: [{ k: 'debuff', v: 1 }, { k: 'attack', v: 13 }, { k: 'buff', v: 2 }, { k: 'attack', v: 8, hits: 2 }] },
  index:    { name: 'The Sunken Index', hp: [115, 115], kind: 'index', tint: '#c93b4a', boss: true,
    moves: [{ k: 'attack', v: 14 }, { k: 'block', v: 16 }, { k: 'attack', v: 9, hits: 2 },
            { k: 'buff', v: 3 }, { k: 'attack', v: 20 }, { k: 'debuff', v: 1 }] },
};

export const ENCOUNTERS = {
  battle: [['siltcrab'], ['lantern', 'siltcrab'], ['wraith'], ['barnacle'], ['lantern', 'wraith'], ['bell']],
  elite: [['archivist'], ['bell', 'lantern']],
  boss: [['index']],
};

export const RELICS = {
  compass: { name: 'Brass Compass', glyph: 'compass', text: 'Start each combat with 4 Block.' },
  kettle:  { name: 'Ember Kettle', glyph: 'flame', text: 'Your first Attack each combat applies 2 Burn.' },
  tideglass:{ name: 'Tide Glass', glyph: 'wave', text: 'Draw 1 extra card on turn 1.' },
  ledger:  { name: 'Gilt Ledger', glyph: 'book', text: 'Gain 25% more gold from battles.' },
  anchor:  { name: 'Pocket Anchor', glyph: 'anchor', text: 'Heal 3 HP after each battle.' },
  lens:    { name: 'Ink Lens', glyph: 'ink', text: 'Enemies start combat with 1 Vulnerable.' },
};

export const EVENTS = [
  { title: 'A Drowned Reading Room', body: 'A dry lectern holds a ledger that is still warm. Its last page lists your name, twice.',
    choices: [
      { label: 'Sign the page', hint: 'Gain a random relic, lose 6 HP', fx: { relic: true, hp: -6 } },
      { label: 'Tear it out', hint: 'Gain 45 gold', fx: { gold: 45 } },
      { label: 'Leave it shut', hint: 'Heal 8 HP', fx: { hp: 8 } },
    ] },
  { title: 'The Bell That Rings Underwater', body: 'Each toll shakes coins loose from the silt — and something in the dark answers.',
    choices: [
      { label: 'Ring it thrice', hint: 'Gain 60 gold, take 8 damage', fx: { gold: 60, hp: -8 } },
      { label: 'Muffle it', hint: 'Upgrade: gain a random card', fx: { card: true } },
      { label: 'Swim on', hint: 'Nothing happens', fx: {} },
    ] },
  { title: 'A Cartographer, Retired', body: 'She will trade her best chart for a story. Yours, she says, is nearly finished.',
    choices: [
      { label: 'Trade the story', hint: 'Remove a random starter card, gain a rare card', fx: { trade: true } },
      { label: 'Buy her ink', hint: 'Pay 30 gold, heal 14 HP', fx: { gold: -30, hp: 14 } },
      { label: 'Ask the way down', hint: 'Gain 20 gold', fx: { gold: 20 } },
    ] },
];
