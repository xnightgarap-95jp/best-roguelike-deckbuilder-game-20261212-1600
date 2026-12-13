// Turn-based combat: energy, draw/discard piles, card resolution, enemy
// intents and status effects. Every visible consequence is pushed to fx[]
// so render.js can float damage numbers and shake what was hit.
import { RUN } from './config.js';
import { CARDS, ENEMIES } from './data.js';
import { gainGold } from './state.js';

export function startCombat(run, enemyIds, roomType) {
  const enemies = enemyIds.map((id, i) => {
    const def = ENEMIES[id];
    return {
      id, def, slot: i, hp: run.rng.int(def.hp[0], def.hp[1]), maxHp: 0,
      block: 0, burn: 0, weak: 0, vuln: 0, strength: 0, moveIdx: 0, dead: false, flash: 0,
    };
  });
  for (const e of enemies) e.maxHp = e.hp;
  const combat = {
    roomType, enemies, turn: 0, energy: 0, block: 0,
    drawPile: run.rng.shuffle(run.deck), hand: [], discard: [], exhausted: [],
    strength: 0, weak: 0, powers: [], playedThisTurn: 0, attacksThisTurn: 0,
    firstAttackDone: false, over: false, won: false, fx: [], banner: '',
  };
  run.combat = combat;
  if (run.relics.includes('compass')) combat.block += 4;
  if (run.relics.includes('lens')) for (const e of enemies) e.vuln += 1;
  beginPlayerTurn(run, true);
  return combat;
}

export function intentOf(enemy) {
  return enemy.def.moves[enemy.moveIdx % enemy.def.moves.length];
}

/** Damage an intent will actually deal, after Strength and Weak. */
export function intentDamage(enemy) {
  const move = intentOf(enemy);
  if (move.k !== 'attack') return 0;
  const per = Math.max(0, move.v + enemy.strength);
  return Math.floor((enemy.weak > 0 ? per * 0.75 : per)) * (move.hits ?? 1);
}

function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

export function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  c.energy = RUN.energy;
  c.playedThisTurn = 0;
  c.attacksThisTurn = 0;
  if (!first) c.block = 0;
  if (c.powers.includes('kiln')) for (const e of c.enemies) if (!e.dead) e.burn += 2;
  drawCards(run, RUN.draw + (c.powers.includes('moonpull') ? 1 : 0)
    + (first && run.relics.includes('tideglass') ? 1 : 0));
  c.banner = first ? '' : `Turn ${c.turn}`;
}

function fx(run, kind, slot, text, color) {
  run.combat.fx.push({ kind, slot, text, color, t: 0 });
}

function hurtEnemy(run, enemy, raw) {
  const c = run.combat;
  let dmg = Math.floor(raw * (enemy.vuln > 0 ? 1.5 : 1));
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  enemy.flash = 1;
  run.stats.damageDealt += dmg;
  fx(run, 'enemy', enemy.slot, blocked && !dmg ? 'Blocked' : `-${dmg}`, '#ffd166');
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    fx(run, 'enemy', enemy.slot, 'Sunk!', '#bfe8dd');
  }
  if (c.enemies.every((e) => e.dead)) { c.over = true; c.won = true; }
}

function hurtPlayer(run, raw) {
  const c = run.combat;
  const blocked = Math.min(c.block, raw);
  c.block -= blocked;
  const dmg = raw - blocked;
  run.hp -= dmg;
  fx(run, 'player', 0, blocked && !dmg ? 'Blocked' : `-${dmg}`, '#ff8fa3');
  if (run.hp <= 0) { run.hp = 0; c.over = true; c.won = false; }
}

/** Cards that need a chosen enemy before they resolve. */
export const needsTarget = (def) => !def.aoe && (def.dmg !== undefined || def.burn || def.weak || def.vuln
  || def.burnDouble || def.detonate) && !def.burnAll && !def.vulnAll;

export function canPlay(run, inst) {
  const c = run.combat;
  return !c.over && CARDS[inst.id].cost <= c.energy;
}

/** Play hand[index] at enemies[targetSlot] (ignored for untargeted cards). */
export function playCard(run, index, targetSlot = 0) {
  const c = run.combat;
  const inst = c.hand[index];
  if (!inst || !canPlay(run, inst)) return false;
  const def = CARDS[inst.id];
  const target = c.enemies[targetSlot] && !c.enemies[targetSlot].dead
    ? c.enemies[targetSlot] : c.enemies.find((e) => !e.dead);
  c.energy -= def.cost;
  c.hand.splice(index, 1);
  const flow = c.playedThisTurn; // cards already played this turn, before this one
  c.playedThisTurn += 1;
  run.stats.cardsPlayed += 1;
  if (def.type === 'attack') c.attacksThisTurn += 1;

  if (def.block) c.block += def.block + (def.flowBlock && c.attacksThisTurn > 0 ? def.flowBlock : 0);
  if (def.energy) c.energy += def.energy + (def.flowEnergy && flow >= 2 ? 1 : 0);
  if (def.strength) c.strength += def.strength;
  if (def.heal) { run.hp = Math.min(run.maxHp, run.hp + def.heal); fx(run, 'player', 0, `+${def.heal}`, '#8fe388'); }
  if (def.gold) { gainGold(run, def.gold); fx(run, 'player', 0, `+${def.gold}g`, '#e8b34b'); }
  if (def.power) c.powers.push(def.power);
  if (def.selfWeak) c.weak += def.selfWeak;
  if (c.powers.includes('bookmark') && def.type === 'skill') c.block += 2;

  const targets = def.aoe || def.burnAll || def.vulnAll
    ? c.enemies.filter((e) => !e.dead) : target ? [target] : [];
  if (def.dmg !== undefined) {
    let per = def.dmg + c.strength + (def.flowDmg && flow >= 2 ? def.flowDmg : 0);
    if (c.weak > 0) per = Math.floor(per * 0.75);
    for (let hit = 0; hit < (def.hits ?? 1); hit++) {
      for (const e of targets) if (!e.dead) hurtEnemy(run, e, per);
    }
    if (run.relics.includes('kettle') && !c.firstAttackDone && target) target.burn += 2;
    c.firstAttackDone = true;
  }
  for (const e of targets) {
    if (e.dead) continue;
    if (def.burn) e.burn += def.burn;
    if (def.burnAll) e.burn += def.burnAll;
    if (def.weak) e.weak += def.weak;
    if (def.vuln) e.vuln += def.vuln;
    if (def.vulnAll) e.vuln += def.vulnAll;
  }
  if (def.burnDouble && target) target.burn *= 2;
  if (def.detonate && target && !target.dead) {
    hurtEnemy(run, target, target.burn * def.detonate);
    target.burn = 0;
  }
  if (def.draw) drawCards(run, def.draw);
  if (def.discardRandom && c.hand.length) {
    const [gone] = c.hand.splice(run.rng.int(0, c.hand.length - 1), 1);
    c.discard.push(gone);
  }
  (def.exhaust || def.type === 'power' ? c.exhausted : c.discard).push(inst);
  return true;
}

export function usePotion(run) {
  const c = run.combat;
  if (!c || c.over || run.potions <= 0) return false;
  run.potions -= 1;
  c.energy += 2;
  drawCards(run, 2);
  fx(run, 'player', 0, 'Tide Tonic!', '#7fc4c9');
  return true;
}

/** Discard the hand, let Burn tick, then every living enemy acts on its intent. */
export function endTurn(run) {
  const c = run.combat;
  if (c.over) return;
  c.discard.push(...c.hand);
  c.hand = [];
  for (const e of c.enemies) {
    if (e.dead || c.over) continue;
    if (e.burn > 0) { hurtEnemy(run, e, e.burn); e.burn = Math.max(0, e.burn - 1); }
    if (e.dead || c.over) continue;
    e.block = 0;
    const move = intentOf(e);
    e.moveIdx += 1;
    if (move.k === 'attack') {
      const per = Math.floor(Math.max(0, move.v + e.strength) * (e.weak > 0 ? 0.75 : 1));
      for (let hit = 0; hit < (move.hits ?? 1); hit++) hurtPlayer(run, per);
    } else if (move.k === 'block') e.block += move.v;
    else if (move.k === 'buff') { e.strength += move.v; fx(run, 'enemy', e.slot, `+${move.v} Str`, '#e8b34b'); }
    else if (move.k === 'debuff') { c.weak += move.v; fx(run, 'player', 0, 'Weak!', '#c9a8e8'); }
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
  }
  if (c.weak > 0) c.weak -= 1;
  if (!c.over) beginPlayerTurn(run);
}
