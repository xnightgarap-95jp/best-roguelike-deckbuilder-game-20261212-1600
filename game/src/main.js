// main.js — Tideledger's run state and screen flow.
// Title -> map -> room (combat / shop / rest / event) -> reward -> map ... -> boss.
// The deck, relics and gold persist across rooms; only the road resets each run.

import { CARDS, REWARD_POOL, RELICS, starterDeck, cardNeedsTarget } from "./cards.js";
import { buildMap, nodeById } from "./map.js";
import { makeEnemy } from "./enemies.js";
import { startCombat, playCard, endTurn, shuffled, floater } from "./combat.js";
import { attachInput, hitTest } from "./input.js";
import { sfx } from "./audio.js";
import { W, H } from "./render.js";
import {
  drawCombat, drawTitle, drawMap, drawReward, drawShop, drawRest,
  drawEvent, drawRemove, drawDeckOverlay, drawEnd, drawFloaters,
} from "./screens.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const G = {
  screen: "title", rng: mulberry32(Number(params.get("seed")) || (Date.now() % 100000)),
  hp: 75, maxHp: 75, gold: 60, deck: starterDeck(), relics: [],
  map: null, currentNode: null, floor: 0, combat: null,
  rewardCards: [], rewardRelic: null, lastReward: { gold: 0, kind: "battle" },
  shopCards: [], shopNote: "", afterRemove: "map", sharpen: 0,
  floaters: [], heroFlash: 0, heroShake: 0, showDeck: false,
};
G.map = buildMap(G.rng);

const mouse = { x: 640, y: 360 };
let regions = [];

function newRun() {
  G.hp = G.maxHp = 75;
  G.gold = 60;
  G.deck = starterDeck();
  G.relics = [];
  G.sharpen = 0;
  G.floor = 0;
  G.currentNode = null;
  G.combat = null;
  G.map = buildMap(G.rng);
  G.screen = "map";
  announce("New run. Choose your first room on the map.");
}

function announce(msg) { statusEl.textContent = msg; }

function enterNode(id) {
  const node = nodeById(G.map, id);
  if (!node) return;
  G.currentNode = id;
  G.floor = node.floor;
  node.done = true;
  sfx.turn();
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    startCombat(G, node.kind);
    G.combat.focus += G.sharpen;
    if (node.kind === "elite") prepareEliteRelic();
    announce(`Floor ${node.floor + 1}: ${node.kind}. Read the enemy intents.`);
  } else if (node.kind === "shop") {
    G.shopCards = shuffled(REWARD_POOL, G.rng).slice(0, 3).map((cid) => ({
      id: cid, price: CARDS[cid].rarity === "rare" ? 85 : 50, sold: false,
    }));
    G.shopNote = "";
    G.screen = "shop";
  } else if (node.kind === "rest") {
    G.screen = "rest";
  } else {
    G.screen = "event";
  }
}

function prepareEliteRelic() {
  const unowned = Object.keys(RELICS).filter((id) => !G.relics.includes(id));
  G.rewardRelic = unowned.length ? unowned[Math.floor(G.rng() * unowned.length)] : null;
}

function grantRelic(id) {
  if (!id || G.relics.includes(id)) return;
  G.relics.push(id);
  if (id === "tide-purse") G.gold += 40;
}

function afterReward() {
  if (G.lastReward.kind === "elite") grantRelic(G.rewardRelic);
  G.rewardRelic = null;
  G.screen = "map";
  announce("Choose the next room.");
}

function handleAction(action, data) {
  if (G.showDeck && action !== "closeDeck") return;
  switch (action) {
    case "start": case "restart": newRun(); break;
    case "deck": G.showDeck = true; break;
    case "closeDeck": G.showDeck = false; break;
    case "node": enterNode(data); break;
    case "card": {
      const c = G.combat;
      const card = CARDS[c.hand[data]];
      if (card.cost > c.energy) { c.log = "Not enough energy for " + card.name + "."; break; }
      if (cardNeedsTarget(card)) {
        const alive = c.enemies.map((e, i) => (e.dead ? -1 : i)).filter((i) => i >= 0);
        if (alive.length === 1) playCard(G, data, alive[0]);
        else { c.selected = c.selected === data ? -1 : data; c.log = card.name + " — choose a target."; }
      } else playCard(G, data, -1);
      break;
    }
    case "enemy":
      if (G.combat && G.combat.selected >= 0) playCard(G, G.combat.selected, data);
      break;
    case "endTurn": endTurn(G); break;
    case "rewardCard":
      G.deck.push(data);
      floater(G, 640, 300, CARDS[data].name + " added to deck", "#ffc857", 28);
      sfx.coin();
      afterReward();
      break;
    case "skipReward": afterReward(); break;
    case "buyCard": {
      const offer = G.shopCards[data];
      if (offer && !offer.sold && G.gold >= offer.price) {
        G.gold -= offer.price; offer.sold = true; G.deck.push(offer.id);
        G.shopNote = CARDS[offer.id].name + " added to your deck.";
        sfx.coin();
      } else G.shopNote = "Not enough gold.";
      break;
    }
    case "buyHeal":
      if (G.gold >= 45 && G.hp < G.maxHp) {
        G.gold -= 45; G.hp = Math.min(G.maxHp, G.hp + 18);
        G.shopNote = "Healed 18 HP."; sfx.coin();
      } else G.shopNote = G.hp >= G.maxHp ? "Already at full HP." : "Not enough gold.";
      break;
    case "buyRemove":
      if (G.gold >= 60) { G.afterRemove = "shop"; G.screen = "remove"; }
      else G.shopNote = "Not enough gold.";
      break;
    case "leave": G.screen = "map"; break;
    case "restHeal":
      G.hp = Math.min(G.maxHp, G.hp + Math.round(G.maxHp * 0.32));
      G.screen = "map"; sfx.coin(); break;
    case "restSharpen": G.sharpen += 1; G.screen = "map"; sfx.coin(); break;
    case "restRemove": G.afterRemove = "map"; G.screen = "remove"; break;
    case "removeCard": {
      const i = G.deck.indexOf(data);
      if (i >= 0) G.deck.splice(i, 1);
      if (G.afterRemove === "shop") { G.gold -= 60; G.shopNote = CARDS[data].name + " removed from your deck."; }
      G.screen = G.afterRemove;
      sfx.turn();
      break;
    }
    case "eventGold": G.gold += 55; G.hp -= 8; G.screen = "map"; sfx.coin(); break;
    case "eventCard": {
      const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === "rare");
      G.deck.push(rares[Math.floor(G.rng() * rares.length)]);
      G.screen = "map"; sfx.coin(); break;
    }
    case "eventHeal": G.hp = Math.min(G.maxHp, G.hp + 10); G.screen = "map"; break;
  }
  if (G.hp <= 0 && G.screen !== "defeat") { G.hp = 0; G.screen = "defeat"; sfx.lose(); }
}

attachInput(canvas, { w: W, h: H }, {
  onMove(p) { mouse.x = p.x; mouse.y = p.y; },
  onClick(p) {
    const hit = hitTest(regions, p);
    if (hit) handleAction(hit.action, hit.data);
    else if (G.combat) G.combat.selected = -1;
  },
  onKey(key) {
    if (key === "d" || key === "D") { G.showDeck = !G.showDeck; return; }
    if (G.showDeck) { if (key === "Escape") G.showDeck = false; return; }
    if (G.screen === "title" && (key === "Enter" || key === " ")) { newRun(); return; }
    if (G.screen !== "combat") return;
    if (key === "e" || key === "E" || key === " ") { endTurn(G); return; }
    if (key === "Escape" && G.combat) { G.combat.selected = -1; return; }
    const n = Number(key);
    if (n >= 1 && n <= 9 && G.combat.hand[n - 1]) handleAction("card", n - 1);
  },
});

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener("resize", resize);
resize();

// Screenshot staging: ?shot=combat|map|reward|boss builds a real mid-run state
// through the same code paths a player uses, then holds it for the camera.
function stageShot(name) {
  G.rng = mulberry32(20261213);
  newRun();
  G.hp = 58; G.gold = 86;
  G.deck = [...starterDeck(), "ember-ink", "crosscurrent", "tide-wall", "lantern-flare"];
  G.relics = ["brass-compass", "ember-wick"];
  if (name === "map") {
    const path = [G.map.floors[0][0], G.map.floors[1][1], G.map.floors[2][0]];
    path.forEach((n) => { n.done = true; });
    G.currentNode = path[2].id;
    G.floor = 2;
    G.screen = "map";
    return;
  }
  if (name === "reward") {
    G.floor = 3;
    G.lastReward = { gold: 68, kind: "elite" };
    G.rewardCards = ["boiling-ink", "focus-quill", "anchor-drop"];
    G.rewardRelic = "salt-charm";
    G.screen = "reward";
    return;
  }
  G.floor = name === "boss" ? 8 : 3;
  startCombat(G, name === "boss" ? "boss" : "battle");
  const c = G.combat;
  if (name === "boss") {
    G.hp = 44; G.gold = 132;
    G.deck = [...G.deck, "final-page", "boiling-ink", "harpoon-line", "glass-buoy"];
    G.relics = ["brass-compass", "ember-wick", "salt-charm"];
    c.enemies[0].hp = 96; c.enemies[0].burning = 6; c.enemies[0].soaked = 1;
    c.enemies[0].step = 3; // telegraphs DROWN 24
    c.hand = ["boiling-ink", "harpoon-line", "tide-wall", "final-page", "deep-breath"];
    c.energy = 3; c.block = 14; c.focus = 2; c.turn = 6;
    c.drawPile = G.deck.slice(0, 7); c.discard = G.deck.slice(7, 11);
    c.log = "It telegraphs DROWN 24. Boil the Burning, or wall up?";
    G.floaters = [{ x: 652, y: 248, text: "-9 burn", color: "#ff9f45", size: 30, born: 0 }];
  } else {
    // Force the readable two-enemy fight the cover needs: a soaked, burning
    // crab about to swing, and a moth winding up its double hit.
    const crab = makeEnemy("reef-crab", 4, G.rng);
    crab.hp = 27; crab.soaked = 2; crab.burning = 3; crab.step = 2; // ATTACK 11
    const moth = makeEnemy("lantern-moth", 4, G.rng);
    moth.hp = 19; moth.step = 1; // ATTACK 5x2
    c.enemies = [crab, moth];
    c.hand = ["soak-jet", "ember-ink", "crosscurrent", "chart-guard", "lantern-flare"];
    c.energy = 3; c.block = 8; c.focus = 1; c.turn = 3;
    c.drawPile = G.deck.slice(0, 6); c.discard = G.deck.slice(6, 9);
    c.log = "Soaked + Burning: Crosscurrent now hits for 15. Finish it.";
    G.floaters = [
      { x: 630, y: 205, text: "-12", color: "#7bd3ea", size: 36, born: 0 },
      { x: 915, y: 225, text: "-5 burn", color: "#ff9f45", size: 27, born: 0 },
    ];
  }
}

const shot = params.get("shot");
if (shot) stageShot(shot);

function frame(now) {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#081a29";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  regions = [];
  const t = shot ? 1200 : now;
  if (G.screen === "title") drawTitle(ctx, regions, G, t);
  else if (G.screen === "map") drawMap(ctx, regions, G, t);
  else if (G.screen === "combat") drawCombat(ctx, regions, G, t, mouse);
  else if (G.screen === "reward") drawReward(ctx, regions, G, t);
  else if (G.screen === "shop") drawShop(ctx, regions, G, t);
  else if (G.screen === "rest") drawRest(ctx, regions, G, t);
  else if (G.screen === "event") drawEvent(ctx, regions, G, t);
  else if (G.screen === "remove") drawRemove(ctx, regions, G, t);
  else if (G.screen === "victory") drawEnd(ctx, regions, G, t, true);
  else if (G.screen === "defeat") drawEnd(ctx, regions, G, t, false);
  if (shot) G.floaters.forEach((f) => { f.born = now - 320; });
  drawFloaters(ctx, G, now);
  if (G.showDeck) drawDeckOverlay(ctx, regions, G);
  G.heroFlash = Math.max(0, G.heroFlash - 0.03);
  G.heroShake = Math.max(0, G.heroShake - 0.03);
  if (G.combat) for (const e of G.combat.enemies) {
    e.flash = Math.max(0, e.flash - 0.03);
    e.shake = Math.max(0, e.shake - 0.03);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
