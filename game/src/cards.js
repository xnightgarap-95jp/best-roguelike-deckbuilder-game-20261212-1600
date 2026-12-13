// cards.js — every card in Tideledger: what it costs, what it says, what it does.
// Effects are data, executed by combat.js, so a card here is a plan the player can read:
// Soak an enemy, then hit it harder; stack Burning, then Boil it; bank Block, then Anchor.

export const CARD_TYPES = { attack: "#ff7a59", skill: "#2ec4b6", power: "#ffc857" };

export const CARDS = {
  "ink-slash":     { name: "Ink Slash",     cost: 1, type: "attack", rarity: "starter", icon: "slash",
                     text: "Deal 7 damage.", fx: { damage: 7 } },
  "chart-guard":   { name: "Chart Guard",   cost: 1, type: "skill",  rarity: "starter", icon: "shield",
                     text: "Gain 8 Block.", fx: { block: 8 } },
  "soak-jet":      { name: "Soak Jet",      cost: 0, type: "skill",  rarity: "common",  icon: "drop",
                     text: "Apply 2 Soaked.\nSoaked: takes +50% damage.", fx: { soaked: 2 } },
  "ember-ink":     { name: "Ember Ink",     cost: 1, type: "attack", rarity: "common",  icon: "flame",
                     text: "Deal 5 damage.\nApply 3 Burning.", fx: { damage: 5, burning: 3 } },
  "tide-wall":     { name: "Tide Wall",     cost: 2, type: "skill",  rarity: "common",  icon: "wave",
                     text: "Gain 14 Block.\nDraw 1 card.", fx: { block: 14, draw: 1 } },
  "crosscurrent":  { name: "Crosscurrent",  cost: 1, type: "attack", rarity: "common",  icon: "arrows",
                     text: "Deal 4 damage twice.", fx: { damage: 4, hits: 2 } },
  "lantern-flare": { name: "Lantern Flare", cost: 1, type: "attack", rarity: "common",  icon: "lantern",
                     text: "Deal 5 damage to ALL enemies.\nApply 1 Burning to ALL.", fx: { damageAll: 5, burningAll: 1 } },
  "deep-breath":   { name: "Deep Breath",   cost: 0, type: "skill",  rarity: "common",  icon: "wind",
                     text: "Gain 1 Energy.\nExhaust.", fx: { energy: 1, exhaust: true } },
  "riposte-chart": { name: "Riposte Chart", cost: 1, type: "skill",  rarity: "common",  icon: "shield",
                     text: "Gain 6 Block.\nDraw 1 card.", fx: { block: 6, draw: 1 } },
  "compass-spin":  { name: "Compass Spin",  cost: 0, type: "skill",  rarity: "common",  icon: "compass",
                     text: "Gain 3 Block.\nDraw 1 card.", fx: { block: 3, draw: 1 } },
  "undertow":      { name: "Undertow",      cost: 1, type: "attack", rarity: "common",  icon: "wave",
                     text: "Deal 6 damage.\nApply 1 Weak (attacks -25%).", fx: { damage: 6, weak: 1 } },
  "harpoon-line":  { name: "Harpoon Line",  cost: 2, type: "attack", rarity: "rare",    icon: "harpoon",
                     text: "Deal 13 damage.\nIf it kills, gain 1 Energy.", fx: { damage: 13, killEnergy: 1 } },
  "boiling-ink":   { name: "Boiling Ink",   cost: 1, type: "skill",  rarity: "rare",    icon: "flame",
                     text: "Double a foe's Burning\n(at least +3). Exhaust.", fx: { boil: true, exhaust: true } },
  "anchor-drop":   { name: "Anchor Drop",   cost: 2, type: "attack", rarity: "rare",    icon: "anchor",
                     text: "Deal 10 damage.\nGain 8 Block.", fx: { damage: 10, block: 8 } },
  "paper-storm":   { name: "Paper Storm",   cost: 2, type: "attack", rarity: "rare",    icon: "storm",
                     text: "Deal 3 damage to ALL\nenemies, twice.", fx: { damageAll: 3, hits: 2 } },
  "salvage":       { name: "Salvage",       cost: 1, type: "skill",  rarity: "rare",    icon: "compass",
                     text: "Draw 2 cards.", fx: { draw: 2 } },
  "focus-quill":   { name: "Focus Quill",   cost: 1, type: "power",  rarity: "rare",    icon: "quill",
                     text: "POWER: Gain 2 Focus.\nAttacks deal +2 damage.", fx: { focus: 2 } },
  "glass-buoy":    { name: "Glass Buoy",    cost: 1, type: "power",  rarity: "rare",    icon: "buoy",
                     text: "POWER: At the start of\nyour turn, gain 4 Block.", fx: { buoy: 4 } },
  "mend-sail":     { name: "Mend Sail",     cost: 1, type: "skill",  rarity: "rare",    icon: "sail",
                     text: "Heal 5 HP.\nExhaust.", fx: { heal: 5, exhaust: true } },
  "final-page":    { name: "The Final Page", cost: 3, type: "attack", rarity: "rare",   icon: "page",
                     text: "Deal 22 damage.\nExhaust.", fx: { damage: 22, exhaust: true } },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");

export const RELICS = {
  "brass-compass": { name: "Brass Compass", icon: "compass", text: "Draw +1 card on turn 1" },
  "ember-wick":    { name: "Ember Wick",    icon: "flame",   text: "Burning ticks for +1" },
  "salt-charm":    { name: "Salt Charm",    icon: "drop",    text: "Start each fight with 6 Block" },
  "gilded-quill":  { name: "Gilded Quill",  icon: "quill",   text: "Start each fight with 1 Focus" },
  "paper-crane":   { name: "Paper Crane",   icon: "page",    text: "Heal 3 HP after each fight" },
  "tide-purse":    { name: "Tide Purse",    icon: "anchor",  text: "Gain 40 gold now" },
};

export function starterDeck() {
  return ["ink-slash", "ink-slash", "ink-slash", "ink-slash", "ink-slash",
          "chart-guard", "chart-guard", "chart-guard", "chart-guard", "soak-jet"];
}

export function cardNeedsTarget(card) {
  const fx = card.fx;
  return Boolean(fx.damage || fx.soaked || fx.burning || fx.weak || fx.boil);
}
