// combat.js — the turn engine: energy, hand, block, statuses, enemy intents.
// One rule the whole game hangs on: you always know what the enemy will do next,
// so every loss is a plan that failed, never a surprise. Floaters are spawned here
// so damage numbers land exactly where the hit did.

import { CARDS, cardNeedsTarget } from "./cards.js";
import { ENCOUNTERS, currentIntent, makeEnemy } from "./enemies.js";
import { sfx } from "./audio.js";

export function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function startCombat(G, kind) {
  const floor = G.floor + 1;
  let ids;
  if (kind === "boss") ids = ["drowned-archivist"];
  else if (kind === "elite") ids = ["barnacle-brute"];
  else ids = ENCOUNTERS[Math.floor(G.rng() * ENCOUNTERS.length)];
  G.combat = {
    kind, turn: 1, energy: 3, maxEnergy: 3,
    drawPile: shuffled(G.deck, G.rng), hand: [], discard: [], exhaust: [],
    enemies: ids.map((id) => makeEnemy(id, floor, G.rng)),
    block: G.relics.includes("salt-charm") ? 6 : 0,
    focus: G.relics.includes("gilded-quill") ? 1 : 0,
    buoy: 0, weak: 0, burning: 0, selected: -1, over: false,
    log: kind === "boss" ? "The Archivist opens your ledger." : "Read their intents. Spend ink well.",
  };
  drawCards(G, G.relics.includes("brass-compass") ? 6 : 5);
  G.screen = "combat";
}

export function drawCards(G, n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = shuffled(c.discard, G.rng);
      c.discard = [];
      floater(G, 150, 560, "reshuffle", "#7bd3ea", 17);
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

export function floater(G, x, y, text, color, size = 30) {
  G.floaters.push({ x, y, text, color, size, born: performance.now() });
}

// Enemy screen anchors, shared by render.js (drawing) and here (floaters).
export function enemyAnchor(index, count) {
  if (count === 1) return { x: 780, y: 318 };
  if (count === 2) return { x: index === 0 ? 630 : 915, y: 318 };
  return { x: 495 + index * 245, y: 318 };
}

function damageEnemy(G, enemy, raw, index) {
  const c = G.combat;
  let amount = raw + c.focus;
  if (c.weak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.soaked > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1; enemy.shake = 1;
  const a = enemyAnchor(index, c.enemies.length);
  floater(G, a.x + (G.rng() * 40 - 20), a.y - 118, blocked && !dealt ? `-${blocked} blocked` : `-${dealt}`,
          enemy.soaked > 0 ? "#7bd3ea" : "#ffffff", dealt >= 15 ? 40 : 31);
  sfx.hit();
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0;
    floater(G, a.x, a.y - 60, "SUNK!", "#ffc857", 34);
    return true;
  }
  return false;
}

export function playCard(G, handIndex, targetIndex) {
  const c = G.combat;
  if (!c || c.over) return false;
  const id = c.hand[handIndex];
  if (!id) return false;
  const card = CARDS[id];
  if (card.cost > c.energy) { c.log = "Not enough energy for " + card.name + "."; return false; }
  const target = targetIndex >= 0 ? c.enemies[targetIndex] : null;
  if (cardNeedsTarget(card) && (!target || target.dead)) { c.selected = handIndex; return false; }

  c.energy -= card.cost;
  c.hand.splice(handIndex, 1);
  c.selected = -1;
  const fx = card.fx;
  sfx.playCard();

  if (fx.block) { c.block += fx.block; floater(G, 300, 300, `+${fx.block} Block`, "#2ec4b6", 26); sfx.block(); }
  if (fx.energy) { c.energy += fx.energy; floater(G, 118, 500, `+${fx.energy} Energy`, "#ffc857", 24); }
  if (fx.focus) { c.focus += fx.focus; floater(G, 300, 260, `+${fx.focus} Focus`, "#ffc857", 26); }
  if (fx.buoy) { c.buoy += fx.buoy; floater(G, 300, 260, "Buoy set", "#7bd3ea", 24); }
  if (fx.heal) { G.hp = Math.min(G.maxHp, G.hp + fx.heal); floater(G, 300, 260, `+${fx.heal} HP`, "#8be28b", 26); }

  let killed = false;
  const hits = fx.hits || 1;
  for (let h = 0; h < hits; h++) {
    if (fx.damage && target && !target.dead) killed = damageEnemy(G, target, fx.damage, targetIndex) || killed;
    if (fx.damageAll) c.enemies.forEach((e, i) => { if (!e.dead) killed = damageEnemy(G, e, fx.damageAll, i) || killed; });
  }
  if (target && !target.dead) {
    if (fx.soaked) { target.soaked += fx.soaked; floater(G, enemyAnchor(targetIndex, c.enemies.length).x, 190, "SOAKED", "#7bd3ea", 24); }
    if (fx.burning) { target.burning += fx.burning; floater(G, enemyAnchor(targetIndex, c.enemies.length).x, 190, `Burning ${target.burning}`, "#ff9f45", 24); sfx.burn(); }
    if (fx.weak) { target.weak += fx.weak; floater(G, enemyAnchor(targetIndex, c.enemies.length).x, 190, "WEAK", "#c3a6ff", 24); }
    if (fx.boil) {
      const add = Math.max(3, target.burning);
      target.burning += add;
      floater(G, enemyAnchor(targetIndex, c.enemies.length).x, 180, `BOILED! Burning ${target.burning}`, "#ff9f45", 27);
      sfx.burn();
    }
  }
  if (fx.burningAll) c.enemies.forEach((e) => { if (!e.dead) e.burning += fx.burningAll; });
  if (fx.killEnergy && killed) { c.energy += fx.killEnergy; floater(G, 118, 500, "+1 Energy (kill)", "#ffc857", 23); }
  if (fx.draw) drawCards(G, fx.draw);

  if (fx.exhaust) c.exhaust.push(id); else c.discard.push(id);
  c.log = card.name + " played. Energy " + c.energy + "/" + c.maxEnergy + ".";
  if (c.enemies.every((e) => e.dead)) winCombat(G);
  return true;
}

function hurtPlayer(G, raw) {
  const c = G.combat;
  const blocked = Math.min(c.block, raw);
  c.block -= blocked;
  const dealt = raw - blocked;
  G.hp -= dealt;
  G.heroFlash = 1; G.heroShake = 1;
  floater(G, 300, 250, dealt > 0 ? `-${dealt} HP` : "BLOCKED!", dealt > 0 ? "#ff6b6b" : "#2ec4b6", 32);
  if (dealt > 0) sfx.hurt(); else sfx.block();
}

export function endTurn(G) {
  const c = G.combat;
  if (!c || c.over) return;
  sfx.turn();
  c.discard.push(...c.hand);
  c.hand = [];
  c.selected = -1;

  // Burning ticks before the enemy acts — a kill here cancels its intent.
  c.enemies.forEach((e, i) => {
    if (e.dead || e.burning <= 0) return;
    const tick = e.burning + (G.relics.includes("ember-wick") ? 1 : 0);
    e.hp -= tick;
    const a = enemyAnchor(i, c.enemies.length);
    floater(G, a.x, a.y - 130, `-${tick} burn`, "#ff9f45", 28);
    e.burning = Math.max(0, e.burning - 1);
    if (e.hp <= 0) { e.dead = true; e.hp = 0; floater(G, a.x, a.y - 70, "BURNED OUT!", "#ffc857", 30); }
  });
  if (c.enemies.every((e) => e.dead)) { winCombat(G); return; }

  for (const e of c.enemies) {
    if (e.dead) continue;
    e.block = 0; // last turn's armour crumbles before it acts again
    const intent = currentIntent(e);
    e.step++;
    if (intent.kind === "attack") {
      let per = intent.amount + e.strength;
      if (e.weak > 0) per = Math.floor(per * 0.75);
      for (let h = 0; h < (intent.hits || 1); h++) hurtPlayer(G, per);
    } else if (intent.kind === "block") {
      e.block += intent.amount;
      floater(G, 790, 200, `${e.name} +${intent.amount} Block`, "#7bd3ea", 22);
    } else if (intent.kind === "buff") {
      e.strength += intent.amount;
      floater(G, 790, 200, `${e.name} +${intent.amount} Strength`, "#ffc857", 22);
    } else if (intent.kind === "hex") {
      c.weak += 1;
      floater(G, 300, 230, "You are WEAK", "#c3a6ff", 26);
    } else if (intent.kind === "burn") {
      c.burning += intent.amount;
      floater(G, 300, 230, `You are Burning ${c.burning}`, "#ff9f45", 24);
    }
    if (e.soaked > 0) e.soaked--;
    if (e.weak > 0) e.weak--;
  }

  if (G.hp <= 0) { G.hp = 0; c.over = true; G.screen = "defeat"; sfx.lose(); return; }

  // New turn: block fades, energy refills, hand redraws.
  c.turn++;
  c.block = c.buoy;
  c.energy = c.maxEnergy;
  if (c.burning > 0) { G.hp -= c.burning; floater(G, 300, 240, `-${c.burning} burn`, "#ff9f45", 26); c.burning--; }
  if (c.weak > 0) c.weak--;
  if (G.hp <= 0) { G.hp = 0; c.over = true; G.screen = "defeat"; sfx.lose(); return; }
  drawCards(G, 5);
  c.log = "Turn " + c.turn + ". Their intents have changed — re-read them.";
}

export function winCombat(G) {
  const c = G.combat;
  if (c.over) return;
  c.over = true;
  const gold = c.kind === "boss" ? 0 : c.kind === "elite" ? 55 + Math.floor(G.rng() * 25) : 18 + Math.floor(G.rng() * 18);
  G.gold += gold;
  if (G.relics.includes("paper-crane")) G.hp = Math.min(G.maxHp, G.hp + 3);
  G.lastReward = { gold, kind: c.kind };
  sfx.win(); sfx.coin();
  if (c.kind === "boss") { G.screen = "victory"; return; }
  G.rewardCards = shuffled(
    Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter"), G.rng).slice(0, 3);
  G.screen = "reward";
}
