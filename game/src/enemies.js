// enemies.js — the drowned road's inhabitants and the intents they telegraph.
// Every enemy cycles a readable pattern, so the player plans around the next hit:
// block the big swing, kill the moth before it buffs, soak the brute before it armours up.

export const ENEMIES = {
  "reef-crab": {
    name: "Reef Crab", hp: 40, kind: "crab", tint: "#ff8c66",
    pattern: [
      { kind: "attack", amount: 8,  label: "ATTACK 8" },
      { kind: "block",  amount: 10, label: "BLOCK 10" },
      { kind: "attack", amount: 11, label: "ATTACK 11" },
    ],
  },
  "lantern-moth": {
    name: "Lantern Moth", hp: 31, kind: "moth", tint: "#ffd166",
    pattern: [
      { kind: "buff",   amount: 2, label: "BUFF +2 STR" },
      { kind: "attack", amount: 5, hits: 2, label: "ATTACK 5x2" },
      { kind: "attack", amount: 7, label: "ATTACK 7" },
    ],
  },
  "eel-scribe": {
    name: "Eel Scribe", hp: 36, kind: "eel", tint: "#2ec4b6",
    pattern: [
      { kind: "hex",    label: "HEX: WEAK" },
      { kind: "attack", amount: 11, label: "ATTACK 11" },
      { kind: "attack", amount: 6, hits: 2, label: "ATTACK 6x2" },
    ],
  },
  "glass-jelly": {
    name: "Glass Jelly", hp: 29, kind: "jelly", tint: "#c3a6ff",
    pattern: [
      { kind: "burn",   amount: 3, label: "BURN YOU 3" },
      { kind: "attack", amount: 7, label: "ATTACK 7" },
      { kind: "block",  amount: 8, label: "BLOCK 8" },
    ],
  },
  "barnacle-brute": {
    name: "Barnacle Brute", hp: 82, kind: "brute", tint: "#e07a5f", elite: true,
    pattern: [
      { kind: "attack", amount: 14, label: "ATTACK 14" },
      { kind: "block",  amount: 16, label: "BLOCK 16" },
      { kind: "attack", amount: 7, hits: 2, label: "ATTACK 7x2" },
    ],
  },
  "drowned-archivist": {
    name: "The Drowned Archivist", hp: 158, kind: "archivist", tint: "#7bd3ea", boss: true,
    pattern: [
      { kind: "attack", amount: 15, label: "ATTACK 15" },
      { kind: "hex",    label: "HEX: WEAK" },
      { kind: "block",  amount: 20, label: "BLOCK 20" },
      { kind: "attack", amount: 24, label: "DROWN 24" },
      { kind: "buff",   amount: 3, label: "BUFF +3 STR" },
    ],
  },
};

export const ENCOUNTERS = [
  ["reef-crab"],
  ["lantern-moth", "glass-jelly"],
  ["eel-scribe", "reef-crab"],
  ["glass-jelly", "lantern-moth", "glass-jelly"],
  ["eel-scribe", "lantern-moth"],
  ["reef-crab", "eel-scribe"],
];

export function makeEnemy(id, floor, rng) {
  const base = ENEMIES[id];
  const scale = base.boss ? 1 : base.elite ? 1.08 : 1 + Math.max(0, floor - 1) * 0.06;
  const hp = Math.round(base.hp * scale) + Math.floor(rng() * 5);
  return {
    id, name: base.name, kind: base.kind, tint: base.tint,
    hp, maxHp: hp, block: 0, strength: 0,
    soaked: 0, burning: 0, weak: 0,
    pattern: base.pattern, step: Math.floor(rng() * base.pattern.length),
    flash: 0, shake: 0, dead: false, elite: Boolean(base.elite), boss: Boolean(base.boss),
  };
}

export function currentIntent(enemy) {
  return enemy.pattern[enemy.step % enemy.pattern.length];
}
