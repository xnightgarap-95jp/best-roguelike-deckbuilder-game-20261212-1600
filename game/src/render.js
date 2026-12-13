// render.js — drawing primitives: parchment cards, ink icons, the cartographer,
// and every creature on the drowned road. Legibility is the art direction:
// big costs, big intents, names you can read when the screenshot is shrunk.

import { CARDS, CARD_TYPES } from "./cards.js";

export const W = 1280, H = 720;
export const INK = "#17202a", PARCH = "#f3e5c3", GOLD = "#ffc857",
             CORAL = "#ff7a59", TEAL = "#2ec4b6", SKY = "#7bd3ea", PAPER = "#fff7e0";

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = "center", weight = "700", font = "Verdana, sans-serif") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxW, size, color, lineH = size + 5) {
  ctx.font = `600 ${size}px Verdana, sans-serif`;
  let cy = y;
  for (const para of str.split("\n")) {
    const words = para.split(" ");
    let line = "";
    for (const word of words) {
      const trial = line ? line + " " + word : word;
      if (ctx.measureText(trial).width > maxW && line) {
        text(ctx, line, x, cy, size, color, "center", "600");
        cy += lineH; line = word;
      } else line = trial;
    }
    if (line) { text(ctx, line, x, cy, size, color, "center", "600"); cy += lineH; }
  }
  return cy;
}

export function button(ctx, regions, x, y, w, h, label, action, data, fill = CORAL, fg = "#1d1206", size = 20) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 14); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2; ctx.stroke();
  const lines = label.split("\n");
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, y + h / 2 + 1 + (i - (lines.length - 1) / 2) * (size + 4), size, fg);
  });
  regions.push({ x, y, w, h, action, data });
}

export function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0d2c42"); g.addColorStop(0.55, "#10384e"); g.addColorStop(1, "#081a29");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Distant drowned towers and a low moon.
  ctx.fillStyle = "#f7ead0";
  ctx.beginPath(); ctx.arc(1090, 108, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(13,44,66,.85)";
  ctx.beginPath(); ctx.arc(1072, 96, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(6,24,38,.75)";
  const towers = [[40, 300, 70], [150, 240, 54], [980, 270, 62], [1130, 330, 80], [860, 210, 44]];
  for (const [x, top, w] of towers) {
    ctx.fillRect(x, top, w, 470 - top);
    ctx.beginPath(); ctx.moveTo(x - 6, top); ctx.lineTo(x + w / 2, top - 44); ctx.lineTo(x + w + 6, top); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,200,87,.8)";
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % 1240 + 20, y = 250 + ((i * 97) % 190);
    if (Math.sin(t / 900 + i) > -0.4) ctx.fillRect(x, y, 4, 6);
  }
  // Flooded causeway the fight stands on.
  const wg = ctx.createLinearGradient(0, 462, 0, H);
  wg.addColorStop(0, "#17506b"); wg.addColorStop(1, "#0a2438");
  ctx.fillStyle = wg; ctx.fillRect(0, 462, W, H - 462);
  ctx.strokeStyle = "rgba(123,211,234,.35)"; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    const y = 478 + i * 27;
    for (let x = 0; x <= W; x += 32) ctx.lineTo(x, y + Math.sin(x / 90 + t / 700 + i) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = "#caa06a"; ctx.fillRect(0, 456, W, 8);
  ctx.fillStyle = "#8a6a42";
  for (let x = 24; x < W; x += 96) ctx.fillRect(x, 448, 10, 16);
}

export function drawIcon(ctx, kind, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2.4, s * 0.11); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const u = s / 2;
  if (kind === "slash") {
    ctx.beginPath(); ctx.moveTo(-u * .7, u * .8); ctx.lineTo(u * .7, -u * .8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * .2, u * .9); ctx.lineTo(u * .9, -u * .2); ctx.stroke();
  } else if (kind === "shield") {
    ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * .85, -u * .55); ctx.lineTo(u * .85, u * .15);
    ctx.quadraticCurveTo(u * .85, u * .8, 0, u); ctx.quadraticCurveTo(-u * .85, u * .8, -u * .85, u * .15);
    ctx.lineTo(-u * .85, -u * .55); ctx.closePath(); ctx.fill();
  } else if (kind === "drop") {
    ctx.beginPath(); ctx.moveTo(0, -u); ctx.quadraticCurveTo(u * .9, u * .25, u * .62, u * .62);
    ctx.quadraticCurveTo(u * .3, u, 0, u); ctx.quadraticCurveTo(-u * .3, u, -u * .62, u * .62);
    ctx.quadraticCurveTo(-u * .9, u * .25, 0, -u); ctx.fill();
  } else if (kind === "flame") {
    ctx.beginPath(); ctx.moveTo(0, -u);
    ctx.quadraticCurveTo(u * .95, -u * .1, u * .7, u * .55);
    ctx.quadraticCurveTo(u * .45, u, 0, u); ctx.quadraticCurveTo(-u * .45, u, -u * .7, u * .55);
    ctx.quadraticCurveTo(-u * .95, -u * .1, 0, -u); ctx.fill();
  } else if (kind === "wave") {
    for (const dy of [-u * .45, u * .1, u * .65]) {
      ctx.beginPath();
      for (let px = -u; px <= u; px += 4) ctx.lineTo(px, dy + Math.sin(px / u * 2.4) * u * .22);
      ctx.stroke();
    }
  } else if (kind === "arrows") {
    for (const dy of [-u * .45, u * .45]) {
      ctx.beginPath(); ctx.moveTo(-u, dy); ctx.lineTo(u * .55, dy);
      ctx.lineTo(u * .1, dy - u * .4); ctx.moveTo(u * .55, dy); ctx.lineTo(u * .1, dy + u * .4); ctx.stroke();
    }
  } else if (kind === "lantern") {
    rr(ctx, -u * .55, -u * .7, u * 1.1, u * 1.5, 5); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, u * .05, u * .34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-u * .55, -u * .7); ctx.lineTo(0, -u); ctx.lineTo(u * .55, -u * .7); ctx.stroke();
  } else if (kind === "wind") {
    for (const [dy, len] of [[-u * .55, .8], [0, 1], [u * .55, .65]]) {
      ctx.beginPath(); ctx.moveTo(-u, dy); ctx.lineTo(u * len, dy);
      ctx.quadraticCurveTo(u * (len + .35), dy, u * len, dy - u * .38); ctx.stroke();
    }
  } else if (kind === "compass") {
    ctx.beginPath(); ctx.arc(0, 0, u * .92, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -u * .8); ctx.lineTo(u * .28, 0); ctx.lineTo(0, u * .8);
    ctx.lineTo(-u * .28, 0); ctx.closePath(); ctx.fill();
  } else if (kind === "harpoon") {
    ctx.beginPath(); ctx.moveTo(-u * .8, u * .8); ctx.lineTo(u * .55, -u * .55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(u * .55, -u * .95); ctx.lineTo(u * .95, -u * .55); ctx.lineTo(u * .35, -u * .35);
    ctx.closePath(); ctx.fill();
  } else if (kind === "anchor") {
    ctx.beginPath(); ctx.arc(0, -u * .72, u * .26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -u * .46); ctx.lineTo(0, u * .85);
    ctx.moveTo(-u * .6, -u * .15); ctx.lineTo(u * .6, -u * .15);
    ctx.moveTo(-u * .9, u * .25); ctx.quadraticCurveTo(-u * .85, u * .95, 0, u * .9);
    ctx.quadraticCurveTo(u * .85, u * .95, u * .9, u * .25); ctx.stroke();
  } else if (kind === "storm") {
    for (const dx of [-u * .55, 0, u * .55]) {
      ctx.beginPath(); ctx.moveTo(dx, -u); ctx.lineTo(dx - u * .3, u * .1);
      ctx.lineTo(dx + u * .12, u * .1); ctx.lineTo(dx - u * .25, u); ctx.stroke();
    }
  } else if (kind === "quill") {
    ctx.beginPath(); ctx.moveTo(-u * .7, u * .85);
    ctx.quadraticCurveTo(-u * .75, -u * .6, u * .75, -u * .9);
    ctx.quadraticCurveTo(u * .7, u * .45, -u * .7, u * .85); ctx.fill();
    ctx.strokeStyle = "rgba(23,32,42,.65)";
    ctx.beginPath(); ctx.moveTo(-u * .7, u * .85); ctx.lineTo(u * .6, -u * .75); ctx.stroke();
  } else if (kind === "buoy") {
    ctx.beginPath(); ctx.arc(0, u * .15, u * .78, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * .78, u * .15); ctx.lineTo(u * .78, u * .15); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -u * .72, u * .2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "sail") {
    ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(0, u * .75); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -u); ctx.quadraticCurveTo(u * .95, -u * .1, 0, u * .55); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-u * .85, u * .85); ctx.quadraticCurveTo(0, u * .55, u * .85, u * .85); ctx.stroke();
  } else if (kind === "page") {
    rr(ctx, -u * .65, -u * .9, u * 1.3, u * 1.8, 4); ctx.stroke();
    for (const dy of [-u * .45, -u * .05, u * .35]) {
      ctx.beginPath(); ctx.moveTo(-u * .42, dy); ctx.lineTo(u * .42, dy); ctx.stroke();
    }
  } else {
    ctx.beginPath(); ctx.arc(0, 0, u * .7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// One card, drawn the same everywhere it appears: hand, reward, shop, deck.
// opts: {dim, selected, playable, price}
export function drawCard(ctx, x, y, w, h, id, opts = {}) {
  const card = CARDS[id];
  const accent = CARD_TYPES[card.type];
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.55;
  ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  rr(ctx, x, y, w, h, 13); ctx.fillStyle = PARCH; ctx.fill();
  ctx.shadowColor = "transparent";
  rr(ctx, x, y, w, h, 13);
  ctx.strokeStyle = opts.selected ? GOLD : "#7a5c33";
  ctx.lineWidth = opts.selected ? 5 : 2.5; ctx.stroke();
  // Type ribbon + art window.
  rr(ctx, x + 7, y + 7, w - 14, h * 0.36, 9);
  const ag = ctx.createLinearGradient(x, y, x, y + h * 0.40);
  ag.addColorStop(0, "#1b4a63"); ag.addColorStop(1, "#0d2c42");
  ctx.fillStyle = ag; ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  rr(ctx, x + 7, y + 7, w - 14, h * 0.36, 9); ctx.clip();
  ctx.strokeStyle = "rgba(123,211,234,.30)"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const wy = y + h * 0.27 + i * 11;
    for (let px = x; px <= x + w; px += 8) ctx.lineTo(px, wy + Math.sin(px / 26 + i) * 3);
    ctx.stroke();
  }
  drawIcon(ctx, card.icon, x + w / 2, y + h * 0.21, Math.min(60, w * 0.42), accent);
  ctx.restore();
  // Cost orb.
  ctx.beginPath(); ctx.arc(x + 24, y + 24, 19, 0, Math.PI * 2);
  ctx.fillStyle = opts.playable === false ? "#8b8b8b" : GOLD; ctx.fill();
  ctx.strokeStyle = "#7a5c00"; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, String(card.cost), x + 24, y + 25, 23, "#3a2a00");
  // Name, type, rules text.
  const nameSize = card.name.length > 13 ? 15.5 : 17.5;
  text(ctx, card.name, x + w / 2, y + h * 0.425, nameSize, INK, "center", "800", "Georgia, serif");
  rr(ctx, x + w / 2 - 44, y + h * 0.482, 88, 19, 9);
  ctx.fillStyle = accent; ctx.fill();
  text(ctx, card.type.toUpperCase(), x + w / 2, y + h * 0.482 + 10, 11.5, "#17202a");
  wrapText(ctx, card.text, x + w / 2, y + h * 0.585, w - 20, 14.5, "#33302a", 19);
  if (opts.price !== undefined) {
    rr(ctx, x + w / 2 - 52, y + h - 34, 104, 27, 13);
    ctx.fillStyle = "#17202a"; ctx.fill();
    text(ctx, opts.price + " gold", x + w / 2, y + h - 20, 16, GOLD);
  }
  ctx.restore();
}

export function hpBar(ctx, x, y, w, hp, maxHp, block) {
  rr(ctx, x, y, w, 24, 12); ctx.fillStyle = "rgba(8,18,28,.85)"; ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, x + 3, y + 3, (w - 6) * frac, 18, 9);
    ctx.fillStyle = frac > 0.35 ? "#e5484d" : "#ff2e4d"; ctx.fill();
  }
  text(ctx, `${hp} / ${maxHp} HP`, x + w / 2, y + 13, 15, "#ffffff");
  if (block > 0) {
    ctx.beginPath(); ctx.arc(x - 4, y + 12, 17, 0, Math.PI * 2);
    ctx.fillStyle = SKY; ctx.fill(); ctx.strokeStyle = "#0d2c42"; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(block), x - 4, y + 13, 16, "#0d2c42");
  }
}

export function statusChip(ctx, x, y, label, color) {
  ctx.font = "800 13.5px Verdana, sans-serif";
  const w = ctx.measureText(label).width + 20;
  rr(ctx, x - w / 2, y - 13, w, 26, 13);
  ctx.fillStyle = "rgba(8,18,28,.88)"; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, label, x, y + 1, 13.5, color);
  return w;
}

export function drawHero(ctx, x, y, t, flash, shake) {
  const bob = Math.sin(t / 480) * 4;
  const sx = shake > 0 ? Math.sin(t / 22) * 7 * shake : 0;
  ctx.save(); ctx.translate(x + sx, y + bob);
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 128 - bob, 74, 15, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  const cloak = ctx.createLinearGradient(0, -90, 0, 130);
  cloak.addColorStop(0, flash > 0.4 ? "#ff8c66" : "#1f7a8c");
  cloak.addColorStop(1, "#0f4258");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.quadraticCurveTo(58, -70, 64, 30);
  ctx.quadraticCurveTo(66, 92, 84, 126);
  ctx.quadraticCurveTo(30, 108, 0, 124);
  ctx.quadraticCurveTo(-34, 108, -84, 126);
  ctx.quadraticCurveTo(-66, 92, -62, 28);
  ctx.quadraticCurveTo(-56, -72, 0, -96);
  ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-40, 96); ctx.quadraticCurveTo(0, 82, 42, 96); ctx.stroke();
  // Sash + chart scroll on the back.
  ctx.strokeStyle = CORAL; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-38, -34); ctx.lineTo(36, 34); ctx.stroke();
  ctx.save(); ctx.translate(-52, -38); ctx.rotate(0.5);
  rr(ctx, -13, -52, 26, 104, 12); ctx.fillStyle = PARCH; ctx.fill();
  ctx.strokeStyle = "#7a5c33"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  // Head, wide cartographer's hat, face in shadow with lit eyes.
  ctx.fillStyle = "#e8b98a";
  ctx.beginPath(); ctx.arc(0, -104, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a5a2b";
  ctx.beginPath(); ctx.ellipse(0, -122, 62, 15, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-34, -122); ctx.quadraticCurveTo(0, -172, 34, -122); ctx.closePath(); ctx.fill();
  ctx.fillStyle = TEAL; ctx.fillRect(-35, -130, 70, 9);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(-10, -102, 3.4, 0, Math.PI * 2); ctx.arc(11, -102, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(1, -90, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Lantern arm (right) with a warm glow, quill blade (left).
  const glow = ctx.createRadialGradient(76, -6, 4, 76, -6, 62);
  glow.addColorStop(0, "rgba(255,200,87,.75)"); glow.addColorStop(1, "rgba(255,200,87,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(76, -6, 62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#0f4258"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(38, -52); ctx.quadraticCurveTo(72, -40, 76, -18); ctx.stroke();
  drawIcon(ctx, "lantern", 76, 4, 44, GOLD);
  ctx.strokeStyle = "#0f4258";
  ctx.beginPath(); ctx.moveTo(-38, -52); ctx.quadraticCurveTo(-74, -34, -84, -62); ctx.stroke();
  drawIcon(ctx, "quill", -92, -84, 58, PAPER);
  ctx.restore();
}

export function drawEnemyFigure(ctx, e, x, y, t, big = false) {
  const s = big ? 1.12 : 1;
  const bob = Math.sin(t / 520 + x) * 5;
  const sx = e.shake > 0 ? Math.sin(t / 20) * 8 * e.shake : 0;
  ctx.save(); ctx.translate(x + sx, y + bob); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 122 - bob, 78, 15, 0, 0, Math.PI * 2); ctx.fill();
  const body = e.flash > 0.4 ? "#ffffff" : e.tint;
  const dark = "rgba(10,26,40,.55)";
  ctx.lineCap = "round"; ctx.lineJoin = "round";

  if (e.kind === "crab") {
    ctx.strokeStyle = body; ctx.lineWidth = 11;
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(side * 52, 42 + i * 22);
      ctx.quadraticCurveTo(side * 104, 30 + i * 30, side * 112, 92 + i * 16); ctx.stroke();
    }
    for (const side of [-1, 1]) { // claws
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(side * 88, -38, 34, 26, side * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0d2c42";
      ctx.beginPath(); ctx.moveTo(side * 96, -62); ctx.lineTo(side * 128, -84); ctx.lineTo(side * 112, -40); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 22, 76, 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    for (const dx of [-44, -16, 16, 44]) { ctx.beginPath(); ctx.arc(dx, 6, 17, Math.PI, 0); ctx.stroke(); }
    ctx.strokeStyle = body; ctx.lineWidth = 7;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * 20, -30); ctx.lineTo(side * 26, -66); ctx.stroke(); }
    ctx.fillStyle = "#fff";
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 27, -72, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = INK;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 24, -70, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 38, 22, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  } else if (e.kind === "moth") {
    const flap = Math.sin(t / 130) * 0.35;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 16, -18); ctx.rotate(side * (0.55 + flap));
      ctx.fillStyle = "rgba(255,209,102,.88)";
      ctx.beginPath(); ctx.ellipse(side * 62, 0, 66, 34, side * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(224,122,95,.85)";
      ctx.beginPath(); ctx.ellipse(side * 78, 8, 26, 17, side * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 26, 34, 66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    for (const dy of [2, 30, 58]) { ctx.beginPath(); ctx.moveTo(-30, dy); ctx.quadraticCurveTo(0, dy + 12, 30, dy); ctx.stroke(); }
    const glow = ctx.createRadialGradient(0, -52, 4, 0, -52, 58);
    glow.addColorStop(0, "rgba(255,220,130,.95)"); glow.addColorStop(1, "rgba(255,220,130,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -52, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6b4a2b"; ctx.beginPath(); ctx.arc(0, -52, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = GOLD;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 11, -56, 6.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "#6b4a2b"; ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 10, -76);
      ctx.quadraticCurveTo(side * 40, -108, side * 58, -96); ctx.stroke();
    }
  } else if (e.kind === "eel") {
    ctx.strokeStyle = body; ctx.lineWidth = 40;
    ctx.beginPath(); ctx.moveTo(-64, 104);
    ctx.bezierCurveTo(-90, 20, 58, 62, 34, -18);
    ctx.bezierCurveTo(20, -64, -28, -58, -8, -96); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-70, 96);
    ctx.bezierCurveTo(-92, 26, 44, 56, 24, -16); ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(-2, -98, 36, 27, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-14, -106, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-17, -105, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-34 + i * 13, -84); ctx.lineTo(-28 + i * 13, -70); ctx.lineTo(-22 + i * 13, -84); ctx.fill();
    }
    drawIcon(ctx, "quill", 58, -70, 46, PAPER);
    rr(ctx, 30, 30, 62, 46, 6); ctx.fillStyle = PARCH; ctx.fill();
    ctx.strokeStyle = "#7a5c33"; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    for (const dy of [42, 55, 68]) { ctx.beginPath(); ctx.moveTo(38, dy); ctx.lineTo(84, dy); ctx.stroke(); }
  } else if (e.kind === "jelly") {
    ctx.strokeStyle = "rgba(195,166,255,.85)"; ctx.lineWidth = 8;
    for (let i = 0; i < 6; i++) {
      const dx = -58 + i * 23;
      ctx.beginPath(); ctx.moveTo(dx, 26);
      ctx.bezierCurveTo(dx - 16, 66, dx + 16, 88, dx - 6, 122 + Math.sin(t / 300 + i) * 7); ctx.stroke();
    }
    const dome = ctx.createLinearGradient(0, -104, 0, 34);
    dome.addColorStop(0, "rgba(226,208,255,.96)"); dome.addColorStop(1, "rgba(150,110,230,.82)");
    ctx.fillStyle = e.flash > 0.4 ? "#fff" : dome;
    ctx.beginPath(); ctx.arc(0, 28, 74, Math.PI, 0);
    ctx.quadraticCurveTo(48, 44, 24, 30); ctx.quadraticCurveTo(0, 46, -24, 30);
    ctx.quadraticCurveTo(-48, 44, -74, 28); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.beginPath(); ctx.ellipse(-30, -52, 20, 34, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 24, -22, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -2, 15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    drawIcon(ctx, "flame", 0, -78, 34, CORAL);
  } else if (e.kind === "brute") {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-72, 118); ctx.quadraticCurveTo(-88, 10, -52, -52);
    ctx.quadraticCurveTo(0, -96, 52, -52); ctx.quadraticCurveTo(88, 10, 72, 118);
    ctx.quadraticCurveTo(0, 96, -72, 118); ctx.fill();
    ctx.fillStyle = "rgba(255,247,224,.85)";
    for (const [cx, cy, r] of [[-46, -30, 17], [30, -58, 21], [54, 6, 15], [-20, 30, 13], [8, -12, 11], [-58, 44, 12]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(122,92,51,.8)";
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,247,224,.85)";
    }
    ctx.strokeStyle = body; ctx.lineWidth = 26;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 62, -6);
      ctx.quadraticCurveTo(side * 112, 34, side * 104, 96); ctx.stroke();
    }
    ctx.fillStyle = "#fff";
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 22, -34, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = INK;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 19, -32, 5.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-38, -54); ctx.lineTo(-8, -44); ctx.moveTo(38, -54); ctx.lineTo(8, -44); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 16, 26, 1.12 * Math.PI, 1.88 * Math.PI); ctx.stroke();
  } else { // archivist — a drowned librarian in a flooded robe, ledger chained open
    const robe = ctx.createLinearGradient(0, -120, 0, 130);
    robe.addColorStop(0, e.flash > 0.4 ? "#fff" : "#2a6f8e"); robe.addColorStop(1, "#123a52");
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.quadraticCurveTo(66, -88, 74, 20); ctx.quadraticCurveTo(78, 92, 96, 126);
    ctx.quadraticCurveTo(34, 104, 0, 122); ctx.quadraticCurveTo(-34, 104, -96, 126);
    ctx.quadraticCurveTo(-78, 92, -74, 20); ctx.quadraticCurveTo(-66, -88, 0, -118);
    ctx.fill();
    ctx.strokeStyle = "rgba(123,211,234,.5)"; ctx.lineWidth = 3;
    for (const dx of [-44, -18, 18, 44]) {
      ctx.beginPath(); ctx.moveTo(dx, -40);
      ctx.quadraticCurveTo(dx + Math.sin(t / 400 + dx) * 8, 40, dx * 1.25, 112); ctx.stroke();
    }
    // Open ledger held wide.
    ctx.save(); ctx.translate(0, 6);
    ctx.fillStyle = PARCH;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(-58, -52, -88, -30);
    ctx.lineTo(-84, 42); ctx.quadraticCurveTo(-42, 24, 0, 40); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(58, -52, 88, -30);
    ctx.lineTo(84, 42); ctx.quadraticCurveTo(42, 24, 0, 40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#7a5c33"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 40); ctx.stroke();
    ctx.strokeStyle = "rgba(23,32,42,.75)"; ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const y = -18 + i * 14;
      ctx.beginPath(); ctx.moveTo(-72, y); ctx.quadraticCurveTo(-38, y - 7, -10, y + 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, y + 3); ctx.quadraticCurveTo(38, y - 7, 72, y); ctx.stroke();
    }
    ctx.restore();
    // Hood, pale face, glowing eyes, crown of keys.
    ctx.fillStyle = "#0f4258";
    ctx.beginPath(); ctx.arc(0, -104, 46, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(40, -58, 0, -66); ctx.quadraticCurveTo(-40, -58, -46, -104); ctx.fill();
    ctx.fillStyle = "#d9e8e2";
    ctx.beginPath(); ctx.ellipse(0, -96, 27, 33, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = SKY;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 11, -100, 4.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "#4a6a72"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -76, 10, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
    for (const dx of [-30, -15, 0, 15, 30]) {
      ctx.beginPath(); ctx.moveTo(dx, -132); ctx.lineTo(dx, -144); ctx.stroke();
      ctx.beginPath(); ctx.arc(dx, -150, 5.5, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}
