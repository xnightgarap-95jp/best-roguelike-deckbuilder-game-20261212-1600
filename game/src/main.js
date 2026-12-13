// Game flow and input: screens, room entry, reward/shop/event resolution,
// mouse + keyboard dispatch over render.js hitboxes, and the frame loop.
import { H, W } from './config.js';
import { CARDS, RELICS, REWARD_POOL } from './data.js';
import { endTurn, needsTarget, playCard, startCombat, usePotion } from './combat.js';
import { draw, hits } from './render.js';
import { cardInstance, encounterFor, gainGold, heal, newRun, reachable, rollEvent, rollRelic, rollReward, rollShop } from './state.js';
import { stageShot } from './shots.js';
import { isMuted, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const startSeed = Number(params.get('seed')) || 20261212;

let run = newRun(startSeed);
const ui = {
  mouse: { x: -99, y: -99 }, selected: null, hoverCard: null,
  showDeck: false, showHelp: false, muted: false,
  toast: '', toastT: 0, bannerT: 0, overT: 0,
};
if (params.get('shot')) stageShot(params.get('shot'), run);

function toast(msg) { ui.toast = msg; ui.toastT = 2.6; status.textContent = msg; }

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
}
addEventListener('resize', resize);
resize();

function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * W,
    y: (ev.clientY - rect.top) / rect.height * H,
  };
}

// ---------- flow ----------
function enterRoom(node) {
  if (!reachable(run).includes(node)) return;
  node.done = true;
  run.at = { row: node.row, col: node.col };
  run.message = '';
  ui.selected = null;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, encounterFor(run, node.type), node.type);
    run.screen = 'combat';
    ui.overT = 0;
    toast(node.type === 'boss' ? 'The Sunken Index opens to your page.'
      : node.type === 'elite' ? 'An elite guardian bars the way!' : 'Something stirs in the stacks.');
  } else if (node.type === 'rest') run.screen = 'rest';
  else if (node.type === 'shop') { run.shop = rollShop(run); run.screen = 'shop'; }
  else { run.event = rollEvent(run); run.screen = 'event'; }
  sfx.select();
}

function finishCombat() {
  const c = run.combat;
  ui.selected = null;
  if (!c.won) { run.screen = 'lose'; sfx.lose(); return; }
  run.stats.battles += 1;
  if (run.relics.includes('anchor')) heal(run, 3);
  if (c.roomType === 'boss') { run.screen = 'win'; sfx.win(); return; }
  run.reward = rollReward(run, c.roomType === 'elite');
  gainGold(run, run.reward.gold);
  if (run.reward.relic) run.relics.push(run.reward.relic);
  run.screen = 'reward';
  sfx.win();
}

function backToMap(message = '') {
  run.screen = 'map';
  run.message = message;
}

function applyEvent(choice) {
  const fx = choice.fx;
  if (fx.gold) gainGold(run, fx.gold);
  if (fx.hp) { run.hp = Math.min(run.maxHp, run.hp + fx.hp); }
  if (fx.relic) {
    const relic = rollRelic(run);
    if (relic) { run.relics.push(relic); toast(`Relic gained: ${RELICS[relic].name}`); }
  }
  if (fx.card) {
    const id = run.rng.pick(REWARD_POOL);
    run.deck.push(cardInstance(id));
    toast(`Card gained: ${CARDS[id].name}`);
  }
  if (fx.trade) {
    const starter = run.deck.findIndex((inst) => CARDS[inst.id].rarity === 'starter');
    if (starter >= 0) run.deck.splice(starter, 1);
    const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare');
    const id = run.rng.pick(rares);
    run.deck.push(cardInstance(id));
    toast(`Traded for ${CARDS[id].name}`);
  }
  if (run.hp <= 0) { run.hp = 0; run.screen = 'lose'; sfx.lose(); return; }
  sfx.coin();
  backToMap(choice.label);
}

function tryPlay(index, targetSlot = null) {
  const c = run.combat;
  const inst = c.hand[index];
  if (!inst) return;
  const def = CARDS[inst.id];
  if (def.cost > c.energy) { toast(`Not enough energy for ${def.name}`); return; }
  if (needsTarget(def) && targetSlot === null && c.enemies.filter((e) => !e.dead).length > 1) {
    ui.selected = ui.selected === index ? null : index;
    sfx.select();
    return;
  }
  const only = c.enemies.find((e) => !e.dead);
  if (playCard(run, index, targetSlot ?? only.slot)) {
    ui.selected = null;
    ui.hoverCard = null;
    sfx.card();
    if (def.dmg !== undefined) sfx.hit();
    if (def.block) sfx.block();
    if (def.burn || def.burnAll) sfx.burn();
  }
}

// ---------- dispatch ----------
function activate(id, data) {
  if (id === 'mute') { ui.muted = toggleMute(); return; }
  if (id === 'help') { ui.showHelp = true; return; }
  if (id === 'help-close') { ui.showHelp = false; return; }
  if (id === 'deck') { ui.showDeck = true; return; }
  if (id === 'deck-close') { ui.showDeck = false; return; }
  if (id === 'relic') { toast(`${RELICS[data].name}: ${RELICS[data].text}`); return; }
  if (ui.showDeck || ui.showHelp) return;

  switch (run.screen) {
    case 'title':
      if (id === 'start') { run.screen = 'map'; sfx.turn(); }
      if (id === 'reseed') { run = newRun(Math.floor(Math.random() * 900000) + 1000); }
      break;
    case 'map':
      if (id === 'room') enterRoom(data);
      break;
    case 'combat': {
      const c = run.combat;
      if (c.over) break;
      if (id === 'card') tryPlay(data);
      else if (id === 'enemy' && ui.selected !== null) tryPlay(ui.selected, data);
      else if (id === 'endturn') { ui.selected = null; endTurn(run); ui.bannerT = 1.1; sfx.turn(); if (run.hp < c.hpBefore) sfx.hurt(); }
      else if (id === 'potion' && usePotion(run)) sfx.coin();
      break;
    }
    case 'reward':
      if (id === 'reward-card') {
        run.deck.push(cardInstance(data));
        toast(`${CARDS[data].name} added to your deck`);
        backToMap();
      } else if (id === 'reward-skip') backToMap('You leave the card in the silt.');
      break;
    case 'rest':
      if (id === 'rest-heal') { heal(run, Math.round(run.maxHp * 0.3)); backToMap('Rested. The water feels shallower.'); }
      if (id === 'rest-card') {
        const cardId = run.rng.pick(REWARD_POOL);
        run.deck.push(cardInstance(cardId));
        backToMap(`Sharpened: gained ${CARDS[cardId].name}.`);
      }
      break;
    case 'shop': {
      const s = run.shop;
      if (id === 'shop-card') {
        const item = s.cards[data];
        if (!item.sold && run.gold >= item.price) {
          run.gold -= item.price; item.sold = true;
          run.deck.push(cardInstance(item.id));
          toast(`${CARDS[item.id].name} bought`); sfx.coin();
        } else toast('Not enough gold');
      } else if (id === 'shop-relic' && s.relic && run.gold >= s.relic.price) {
        run.gold -= s.relic.price; run.relics.push(s.relic.id); s.relic.sold = true;
        toast(`Relic gained: ${RELICS[s.relic.id].name}`); sfx.coin();
      } else if (id === 'shop-potion' && run.gold >= s.potion.price) {
        run.gold -= s.potion.price; run.potions += 1; s.potion.sold = true; sfx.coin();
      } else if (id === 'shop-remove' && run.gold >= s.removePrice) {
        const starter = run.deck.findIndex((inst) => CARDS[inst.id].rarity === 'starter');
        if (starter >= 0) {
          run.gold -= s.removePrice; s.removed = true;
          toast(`Removed ${CARDS[run.deck[starter].id].name} from your deck`);
          run.deck.splice(starter, 1); sfx.coin();
        } else toast('No starter cards left to remove');
      } else if (id === 'shop-leave') backToMap();
      break;
    }
    case 'event':
      if (id === 'event-choice') applyEvent(run.event.choices[data]);
      break;
    case 'win': case 'lose':
      if (id === 'restart') { run = newRun(Math.floor(Math.random() * 900000) + 1000); run.screen = 'map'; }
      break;
    default: break;
  }
}

canvas.addEventListener('pointermove', (ev) => {
  ui.mouse = toGame(ev);
  ui.hoverCard = null;
  if (run.screen === 'combat' && !ui.showDeck) {
    for (let i = hits.length - 1; i >= 0; i--) {
      if (hits[i].id === 'card' && inside(ui.mouse, hits[i])) { ui.hoverCard = hits[i].data; break; }
    }
  }
});
const inside = (p, h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h;
canvas.addEventListener('pointerdown', (ev) => {
  ui.mouse = toGame(ev);
  for (let i = hits.length - 1; i >= 0; i--) {
    if (inside(ui.mouse, hits[i])) { activate(hits[i].id, hits[i].data); return; }
  }
  ui.selected = null;
});

addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'm') { ui.muted = toggleMute(); return; }
  if (key === 'd') { ui.showDeck = !ui.showDeck; return; }
  if (key === 'escape') { ui.selected = null; ui.showDeck = false; ui.showHelp = false; return; }
  if (ui.showDeck || ui.showHelp) return;
  if (run.screen === 'title' && (key === 'enter' || key === ' ')) activate('start');
  else if ((run.screen === 'win' || run.screen === 'lose') && key === 'enter') activate('restart');
  else if (run.screen === 'combat' && !run.combat.over) {
    if (key >= '1' && key <= '9') tryPlay(Number(key) - 1);
    else if (key === 'e' || key === ' ') { ui.selected = null; endTurn(run); ui.bannerT = 1.1; sfx.turn(); }
    else if (key === 'p' && usePotion(run)) sfx.coin();
    else if (key === 'arrowleft' || key === 'arrowright') {
      const alive = run.combat.enemies.filter((e) => !e.dead);
      if (ui.selected !== null && alive.length) tryPlay(ui.selected, alive[key === 'arrowleft' ? 0 : alive.length - 1].slot);
    }
  } else if (run.screen === 'reward' && key >= '1' && key <= '3') {
    activate('reward-card', run.reward.cards[Number(key) - 1]);
  } else if (run.screen === 'map' && key >= '1' && key <= '9') {
    const open = reachable(run);
    if (open[Number(key) - 1]) enterRoom(open[Number(key) - 1]);
  }
  if (key === ' ') ev.preventDefault();
});

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.toastT = Math.max(0, ui.toastT - dt);
  ui.bannerT = Math.max(0, ui.bannerT - dt);
  const c = run.combat;
  if (run.screen === 'combat' && c && !params.get('shot')) {
    for (const f of c.fx) f.t += dt;
    c.fx = c.fx.filter((f) => f.t < 1.2);
    for (const e of c.enemies) e.flash = Math.max(0, e.flash - dt * 3);
    if (c.over && !params.get('shot')) {
      ui.overT += dt;
      if (ui.overT > 1.1) { ui.overT = 0; finishCombat(); }
    }
  }
  const scale = canvas.width / W;
  g.setTransform(scale, 0, 0, scale, 0, 0);
  draw(g, run, ui, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: lets the headless playtest drive real rules without pixels.
window.__tidebound = { get run() { return run; }, activate, enterRoom, tryPlay, ui };
void isMuted;
