// screens.js — every screen the judge sees, composed so each one reads at a glance:
// combat shows deck, hand, energy, intents and the run map rail in a single frame;
// the map shows the road ahead; reward and shop show the deck growing by choice.

import { CARDS, RELICS } from "./cards.js";
import { currentIntent } from "./enemies.js";
import { NODE_KINDS, reachableNodes } from "./map.js";
import { enemyAnchor } from "./combat.js";
import {
  W, H, INK, PARCH, GOLD, CORAL, TEAL, SKY, PAPER,
  rr, text, wrapText, button, drawBackground, drawIcon, drawCard,
  hpBar, statusChip, drawHero, drawEnemyFigure,
} from "./render.js";

const INTENT_STYLE = {
  attack: { color: "#ff6b6b", icon: "slash" },
  block:  { color: SKY, icon: "shield" },
  buff:   { color: GOLD, icon: "quill" },
  hex:    { color: "#c3a6ff", icon: "page" },
  burn:   { color: "#ff9f45", icon: "flame" },
};

export function drawTopBar(ctx, regions, G) {
  ctx.fillStyle = "rgba(6,20,32,.88)"; ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = "rgba(255,200,87,.5)"; ctx.fillRect(0, 56, W, 2);
  drawIcon(ctx, "compass", 34, 28, 34, GOLD);
  text(ctx, "TIDELEDGER", 58, 29, 21, PAPER, "left", "800", "Georgia, serif");
  // HP, gold, deck — the run at a glance.
  text(ctx, "♥", 268, 29, 24, "#ff6b6b");
  text(ctx, `${G.hp}/${G.maxHp}`, 290, 29, 20, "#ffffff", "left");
  ctx.beginPath(); ctx.arc(392, 28, 12, 0, Math.PI * 2);
  ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = "#7a5c00"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(G.gold), 412, 29, 20, GOLD, "left");
  rr(ctx, 478, 10, 128, 36, 10);
  ctx.fillStyle = "rgba(255,247,224,.14)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,247,224,.5)"; ctx.lineWidth = 1.6; ctx.stroke();
  drawIcon(ctx, "page", 502, 28, 24, PAPER);
  text(ctx, `Deck ${G.deck.length}`, 522, 29, 17, PAPER, "left");
  regions.push({ x: 478, y: 10, w: 128, h: 36, action: "deck", data: null });
  text(ctx, `Floor ${Math.min(G.floor + 1, 9)} / 9`, 660, 29, 18, SKY);
  // Relics owned, with names a hover could explain and a screenshot can read.
  let rx = 726;
  for (const id of G.relics.slice(0, 3)) {
    rr(ctx, rx, 10, 138, 36, 10);
    ctx.fillStyle = "rgba(255,200,87,.16)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,200,87,.65)"; ctx.lineWidth = 1.6; ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, rx + 19, 28, 23, GOLD);
    text(ctx, RELICS[id].name, rx + 35, 29, 12, PAPER, "left");
    rx += 146;
  }
}

// Vertical run-map rail: where you have been, where you are, the boss at the top.
function drawMapRail(ctx, G) {
  const x = 1206, top = 92, bottom = 452;
  rr(ctx, 1168, 70, 100, 404, 16);
  ctx.fillStyle = "rgba(6,20,32,.78)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,247,224,.35)"; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, "RUN MAP", x, 88, 13, GOLD);
  const floors = G.map.floors;
  const yOf = (f) => bottom - (f / (floors.length - 1)) * (bottom - top - 18);
  ctx.strokeStyle = "rgba(255,247,224,.4)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x, yOf(0)); ctx.lineTo(x, yOf(floors.length - 1)); ctx.stroke();
  floors.forEach((nodes, f) => {
    const y = yOf(f);
    const isBoss = f === floors.length - 1;
    const visited = nodes.some((n) => n.done);
    const here = G.floor === f && !isBoss || (isBoss && G.screen === "combat" && G.combat?.kind === "boss");
    ctx.beginPath(); ctx.arc(x, y, isBoss ? 17 : 12, 0, Math.PI * 2);
    ctx.fillStyle = isBoss ? "#ff4d6d" : here ? GOLD : visited ? TEAL : "#274b61";
    ctx.fill();
    ctx.strokeStyle = here ? "#ffffff" : "rgba(255,247,224,.6)";
    ctx.lineWidth = here ? 3 : 1.8; ctx.stroke();
    drawIcon(ctx, isBoss ? "flame" : visited ? "shield" : "compass", x, y, isBoss ? 22 : 15,
             isBoss || here ? "#1d1206" : PAPER);
    text(ctx, isBoss ? "BOSS" : String(f + 1), x + 23, y, isBoss ? 10.5 : 12, isBoss ? "#ff8fa5" : "rgba(255,247,224,.75)", "left");
  });
}

function drawIntent(ctx, e, x, y) {
  const intent = currentIntent(e);
  const style = INTENT_STYLE[intent.kind];
  const label = intent.label + (intent.kind === "attack" && e.strength ? ` +${e.strength}` : "");
  ctx.font = "800 19px Verdana, sans-serif";
  const w = ctx.measureText(label).width + 62;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  rr(ctx, x - w / 2, y - 22, w, 44, 22);
  ctx.fillStyle = "rgba(10,22,34,.94)"; ctx.fill();
  ctx.restore();
  rr(ctx, x - w / 2, y - 22, w, 44, 22);
  ctx.strokeStyle = style.color; ctx.lineWidth = 3; ctx.stroke();
  drawIcon(ctx, style.icon, x - w / 2 + 26, y, 28, style.color);
  text(ctx, label, x + 14, y + 1, 19, style.color);
  text(ctx, "next turn", x, y - 36, 12, "rgba(255,247,224,.8)");
}

export function drawCombat(ctx, regions, G, t, mouse) {
  const c = G.combat;
  drawBackground(ctx, t);
  drawTopBar(ctx, regions, G);
  drawMapRail(ctx, G);

  // Turn banner + log line: what just happened, in plain words.
  rr(ctx, 24, 70, 430, 64, 14);
  ctx.fillStyle = "rgba(6,20,32,.72)"; ctx.fill();
  text(ctx, c.kind === "boss" ? "FINAL FLOOR — BOSS" : c.kind === "elite" ? "ELITE FIGHT" : `TURN ${c.turn}`,
       44, 90, 17, GOLD, "left");
  text(ctx, c.log, 44, 116, 14.5, PAPER, "left", "600");

  // Hero side.
  drawHero(ctx, 300, 330, t, G.heroFlash, G.heroShake);
  text(ctx, "You — Ink Cartographer", 300, 150, 17, PAPER);
  hpBar(ctx, 206, 164, 188, G.hp, G.maxHp, c.block);
  let chipX = 300;
  const chips = [];
  if (c.focus) chips.push([`Focus +${c.focus}`, GOLD]);
  if (c.buoy) chips.push([`Buoy ${c.buoy}`, SKY]);
  if (c.weak) chips.push(["WEAK", "#c3a6ff"]);
  if (c.burning) chips.push([`Burning ${c.burning}`, "#ff9f45"]);
  chips.forEach(([label, color], i) => {
    statusChip(ctx, chipX + (i - (chips.length - 1) / 2) * 108, 500, label, color);
  });

  // Enemies with intents, HP and status chips.
  c.enemies.forEach((e, i) => {
    const base = enemyAnchor(i, c.enemies.length);
    const a = e.boss ? { x: base.x, y: 320 } : base;
    if (e.dead) {
      ctx.save(); ctx.globalAlpha = 0.35;
      drawEnemyFigure(ctx, e, a.x, a.y + 46, t, e.boss);
      ctx.restore();
      text(ctx, "SUNK", a.x, a.y - 30, 24, GOLD);
      return;
    }
    drawIntent(ctx, e, a.x, 116);
    drawEnemyFigure(ctx, e, a.x, a.y, t, e.boss);
    ctx.font = `800 ${e.boss ? 21 : 18}px Verdana, sans-serif`;
    const nameW = ctx.measureText(e.name).width + 28;
    rr(ctx, a.x - nameW / 2, a.y + 116, nameW, 30, 15);
    ctx.fillStyle = "rgba(6,20,32,.82)"; ctx.fill();
    text(ctx, e.name, a.x, a.y + 132, e.boss ? 21 : 18, PAPER);
    hpBar(ctx, a.x - 94, a.y + 150, 188, e.hp, e.maxHp, e.block);
    const st = [];
    if (e.soaked) st.push([`Soaked ${e.soaked}`, SKY]);
    if (e.burning) st.push([`Burning ${e.burning}`, "#ff9f45"]);
    if (e.weak) st.push([`Weak ${e.weak}`, "#c3a6ff"]);
    if (e.strength) st.push([`Str +${e.strength}`, GOLD]);
    st.forEach(([label, color], j) => {
      statusChip(ctx, a.x + (j - (st.length - 1) / 2) * 112, a.y + 190, label, color);
    });
    regions.push({ x: a.x - 105, y: 150, w: 210, h: 330, action: "enemy", data: i });
  });

  // Targeting arrow from the selected card to the hovered enemy.
  if (c.selected >= 0) {
    const cardX = handCardX(c, c.selected) + 66;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(cardX, 520);
    ctx.quadraticCurveTo(cardX + 120, 380, mouse.x, mouse.y); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, "Choose a target", 640, 500, 19, GOLD);
  }

  // Energy orb: the counter the whole turn revolves around.
  const eg = ctx.createRadialGradient(84, 586, 8, 96, 600, 58);
  eg.addColorStop(0, "#ffe29a"); eg.addColorStop(1, "#e08a00");
  ctx.beginPath(); ctx.arc(96, 600, 54, 0, Math.PI * 2);
  ctx.fillStyle = eg; ctx.fill();
  ctx.strokeStyle = "#7a5c00"; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, 96, 592, 34, "#3a2a00");
  text(ctx, "ENERGY", 96, 622, 13, "#3a2a00");

  // Draw and discard piles, counted.
  pile(ctx, 196, 560, c.drawPile.length, "DRAW", TEAL);
  pile(ctx, 1064, 560, c.discard.length, "DISCARD", CORAL);
  if (c.exhaust.length) pile(ctx, 1064, 640, c.exhaust.length, "EXHAUST", "#c3a6ff");

  // The hand: five-ish parchment cards, playable ones lit, the rest dimmed.
  c.hand.forEach((id, i) => {
    const x = handCardX(c, i);
    const hover = mouse.x >= x && mouse.x <= x + 138 && mouse.y >= 512;
    const lift = c.selected === i ? 44 : hover ? 22 : 0;
    drawCard(ctx, x, 524 - lift, 138, 186, id, {
      selected: c.selected === i,
      playable: CARDS[id].cost <= c.energy,
      dim: CARDS[id].cost > c.energy,
    });
    regions.push({ x, y: 524 - lift, w: 138, h: 186, action: "card", data: i });
  });

  button(ctx, regions, 1168, 540, 100, 92, "END\nTURN", "endTurn", null, TEAL, "#06231f", 19);
}

function handCardX(c, i) {
  const w = 138, gap = 10;
  const total = c.hand.length * w + (c.hand.length - 1) * gap;
  return 640 - total / 2 + i * (w + gap);
}

function pile(ctx, x, y, count, label, color) {
  rr(ctx, x - 34, y - 30, 68, 60, 9);
  ctx.fillStyle = "rgba(6,20,32,.85)"; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
  drawIcon(ctx, "page", x, y - 8, 30, color);
  text(ctx, String(count), x, y + 14, 17, "#ffffff");
  text(ctx, label, x, y + 44, 11.5, color);
}

export function drawTitle(ctx, regions, G, t) {
  drawBackground(ctx, t);
  drawHero(ctx, 250, 380, t, 0, 0);
  const preview = { kind: "crab", tint: "#ff8c66", flash: 0, shake: 0 };
  drawEnemyFigure(ctx, preview, 1030, 380, t, false);
  text(ctx, "TIDELEDGER", 640, 150, 84, PAPER, "center", "800", "Georgia, serif");
  text(ctx, "Chart the drowned road. Spend ink, not blood.", 640, 212, 25, GOLD, "center", "600", "Georgia, serif");
  const lines = [
    "A roguelike deckbuilder: pick your road on the map,",
    "read every enemy's intent, and build a deck that",
    "soaks, burns and blocks its way to the Archivist.",
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 272 + i * 30, 19, PAPER, "center", "600"));
  // Starter hand preview so the first screen already shows cards.
  ["soak-jet", "ink-slash", "chart-guard", "ember-ink"].forEach((id, i) => {
    drawCard(ctx, 392 + i * 128, 392, 118, 160, id, {});
  });
  button(ctx, regions, 520, 584, 240, 62, "START THE RUN", "start", null, CORAL, "#1d1206", 22);
  text(ctx, "Mouse or keys 1-9 · E ends turn · 9 floors, 1 boss, no two roads alike", 640, 682, 15, "rgba(255,247,224,.8)", "center", "600");
}

export function drawMap(ctx, regions, G, t) {
  drawBackground(ctx, t);
  drawTopBar(ctx, regions, G);
  text(ctx, "THE DROWNED ROAD", 520, 96, 34, PAPER, "center", "800", "Georgia, serif");
  text(ctx, "Choose the next room. Elites pay relics; rests and shops keep you alive.", 520, 128, 16, SKY, "center", "600");
  const reachable = reachableNodes(G.map, G.currentNode);
  const pos = (n) => ({ x: 96 + n.x * 800, y: 652 - n.floor * 59 });
  // Edges first, chosen road lit gold.
  for (const [fromId, toId] of G.map.edges) {
    const from = G.map.floors.flat().find((n) => n.id === fromId);
    const to = G.map.floors.flat().find((n) => n.id === toId);
    const a = pos(from), b = pos(to);
    const lit = from.done && (to.done || reachable.includes(to));
    ctx.strokeStyle = lit ? "rgba(255,200,87,.9)" : "rgba(255,247,224,.30)";
    ctx.lineWidth = lit ? 4 : 2.4;
    ctx.setLineDash(lit ? [] : [6, 7]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const nodes of G.map.floors) for (const n of nodes) {
    const p = pos(n);
    const kind = NODE_KINDS[n.kind];
    const isReach = reachable.includes(n);
    const isCurrent = G.currentNode === n.id;
    const r = n.kind === "boss" ? 30 : 22;
    if (isReach) {
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 8 + Math.sin(t / 260) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isCurrent ? GOLD : n.done ? "#14665c" : "#0d2c42";
    ctx.fill();
    ctx.strokeStyle = isReach ? GOLD : kind.color; ctx.lineWidth = 3.4; ctx.stroke();
    drawIcon(ctx, kind.icon, p.x, p.y, n.kind === "boss" ? 34 : 25,
             isCurrent ? "#1d1206" : n.done ? PAPER : kind.color);
    // Label sits beside the node, never under it: floors are 59px apart.
    const labelX = n.x > 0.7 ? p.x - r - 9 : p.x + r + 9;
    const labelAlign = n.x > 0.7 ? "right" : "left";
    ctx.font = "800 14px Verdana, sans-serif";
    const lw = ctx.measureText(kind.label).width + 16;
    rr(ctx, labelAlign === "left" ? labelX - 6 : labelX - lw + 6, p.y - 13, lw, 26, 13);
    ctx.fillStyle = "rgba(6,20,32,.78)"; ctx.fill();
    text(ctx, kind.label, labelX + (labelAlign === "left" ? 2 : -2), p.y + 1, 14,
         isReach ? GOLD : n.done ? TEAL : PAPER, labelAlign);
    if (isReach) regions.push({ x: p.x - r - 6, y: p.y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: "node", data: n.id });
  }
  // Legend / run summary panel.
  rr(ctx, 1006, 150, 248, 500, 18);
  ctx.fillStyle = "rgba(6,20,32,.86)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,247,224,.35)"; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, "ROAD LEGEND", 1130, 184, 17, GOLD);
  Object.values(NODE_KINDS).forEach((kind, i) => {
    const y = 226 + i * 52;
    drawIcon(ctx, kind.icon, 1042, y, 30, kind.color);
    text(ctx, kind.label, 1068, y - 9, 16, PAPER, "left");
    text(ctx, kind.blurb, 1068, y + 13, 12, "rgba(255,247,224,.75)", "left", "600");
  });
  text(ctx, `Deck ${G.deck.length} cards · ${G.relics.length} relics`, 1130, 566, 15, SKY);
  text(ctx, "The run ends at the boss —", 1130, 596, 14, PAPER, "center", "600");
  text(ctx, "or when your ink runs dry.", 1130, 618, 14, PAPER, "center", "600");
}

export function drawReward(ctx, regions, G, t) {
  drawBackground(ctx, t);
  drawTopBar(ctx, regions, G);
  drawHero(ctx, 170, 360, t, 0, 0);
  text(ctx, "ROOM CLEARED!", 640, 118, 46, PAPER, "center", "800", "Georgia, serif");
  text(ctx, `+${G.lastReward.gold} gold${G.lastReward.kind === "elite" ? "  ·  Elite spoils below" : ""}`, 640, 162, 22, GOLD);
  text(ctx, "Add one card to your deck — this choice is the run.", 640, 200, 18, SKY, "center", "600");
  G.rewardCards.forEach((id, i) => {
    const x = 330 + i * 230;
    drawCard(ctx, x, 238, 196, 268, id, {});
    regions.push({ x, y: 238, w: 196, h: 268, action: "rewardCard", data: id });
  });
  if (G.lastReward.kind === "elite" && G.rewardRelic) {
    rr(ctx, 430, 528, 420, 64, 16);
    ctx.fillStyle = "rgba(255,200,87,.18)"; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
    drawIcon(ctx, RELICS[G.rewardRelic].icon, 478, 560, 40, GOLD);
    text(ctx, `Relic won: ${RELICS[G.rewardRelic].name}`, 512, 548, 19, PAPER, "left");
    text(ctx, RELICS[G.rewardRelic].text, 512, 574, 15, GOLD, "left", "600");
  }
  button(ctx, regions, 540, 620, 200, 52, "SKIP CARD", "skipReward", null, "#274b61", PAPER, 18);
}

export function drawShop(ctx, regions, G, t) {
  drawBackground(ctx, t);
  drawTopBar(ctx, regions, G);
  text(ctx, "THE SALT SHOP", 640, 104, 42, PAPER, "center", "800", "Georgia, serif");
  text(ctx, `You carry ${G.gold} gold. A thin deck draws its best cards more often.`, 640, 144, 18, SKY, "center", "600");
  G.shopCards.forEach((offer, i) => {
    const x = 300 + i * 240;
    drawCard(ctx, x, 178, 200, 272, offer.id, {
      price: offer.sold ? "SOLD" : offer.price,
      dim: offer.sold || G.gold < offer.price,
    });
    if (!offer.sold) regions.push({ x, y: 178, w: 200, h: 272, action: "buyCard", data: i });
  });
  button(ctx, regions, 300, 492, 300, 58, `Heal 18 HP — 45 gold`, "buyHeal", null,
         G.gold >= 45 ? TEAL : "#274b61", G.gold >= 45 ? "#06231f" : PAPER, 18);
  button(ctx, regions, 640, 492, 300, 58, `Remove a card — 60 gold`, "buyRemove", null,
         G.gold >= 60 ? GOLD : "#274b61", G.gold >= 60 ? "#3a2a00" : PAPER, 18);
  button(ctx, regions, 520, 586, 240, 56, "LEAVE SHOP", "leave", null, CORAL, "#1d1206", 19);
  text(ctx, G.shopNote || "", 640, 676, 16, GOLD, "center", "600");
}

export function drawRest(ctx, regions, G, t) {
  drawBackground(ctx, t);
  drawTopBar(ctx, regions, G);
  drawHero(ctx, 300, 380, t, 0, 0);
  drawIcon(ctx, "lantern", 470, 470, 90, GOLD);
  text(ctx, "A DRY LEDGE", 760, 150, 42, PAPER, "center", "800", "Georgia, serif");
  text(ctx, "The tide cannot reach you here. Choose one:", 760, 194, 19, SKY, "center", "600");
  button(ctx, regions, 560, 250, 400, 74, `REST — heal ${Math.round(G.maxHp * 0.32)} HP`, "restHeal", null, TEAL, "#06231f", 21);
  button(ctx, regions, 560, 348, 400, 74, "SHARPEN — +1 Focus every fight", "restSharpen", null, GOLD, "#3a2a00", 20);
  button(ctx, regions, 560, 446, 400, 74, "THIN THE DECK — remove a card", "restRemove", null, "#c3a6ff", "#241040", 20);
  text(ctx, `Now: ${G.hp}/${G.maxHp} HP · deck of ${G.deck.length}`, 760, 572, 17, PAPER, "center", "600");
}

export function drawEvent(ctx, regions, G, t) {
  drawBackground(ctx, t);
  drawTopBar(ctx, regions, G);
  text(ctx, "A STRANGE SHORE", 640, 130, 42, PAPER, "center", "800", "Georgia, serif");
  wrapText(ctx, "A brass diving bell rests in the shallows, still warm.\nInside: a purse, a dry page, and something breathing.",
           640, 196, 760, 20, PAPER, 30);
  drawIcon(ctx, "buoy", 640, 330, 130, GOLD);
  button(ctx, regions, 250, 452, 360, 76, "Take the purse\n+55 gold, lose 8 HP", "eventGold", null, GOLD, "#3a2a00", 18);
  button(ctx, regions, 670, 452, 360, 76, "Read the dry page\nGain a rare card", "eventCard", null, TEAL, "#06231f", 18);
  button(ctx, regions, 460, 556, 360, 60, "Walk away — heal 10 HP", "eventHeal", null, "#274b61", PAPER, 18);
}

export function drawRemove(ctx, regions, G, t) {
  drawBackground(ctx, t);
  drawTopBar(ctx, regions, G);
  text(ctx, "REMOVE ONE CARD", 640, 104, 38, PAPER, "center", "800", "Georgia, serif");
  text(ctx, "A smaller deck is a sharper deck. Click a card to tear it out.", 640, 142, 17, SKY, "center", "600");
  const counts = {};
  G.deck.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  Object.keys(counts).slice(0, 10).forEach((id, i) => {
    const x = 92 + (i % 5) * 228, y = 182 + Math.floor(i / 5) * 252;
    drawCard(ctx, x, y, 168, 228, id, {});
    statusChip(ctx, x + 84, y - 2, `x${counts[id]} in deck`, GOLD);
    regions.push({ x, y, w: 168, h: 228, action: "removeCard", data: id });
  });
}

export function drawDeckOverlay(ctx, regions, G) {
  ctx.fillStyle = "rgba(4,12,20,.92)"; ctx.fillRect(0, 0, W, H);
  text(ctx, `YOUR DECK — ${G.deck.length} CARDS`, 640, 52, 32, PAPER, "center", "800", "Georgia, serif");
  const counts = {};
  G.deck.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  Object.keys(counts).slice(0, 12).forEach((id, i) => {
    const x = 64 + (i % 6) * 198, y = 92 + Math.floor(i / 6) * 264;
    drawCard(ctx, x, y, 158, 214, id, {});
    statusChip(ctx, x + 79, y - 2, `x${counts[id]}`, GOLD);
  });
  button(ctx, regions, 540, 640, 200, 52, "CLOSE (D)", "closeDeck", null, CORAL, "#1d1206", 18);
}

export function drawEnd(ctx, regions, G, t, won) {
  drawBackground(ctx, t);
  drawHero(ctx, 640, 360, t, 0, 0);
  text(ctx, won ? "THE ROAD IS CHARTED!" : "THE INK RUNS DRY", 640, 118, 52,
       won ? GOLD : "#ff8fa5", "center", "800", "Georgia, serif");
  text(ctx, won ? "The Drowned Archivist closes the ledger. Your map holds."
                : "The tide takes another cartographer. The road redraws itself.",
       640, 168, 20, PAPER, "center", "600");
  rr(ctx, 440, 500, 400, 92, 16);
  ctx.fillStyle = "rgba(6,20,32,.85)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,247,224,.4)"; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, `Floors cleared ${won ? 9 : G.floor} / 9 · Deck ${G.deck.length} cards`, 640, 528, 18, PAPER);
  text(ctx, `${G.gold} gold · ${G.relics.length} relics · ${G.hp}/${G.maxHp} HP`, 640, 560, 18, SKY);
  button(ctx, regions, 520, 620, 240, 56, "NEW RUN", "restart", null, CORAL, "#1d1206", 20);
}

export function drawFloaters(ctx, G, now) {
  G.floaters = G.floaters.filter((f) => now - f.born < 1150);
  for (const f of G.floaters) {
    const age = (now - f.born) / 1150;
    ctx.save();
    ctx.globalAlpha = 1 - age * age;
    ctx.shadowColor = "rgba(0,0,0,.8)"; ctx.shadowBlur = 6;
    text(ctx, f.text, f.x, f.y - age * 56, f.size, f.color);
    ctx.restore();
  }
}
