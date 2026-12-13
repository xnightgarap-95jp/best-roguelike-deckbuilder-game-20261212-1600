// Canvas rendering for every screen. Draws the flooded archive, the
// cartographer, each enemy kind, legible cards and intent telegraphs, and
// registers clickable hitboxes (hits) that input.js dispatches on.
import { FONT, H, PAL, W } from './config.js';
import { CARDS, RELICS } from './data.js';
import { intentDamage, intentOf } from './combat.js';
import { reachable } from './state.js';

export const hits = [];
const hit = (x, y, w, h, id, data = null) => hits.push({ x, y, w, h, id, data });

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
function text(g, s, x, y, font = FONT.body, color = PAL.text, align = 'left') {
  g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
function wrap(g, s, x, y, maxW, lineH, font, color) {
  g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = s.split(' ');
  let line = ''; let yy = y;
  for (const word of words) {
    if (g.measureText(`${line} ${word}`).width > maxW && line) {
      g.fillText(line, x, yy); yy += lineH; line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) g.fillText(line, x, yy);
  return yy;
}

// ---------- backdrop: drowned archive arches, shelves, rising bubbles ----------
function backdrop(g, t, dim = 0) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0d2438'); grad.addColorStop(0.55, '#123a52'); grad.addColorStop(1, '#0a2e3d');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // light shafts
  g.save(); g.globalAlpha = 0.07; g.fillStyle = '#bfe8dd';
  for (const x of [220, 560, 940]) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 90, 0); g.lineTo(x + 230, H); g.lineTo(x - 60, H); g.fill();
  }
  g.restore();
  // arches + book spines
  for (let i = 0; i < 6; i++) {
    const x = 30 + i * 212;
    g.strokeStyle = 'rgba(127,196,201,0.28)'; g.lineWidth = 10;
    g.beginPath(); g.arc(x + 86, 210, 86, Math.PI, 0); g.lineTo(x + 172, 560); g.moveTo(x, 210); g.lineTo(x, 560); g.stroke();
    for (let s = 0; s < 3; s++) {
      const sy = 300 + s * 86;
      g.fillStyle = 'rgba(11,22,34,0.55)'; g.fillRect(x + 14, sy + 44, 144, 8);
      for (let b = 0; b < 9; b++) {
        const bw = 11 + ((i * 7 + s * 3 + b * 5) % 6);
        g.fillStyle = ['#5c4a8a', '#8e3b34', '#2e6b6b', '#a87c2a', '#33506e'][(i + s + b) % 5];
        g.globalAlpha = 0.5;
        g.fillRect(x + 18 + b * 15, sy + 44 - 34 - ((b * 13) % 9), bw, 34 + ((b * 13) % 9));
        g.globalAlpha = 1;
      }
    }
  }
  // water floor + bubbles
  g.fillStyle = 'rgba(29,122,122,0.35)'; g.fillRect(0, 466, W, H - 466);
  g.strokeStyle = 'rgba(191,232,221,0.5)'; g.lineWidth = 2;
  g.beginPath();
  for (let x = 0; x <= W; x += 16) g.lineTo(x, 466 + Math.sin(x / 60 + t * 1.6) * 3);
  g.stroke();
  g.fillStyle = 'rgba(191,232,221,0.55)';
  for (let i = 0; i < 26; i++) {
    const bx = (i * 173) % W;
    const by = H - ((t * (14 + (i % 5) * 6) + i * 97) % (H - 80));
    g.beginPath(); g.arc(bx, by, 2 + (i % 3), 0, 7); g.fill();
  }
  if (dim) { g.fillStyle = `rgba(5,12,20,${dim})`; g.fillRect(0, 0, W, H); }
}

// ---------- glyphs: one small vector mark per card/relic ----------
function glyph(g, name, cx, cy, s, color) {
  g.save(); g.translate(cx, cy); g.strokeStyle = color; g.fillStyle = color;
  g.lineWidth = Math.max(2, s / 9); g.lineCap = 'round'; g.lineJoin = 'round';
  const u = s / 2;
  switch (name) {
    case 'flame': case 'flare': case 'kiln':
      g.beginPath(); g.moveTo(0, -u); g.quadraticCurveTo(u * 0.8, -u * 0.1, u * 0.45, u * 0.6);
      g.quadraticCurveTo(u * 0.2, u, 0, u); g.quadraticCurveTo(-u * 0.7, u * 0.7, -u * 0.45, 0);
      g.quadraticCurveTo(-u * 0.3, -u * 0.5, 0, -u); g.fill(); break;
    case 'shield': case 'shell': case 'coat':
      g.beginPath(); g.moveTo(0, -u); g.lineTo(u * 0.8, -u * 0.6); g.lineTo(u * 0.8, u * 0.2);
      g.quadraticCurveTo(u * 0.8, u * 0.8, 0, u); g.quadraticCurveTo(-u * 0.8, u * 0.8, -u * 0.8, u * 0.2);
      g.lineTo(-u * 0.8, -u * 0.6); g.closePath(); g.fill(); break;
    case 'wave': case 'swirl': case 'vortex': case 'wind':
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        for (let x = -u; x <= u; x += 4) g.lineTo(x, i * u * 0.45 + Math.sin(x / u * 3 + i) * u * 0.18);
        g.stroke();
      } break;
    case 'harpoon': case 'hook': case 'pen':
      g.beginPath(); g.moveTo(-u * 0.7, u); g.lineTo(u * 0.55, -u * 0.55);
      g.moveTo(u * 0.55, -u); g.lineTo(u * 0.55, -u * 0.3); g.lineTo(u, -u * 0.55); g.stroke(); break;
    case 'book': case 'note': case 'chart': case 'bookmark': case 'erase':
      rr(g, -u * 0.75, -u, u * 1.5, u * 2, 4); g.fill();
      g.strokeStyle = 'rgba(11,22,34,0.7)';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-u * 0.45, -u * 0.4 + i * u * 0.45); g.lineTo(u * 0.45, -u * 0.4 + i * u * 0.45); g.stroke(); }
      break;
    case 'moon':
      g.beginPath(); g.arc(0, 0, u * 0.85, 0, 7); g.fill();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.arc(u * 0.45, -u * 0.3, u * 0.7, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over'; break;
    case 'coin': case 'compass': case 'wheel':
      g.beginPath(); g.arc(0, 0, u * 0.85, 0, 7); g.stroke();
      g.beginPath(); g.arc(0, 0, u * 0.3, 0, 7); g.fill();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.4;
        g.beginPath(); g.moveTo(Math.cos(a) * u * 0.3, Math.sin(a) * u * 0.3);
        g.lineTo(Math.cos(a) * u * 0.85, Math.sin(a) * u * 0.85); g.stroke();
      } break;
    case 'hammer': case 'blast':
      g.save(); g.rotate(-0.6); g.fillRect(-u * 0.8, -u, u * 1.6, u * 0.65);
      g.fillRect(-u * 0.14, -u * 0.35, u * 0.28, u * 1.35); g.restore(); break;
    case 'ink':
      g.beginPath(); g.arc(0, u * 0.35, u * 0.6, 0, 7); g.fill();
      g.beginPath(); g.moveTo(0, -u); g.quadraticCurveTo(u * 0.4, -u * 0.2, u * 0.25, u * 0.1);
      g.lineTo(-u * 0.25, u * 0.1); g.quadraticCurveTo(-u * 0.4, -u * 0.2, 0, -u); g.fill(); break;
    case 'anchor':
      g.beginPath(); g.arc(0, -u * 0.7, u * 0.28, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(0, -u * 0.42); g.lineTo(0, u * 0.8);
      g.moveTo(-u * 0.7, u * 0.25); g.quadraticCurveTo(-u * 0.7, u, 0, u);
      g.quadraticCurveTo(u * 0.7, u, u * 0.7, u * 0.25); g.stroke(); break;
    case 'gate': case 'bellows': case 'ration':
      rr(g, -u * 0.8, -u * 0.7, u * 1.6, u * 1.4, 5); g.stroke();
      g.beginPath(); g.moveTo(0, -u * 0.7); g.lineTo(0, u * 0.7); g.stroke(); break;
    case 'check':
      g.lineWidth = Math.max(3, s / 6);
      g.beginPath(); g.moveTo(-u * 0.75, 0); g.lineTo(-u * 0.2, u * 0.6); g.lineTo(u * 0.8, -u * 0.65); g.stroke(); break;
    default:
      g.beginPath(); g.arc(0, 0, u * 0.7, 0, 7); g.fill();
  }
  g.restore();
}

// ---------- cards ----------
const TYPE_TINT = { attack: PAL.cardAttack, skill: PAL.cardSkill, power: PAL.cardPower };
const RARITY_EDGE = { starter: '#8fa5ad', common: '#cfd8dc', uncommon: '#5fc4c9', rare: PAL.gold };

export function drawCard(g, x, y, w, h, def, opts = {}) {
  const { dimmed = false, selected = false, hover = false } = opts;
  g.save();
  if (selected || hover) { g.shadowColor = 'rgba(232,179,75,0.85)'; g.shadowBlur = 22; }
  rr(g, x, y, w, h, 12);
  g.fillStyle = dimmed ? '#6b7a80' : PAL.paper; g.fill();
  g.shadowBlur = 0;
  g.lineWidth = selected ? 4 : 3; g.strokeStyle = selected ? PAL.gold : RARITY_EDGE[def.rarity]; g.stroke();
  // art window
  const ah = h * 0.33;
  const grad = g.createLinearGradient(x, y, x, y + ah + 26);
  grad.addColorStop(0, TYPE_TINT[def.type]); grad.addColorStop(1, '#10263a');
  rr(g, x + 7, y + 7, w - 14, ah, 8); g.fillStyle = grad; g.fill();
  glyph(g, def.glyph, x + w / 2, y + 7 + ah / 2, ah * 0.72, '#f3e5c3');
  // name + type banner
  text(g, def.name, x + w / 2, y + ah + 24, w < 140 ? FONT.small : FONT.cardName, PAL.dark, 'center');
  rr(g, x + w / 2 - 42, y + ah + 36, 84, 19, 9);
  g.fillStyle = TYPE_TINT[def.type]; g.fill();
  text(g, def.type.toUpperCase(), x + w / 2, y + ah + 46, FONT.tiny, '#fff', 'center');
  wrap(g, def.text, x + w / 2, y + ah + 70, w - 20, 16, FONT.cardText, '#33424f');
  // cost orb
  g.beginPath(); g.arc(x + 17, y + 17, 16, 0, 7);
  g.fillStyle = PAL.teal; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAL.foam; g.stroke();
  text(g, String(def.cost), x + 17, y + 18, FONT.num, '#fff', 'center');
  if (dimmed) { rr(g, x, y, w, h, 12); g.fillStyle = 'rgba(20,30,40,0.45)'; g.fill(); }
  g.restore();
}

// ---------- actors ----------
function drawPlayer(g, x, y, t, run) {
  const bob = Math.sin(t * 2) * 3;
  g.save(); g.translate(x, y + bob);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath(); g.ellipse(0, 8 - bob, 52, 11, 0, 0, 7); g.fill();
  // oilskin coat
  g.fillStyle = '#b7792e';
  g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(-36, -86, -14, -108);
  g.lineTo(16, -108); g.quadraticCurveTo(36, -80, 30, 0); g.closePath(); g.fill();
  g.fillStyle = '#8e5a1f'; g.fillRect(-30, -34, 60, 9);
  // head + sou'wester hat
  g.fillStyle = '#e8b98d'; g.beginPath(); g.arc(2, -122, 17, 0, 7); g.fill();
  g.fillStyle = '#33506e';
  g.beginPath(); g.ellipse(2, -134, 30, 8, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(2, -136, 18, Math.PI, 0); g.fill();
  // scarf + satchel of charts
  g.fillStyle = PAL.teal; g.fillRect(-13, -108, 30, 12);
  g.fillStyle = '#5c4a2e'; rr(g, -44, -66, 26, 32, 5); g.fill();
  g.fillStyle = PAL.paper; g.fillRect(-40, -78, 7, 16); g.fillRect(-30, -74, 7, 13);
  // arm holding lantern
  g.strokeStyle = '#b7792e'; g.lineWidth = 13; g.lineCap = 'round';
  g.beginPath(); g.moveTo(24, -92); g.lineTo(52, -62); g.stroke();
  const flick = 0.85 + Math.sin(t * 9) * 0.15;
  const glow = g.createRadialGradient(58, -46, 2, 58, -46, 62 * flick);
  glow.addColorStop(0, 'rgba(255,209,102,0.75)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(58, -46, 62 * flick, 0, 7); g.fill();
  g.strokeStyle = '#1c2b38'; g.lineWidth = 3; rr(g, 46, -62, 24, 32, 4); g.stroke();
  g.fillStyle = '#ffd166'; rr(g, 50, -57, 16, 21, 3); g.fill();
  g.restore();
  void run;
}

function drawEnemy(g, e, x, y, t) {
  const s = e.def.boss ? 1.55 : e.def.elite ? 1.25 : 1;
  const bob = Math.sin(t * 1.8 + e.slot * 2) * 4;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath(); g.ellipse(0, 8 - bob / s, 58, 12, 0, 0, 7); g.fill();
  const c = e.def.tint;
  if (e.def.kind === 'crab') {
    g.fillStyle = c; g.beginPath(); g.ellipse(0, -42, 52, 34, 0, 0, 7); g.fill();
    g.strokeStyle = c; g.lineWidth = 9; g.lineCap = 'round';
    for (const d of [-1, 1]) {
      g.beginPath(); g.moveTo(d * 40, -30); g.lineTo(d * 74, -58); g.stroke();
      g.beginPath(); g.arc(d * 80, -66, 17, 0, 7); g.fillStyle = c; g.fill();
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(d * 44, -16 - i * 4); g.lineTo(d * 72, -2 + i * 2); g.stroke(); }
    }
    g.fillStyle = '#10263a';
    for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 16, -66, 6, 0, 7); g.fill(); }
  } else if (e.def.kind === 'eel') {
    g.strokeStyle = c; g.lineWidth = 26; g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = -70 + i * 7; const py = -46 + Math.sin(i / 3.2 + t * 3) * 20 - i * 1.6;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
    const hx = 74; const hy = -46 + Math.sin(20 / 3.2 + t * 3) * 20 - 32;
    g.fillStyle = '#ffd166'; g.beginPath(); g.arc(hx + 8, hy - 18, 11, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,209,102,0.3)'; g.beginPath(); g.arc(hx + 8, hy - 18, 24, 0, 7); g.fill();
    g.fillStyle = '#10263a'; g.beginPath(); g.arc(hx, hy, 5, 0, 7); g.fill();
  } else if (e.def.kind === 'wraith' || e.def.kind === 'archivist') {
    g.fillStyle = c; g.globalAlpha = 0.92;
    g.beginPath(); g.moveTo(-42, 0);
    g.quadraticCurveTo(-48, -96, 0, -118); g.quadraticCurveTo(48, -96, 42, 0);
    for (let i = 0; i < 5; i++) g.quadraticCurveTo(34 - i * 17, -16, 25 - i * 17, 0);
    g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#10263a';
    g.beginPath(); g.ellipse(-14, -88, 7, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(14, -88, 7, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(0, -62, 8, 13, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(16,38,58,0.6)'; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-28, -44 + i * 14); g.lineTo(28, -44 + i * 14); g.stroke(); }
    if (e.def.kind === 'archivist') glyph(g, 'book', 0, -34, 34, '#5c4a8a');
  } else if (e.def.kind === 'golem') {
    g.fillStyle = c;
    g.beginPath(); g.moveTo(-46, 0); g.lineTo(-38, -78); g.quadraticCurveTo(0, -128, 38, -78);
    g.lineTo(46, 0); g.closePath(); g.fill();
    g.fillStyle = '#a87c2a'; g.fillRect(-46, -14, 92, 14);
    g.fillStyle = '#10263a'; g.beginPath(); g.arc(0, -52, 15, 0, 7); g.fill();
    g.strokeStyle = c; g.lineWidth = 15; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-40, -66); g.lineTo(-66, -18); g.stroke();
    g.beginPath(); g.moveTo(40, -66); g.lineTo(66, -18); g.stroke();
  } else if (e.def.kind === 'index') {
    g.fillStyle = '#4a2430'; rr(g, -78, -168, 156, 168, 10); g.fill();
    g.fillStyle = PAL.paper; rr(g, -66, -156, 60, 144, 5); g.fill(); rr(g, 6, -156, 60, 144, 5); g.fill();
    g.strokeStyle = 'rgba(51,66,79,0.75)'; g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      g.beginPath(); g.moveTo(-56, -132 + i * 17); g.lineTo(-16, -132 + i * 17); g.stroke();
      g.beginPath(); g.moveTo(16, -132 + i * 17); g.lineTo(56, -132 + i * 17); g.stroke();
    }
    // the eye that reads you back
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -92, 30, 19, 0, 0, 7); g.fill();
    g.fillStyle = PAL.blood; g.beginPath(); g.arc(Math.sin(t * 0.7) * 9, -92, 11, 0, 7); g.fill();
    g.fillStyle = '#10263a'; g.beginPath(); g.arc(Math.sin(t * 0.7) * 9, -92, 5, 0, 7); g.fill();
    g.strokeStyle = '#4a2430'; g.lineWidth = 13; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-76, -60); g.quadraticCurveTo(-112, -30, -98, 2); g.stroke();
    g.beginPath(); g.moveTo(76, -60); g.quadraticCurveTo(112, -30, 98, 2); g.stroke();
  } else { // brute
    g.fillStyle = c;
    g.beginPath(); g.ellipse(0, -52, 56, 54, 0, 0, 7); g.fill();
    g.fillStyle = '#3f7a3e';
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      g.beginPath(); g.arc(Math.cos(a) * 40, -52 + Math.sin(a) * 40, 13, 0, 7); g.fill();
    }
    g.fillStyle = '#10263a';
    g.beginPath(); g.arc(-16, -62, 6, 0, 7); g.fill();
    g.beginPath(); g.arc(16, -62, 6, 0, 7); g.fill();
    g.strokeStyle = '#10263a'; g.lineWidth = 5;
    g.beginPath(); g.arc(0, -34, 20, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  }
  if (e.flash > 0) {
    g.globalAlpha = e.flash * 0.55; g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(0, -62, 62, 66, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  g.restore();
}

function hpBar(g, x, y, w, hp, maxHp, block) {
  rr(g, x - w / 2, y, w, 17, 8); g.fillStyle = 'rgba(8,16,24,0.8)'; g.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(g, x - w / 2 + 2, y + 2, (w - 4) * frac, 13, 6);
    g.fillStyle = frac > 0.35 ? PAL.blood : '#e2603a'; g.fill();
  }
  text(g, `${hp} / ${maxHp}`, x, y + 9, FONT.tiny, '#fff', 'center');
  if (block > 0) {
    g.beginPath(); g.arc(x - w / 2 - 4, y + 8, 14, 0, 7);
    g.fillStyle = '#33506e'; g.fill(); g.lineWidth = 2; g.strokeStyle = PAL.sky; g.stroke();
    text(g, String(block), x - w / 2 - 4, y + 9, FONT.small, '#fff', 'center');
  }
}

function statusChips(g, x, y, list) {
  g.font = FONT.tiny;
  const widths = list.map(([label]) => g.measureText(label).width + 16);
  let cx = x - (widths.reduce((a, b) => a + b, 0) + (list.length - 1) * 6) / 2;
  list.forEach(([label, color], i) => {
    const w = widths[i];
    rr(g, cx, y - 10, w, 20, 10);
    g.fillStyle = 'rgba(8,16,24,0.82)'; g.fill();
    g.lineWidth = 1.5; g.strokeStyle = color; g.stroke();
    text(g, label, cx + w / 2, y + 1, FONT.tiny, color, 'center');
    cx += w + 6;
  });
}

const INTENT_STYLE = {
  attack: { color: '#ff8fa3', label: (e) => `ATK ${intentDamage(e)}${(intentOf(e).hits ?? 1) > 1 ? ` (${intentOf(e).hits}x)` : ''}` },
  block: { color: PAL.sky, label: (e) => `BLOCK ${intentOf(e).v}` },
  buff: { color: PAL.gold, label: (e) => `+${intentOf(e).v} STRENGTH` },
  debuff: { color: '#c9a8e8', label: () => 'WEAKENS YOU' },
};

function intentBubble(g, e, x, y, t) {
  const style = INTENT_STYLE[intentOf(e).k];
  const label = style.label(e);
  g.font = FONT.small;
  const w = g.measureText(label).width + 64;
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  g.save(); g.translate(x, y); g.scale(pulse, pulse);
  rr(g, -w / 2, -17, w, 34, 17);
  g.fillStyle = 'rgba(8,16,24,0.9)'; g.fill();
  g.lineWidth = 2.5; g.strokeStyle = style.color; g.stroke();
  glyph(g, intentOf(e).k === 'attack' ? 'harpoon' : intentOf(e).k === 'block' ? 'shield'
    : intentOf(e).k === 'buff' ? 'hammer' : 'ink', -w / 2 + 20, 0, 24, style.color);
  text(g, label, 20, 1, FONT.small, style.color, 'center');
  g.restore();
}

// ---------- chrome: top bar shared by run screens ----------
function topBar(g, run, ui) {
  g.fillStyle = 'rgba(8,16,24,0.88)'; g.fillRect(0, 0, W, 52);
  g.strokeStyle = 'rgba(127,196,201,0.35)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, 52); g.lineTo(W, 52); g.stroke();
  text(g, 'TIDEBOUND LEDGER', 18, 27, FONT.h2, PAL.paper);
  // hp
  glyph(g, 'flame', 322, 26, 22, PAL.blood);
  text(g, `${run.hp} / ${run.maxHp}`, 340, 27, FONT.body, run.hp <= 18 ? '#ff8fa3' : PAL.text);
  glyph(g, 'coin', 440, 26, 22, PAL.gold);
  text(g, `${run.gold} gold`, 458, 27, FONT.body, PAL.gold);
  const floor = run.at ? run.at.row + 2 : 1;
  text(g, `Depth ${Math.min(floor, 9)} / 9`, 580, 27, FONT.body, PAL.muted);
  text(g, `Seed ${run.seed}`, 688, 27, FONT.small, PAL.muted);
  // relics
  run.relics.forEach((id, i) => {
    const x = 842 + i * 40;
    g.beginPath(); g.arc(x, 26, 16, 0, 7);
    g.fillStyle = '#1c2b38'; g.fill(); g.lineWidth = 2; g.strokeStyle = PAL.gold; g.stroke();
    glyph(g, RELICS[id].glyph, x, 26, 20, PAL.gold);
    hit(x - 16, 10, 32, 32, 'relic', id);
  });
  button(g, 1000, 10, 104, 32, `Deck ${run.deck.length}`, 'deck', ui);
  button(g, 1112, 10, 64, 32, ui.muted ? 'Mute' : 'Sound', 'mute', ui);
  button(g, 1184, 10, 62, 32, 'Help', 'help', ui);
}

function button(g, x, y, w, h, label, id, ui, data = null, accent = false) {
  const hover = ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  rr(g, x, y, w, h, 10);
  g.fillStyle = accent ? (hover ? '#c98f2e' : PAL.gold) : hover ? '#2a4a63' : '#1c2b38';
  g.fill();
  g.lineWidth = 2; g.strokeStyle = accent ? '#ffe1a1' : 'rgba(127,196,201,0.6)'; g.stroke();
  text(g, label, x + w / 2, y + h / 2 + 1, FONT.body, accent ? '#1c2b38' : PAL.text, 'center');
  hit(x, y, w, h, id, data);
  return hover;
}

function panel(g, x, y, w, h) {
  rr(g, x, y, w, h, 18);
  g.fillStyle = 'rgba(13,30,45,0.94)'; g.fill();
  g.lineWidth = 2.5; g.strokeStyle = 'rgba(232,179,75,0.65)'; g.stroke();
}

// ---------- screens ----------
function drawTitle(g, run, ui, t) {
  backdrop(g, t);
  drawPlayer(g, 250, 560, t, run);
  text(g, 'TIDEBOUND', 760, 150, FONT.title, PAL.paper, 'center');
  text(g, 'LEDGER', 760, 216, FONT.title, PAL.gold, 'center');
  text(g, 'A roguelike deckbuilder in a drowned archive', 760, 268, FONT.h2, PAL.foam, 'center');
  wrap(g, 'Chart a branching map of flooded rooms. Read every enemy intent, spend 3 energy a turn, '
    + 'and build a deck of Ember, Tide and Ink before the Sunken Index reads you.',
    760, 322, 620, 26, FONT.body, PAL.muted);
  button(g, 610, 400, 300, 58, 'Begin the descent', 'start', ui, null, true);
  button(g, 610, 472, 300, 44, `New seed (now ${run.seed})`, 'reseed', ui);
  text(g, 'Mouse or keys 1-9 play cards · E ends turn · D views deck · M mutes', 760, 556, FONT.small, PAL.muted, 'center');
  text(g, 'Every run is seeded: same seed, same map, same draws.', 760, 584, FONT.small, PAL.muted, 'center');
}

const ROOM_STYLE = {
  battle: { glyph: 'harpoon', color: '#e2603a', label: 'Battle' },
  elite: { glyph: 'flame', color: PAL.blood, label: 'Elite' },
  rest: { glyph: 'moon', color: PAL.green, label: 'Rest' },
  shop: { glyph: 'coin', color: PAL.gold, label: 'Shop' },
  event: { glyph: 'note', color: PAL.violet, label: 'Event' },
  boss: { glyph: 'book', color: PAL.blood, label: 'The Sunken Index' },
};

function nodePos(node) {
  return { x: 240 + node.col * 170, y: 650 - node.row * 62 };
}

function drawMap(g, run, ui, t) {
  backdrop(g, t, 0.25);
  topBar(g, run, ui);
  text(g, 'Chart your descent', 470, 88, FONT.h1, PAL.paper, 'center');
  const open = reachable(run);
  // edges
  for (const row of run.rows) for (const node of row) {
    const a = nodePos(node);
    for (const col of node.next) {
      const b = nodePos(run.rows[node.row + 1].find((n) => n.col === col));
      const live = open.includes(run.rows[node.row + 1].find((n) => n.col === col))
        && (!run.at || (run.at.row === node.row && run.at.col === node.col));
      g.strokeStyle = live ? 'rgba(232,179,75,0.95)' : 'rgba(168,195,201,0.3)';
      g.lineWidth = live ? 4 : 2.5;
      g.setLineDash(live ? [] : [6, 7]);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      g.setLineDash([]);
    }
  }
  for (const row of run.rows) for (const node of row) {
    const { x, y } = nodePos(node);
    const style = ROOM_STYLE[node.type];
    const isOpen = open.includes(node);
    const isHere = run.at && run.at.row === node.row && run.at.col === node.col;
    const r = node.type === 'boss' ? 34 : 25;
    if (isOpen) {
      g.beginPath(); g.arc(x, y, r + 9 + Math.sin(t * 4) * 3, 0, 7);
      g.strokeStyle = 'rgba(232,179,75,0.8)'; g.lineWidth = 3; g.stroke();
    }
    g.beginPath(); g.arc(x, y, r, 0, 7);
    g.fillStyle = node.done ? '#24404f' : '#10263a'; g.fill();
    g.lineWidth = 3; g.strokeStyle = isHere ? PAL.foam : style.color; g.stroke();
    glyph(g, node.done ? 'check' : style.glyph, x, y, r * 1.05, node.done ? PAL.muted : style.color);
    if (isOpen || node.type === 'boss') {
      if (node.type === 'boss') text(g, style.label, x, y + r + 15, FONT.tiny, PAL.muted, 'center');
      else {
        g.font = FONT.tiny;
        const lw = g.measureText(style.label).width + 14;
        rr(g, x + r + 4, y - 11, lw, 22, 11);
        g.fillStyle = 'rgba(8,16,24,0.88)'; g.fill();
        text(g, style.label, x + r + 4 + lw / 2, y + 1, FONT.tiny, PAL.gold, 'center');
      }
      hit(x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, 'room', node);
    }
    if (isHere) { rr(g, x - r - 46, y - 11, 42, 22, 11); g.fillStyle = 'rgba(8,16,24,0.88)'; g.fill(); text(g, 'YOU', x - r - 25, y + 1, FONT.tiny, PAL.foam, 'center'); }
  }
  // legend
  panel(g, 1010, 120, 232, 392);
  text(g, 'Rooms', 1126, 152, FONT.h2, PAL.paper, 'center');
  Object.values(ROOM_STYLE).forEach((style, i) => {
    const y = 196 + i * 42;
    glyph(g, style.glyph, 1052, y, 26, style.color);
    text(g, style.label, 1080, y, FONT.body, PAL.text);
  });
  wrap(g, 'Gold rings are rooms you can enter. The Index waits at the top of the chart.',
    1126, 462, 200, 20, FONT.small, PAL.muted);
  if (run.message) wrap(g, run.message, 1126, 560, 220, 21, FONT.small, PAL.foam);
}

const ENEMY_SLOTS = [[745, 438], [975, 438], [860, 438]];

function drawCombat(g, run, ui, t) {
  backdrop(g, t);
  topBar(g, run, ui);
  const c = run.combat;
  const alive = c.enemies.filter((e) => !e.dead);
  const slots = alive.length === 1 && alive[0].def.boss ? [[870, 448]]
    : alive.length === 1 ? [[870, 438]] : ENEMY_SLOTS;
  // player
  drawPlayer(g, 215, 438, t, run);
  text(g, 'The Cartographer', 215, 272, FONT.h2, PAL.paper, 'center');
  hpBar(g, 215, 448, 170, run.hp, run.maxHp, c.block);
  const pStatus = [];
  if (c.strength) pStatus.push([`Strength ${c.strength}`, PAL.gold]);
  if (c.weak) pStatus.push([`Weak ${c.weak}`, '#c9a8e8']);
  for (const p of c.powers) pStatus.push([p === 'kiln' ? 'Kiln Heart' : p === 'moonpull' ? 'Moonpull' : 'Bookmark', PAL.violet]);
  if (pStatus.length) statusChips(g, 215, 484, pStatus);
  // enemies
  alive.forEach((e, i) => {
    const [x, y] = slots[i];
    const targeted = ui.selected !== null;
    if (targeted) {
      g.beginPath(); g.ellipse(x, y + 4, 92, 20, 0, 0, 7);
      g.strokeStyle = 'rgba(255,143,163,0.9)'; g.lineWidth = 3; g.stroke();
    }
    drawEnemy(g, e, x, y, t);
    const topY = y - (e.def.boss ? 285 : e.def.elite ? 175 : 150);
    intentBubble(g, e, x, topY, t);
    text(g, e.def.name, x, y + 26, FONT.h2, PAL.paper, 'center');
    hpBar(g, x, y + 40, e.def.boss ? 230 : 180, e.hp, e.maxHp, e.block);
    const chips = [];
    if (e.burn) chips.push([`Burn ${e.burn}`, '#ff9d5c']);
    if (e.weak) chips.push([`Weak ${e.weak}`, '#c9a8e8']);
    if (e.vuln) chips.push([`Vulnerable ${e.vuln}`, '#ffd166']);
    if (e.strength) chips.push([`Strength ${e.strength}`, PAL.gold]);
    if (chips.length) statusChips(g, x, topY + 38, chips);
    hit(x - 95, topY - 24, 190, y - topY + 90, 'enemy', e.slot);
  });
  // incoming total: the planning number
  const incoming = alive.reduce((sum, e) => sum + intentDamage(e), 0);
  if (incoming > 0) {
    rr(g, 470, 66, 340, 36, 18);
    g.fillStyle = 'rgba(8,16,24,0.88)'; g.fill();
    g.lineWidth = 2; g.strokeStyle = incoming > c.block + run.hp / 3 ? PAL.blood : PAL.gold; g.stroke();
    text(g, `Incoming ${incoming} damage · you block ${c.block}`, 640, 85, FONT.body, '#ffd166', 'center');
  }
  if (ui.selected !== null) {
    text(g, `Choose a target for ${CARDS[c.hand[ui.selected].id].name} (Esc cancels)`,
      640, 122, FONT.body, '#ff8fa3', 'center');
  }
  if (c.banner && ui.bannerT > 0) text(g, c.banner, 640, 200, FONT.h1, PAL.foam, 'center');
  // energy orb + piles
  g.beginPath(); g.arc(86, 612, 44, 0, 7);
  g.fillStyle = PAL.teal; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.foam; g.stroke();
  text(g, `${c.energy}/3`, 86, 604, '800 30px "Segoe UI", sans-serif', '#fff', 'center');
  text(g, 'ENERGY', 86, 632, FONT.tiny, PAL.foam, 'center');
  pile(g, 172, 648, c.drawPile.length, 'DRAW', PAL.cardSkill);
  pile(g, 1214, 648, c.discard.length, 'DISCARD', '#5c4a2e');
  if (run.potions > 0) button(g, 1022, 560, 150, 40, `Tide Tonic x${run.potions}`, 'potion', ui);
  button(g, 1022, 612, 150, 52, 'End Turn (E)', 'endturn', ui, null, true);
  // hand
  const n = c.hand.length;
  const cw = 148; const ch = 208;
  const spread = Math.min(150, n > 1 ? 740 / (n - 1) : 0);
  const startX = 620 - (spread * (n - 1)) / 2 - cw / 2;
  c.hand.forEach((inst, i) => {
    const def = CARDS[inst.id];
    const x = startX + i * spread;
    const raised = ui.selected === i || ui.hoverCard === i;
    const y = raised ? 468 : 506;
    drawCard(g, x, y, cw, ch, def, {
      dimmed: def.cost > c.energy, selected: ui.selected === i, hover: ui.hoverCard === i,
    });
    text(g, String(i + 1), x + cw - 16, y + 18, FONT.small, PAL.dark, 'center');
    hit(x, y, cw, ch, 'card', i);
  });
  drawFx(g, run, slots);
}

function pile(g, x, y, count, label, color) {
  rr(g, x - 34, y - 46, 68, 92, 9);
  g.fillStyle = color; g.fill();
  g.lineWidth = 2.5; g.strokeStyle = PAL.paperDim; g.stroke();
  glyph(g, 'chart', x, y - 8, 40, PAL.paper);
  text(g, String(count), x, y + 24, FONT.num, '#fff', 'center');
  text(g, label, x, y + 60, FONT.tiny, PAL.muted, 'center');
}

function drawFx(g, run, slots) {
  const c = run.combat;
  for (const f of c.fx) {
    const alive = c.enemies.filter((e) => !e.dead);
    let x = 305; let y = 352;
    if (f.kind === 'enemy') {
      const idx = Math.max(0, alive.findIndex((e) => e.slot === f.slot));
      [x, y] = slots[Math.min(idx, slots.length - 1)] ?? [900, 520];
      y -= 66;
    }
    g.globalAlpha = Math.max(0, 1 - f.t / 1.15);
    g.font = '800 34px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = 'rgba(8,16,24,0.85)';
    g.strokeText(f.text, x, y - f.t * 56);
    text(g, f.text, x, y - f.t * 56, '800 34px "Segoe UI", sans-serif', f.color, 'center');
    g.globalAlpha = 1;
  }
}

function drawReward(g, run, ui, t) {
  backdrop(g, t, 0.45);
  topBar(g, run, ui);
  const r = run.reward;
  text(g, 'The room goes quiet', 640, 104, FONT.h1, PAL.paper, 'center');
  text(g, `Spoils: ${r.gold} gold${r.relic ? ` · relic: ${RELICS[r.relic].name}` : ''} — choose one card for your deck`,
    640, 142, FONT.body, PAL.gold, 'center');
  r.cards.forEach((id, i) => {
    const x = 640 - 300 + i * 205 - 92;
    const hover = ui.mouse.x >= x && ui.mouse.x <= x + 184 && ui.mouse.y >= 190 && ui.mouse.y <= 448;
    drawCard(g, x, hover ? 178 : 190, 184, 258, CARDS[id], { hover });
    text(g, String(i + 1), x + 92, 478, FONT.body, PAL.muted, 'center');
    hit(x, 178, 184, 270, 'reward-card', id);
  });
  button(g, 520, 520, 240, 50, 'Skip the card', 'reward-skip', ui);
  text(g, `Deck will grow to ${run.deck.length + 1} cards`, 640, 606, FONT.small, PAL.muted, 'center');
}

function drawRest(g, run, ui, t) {
  backdrop(g, t, 0.4);
  topBar(g, run, ui);
  panel(g, 340, 150, 600, 400);
  glyph(g, 'moon', 640, 232, 84, PAL.green);
  text(g, 'A Dry Alcove', 640, 308, FONT.h1, PAL.paper, 'center');
  wrap(g, 'Above the waterline, a bunk and a brazier. The archive can wait one bell.',
    640, 350, 480, 24, FONT.body, PAL.muted);
  const healAmt = Math.round(run.maxHp * 0.3);
  button(g, 440, 400, 400, 54, `Rest — heal ${healAmt} HP (${run.hp} → ${Math.min(run.maxHp, run.hp + healAmt)})`, 'rest-heal', ui, null, true);
  button(g, 440, 468, 400, 54, 'Sharpen — gain a random card', 'rest-card', ui);
}

function drawShop(g, run, ui, t) {
  backdrop(g, t, 0.4);
  topBar(g, run, ui);
  const s = run.shop;
  text(g, 'The Ferryman\'s Stall', 640, 96, FONT.h1, PAL.paper, 'center');
  text(g, `"Coin first, questions never." You carry ${run.gold} gold.`, 640, 130, FONT.body, PAL.muted, 'center');
  s.cards.forEach((item, i) => {
    const x = 150 + i * 205;
    if (item.sold) {
      rr(g, x, 170, 184, 258, 12); g.fillStyle = 'rgba(20,34,46,0.8)'; g.fill();
      text(g, 'SOLD', x + 92, 299, FONT.h2, PAL.muted, 'center');
    } else {
      drawCard(g, x, 170, 184, 258, CARDS[item.id], { dimmed: run.gold < item.price });
      hit(x, 170, 184, 258, 'shop-card', i);
    }
    text(g, `${item.price} gold`, x + 92, 452, FONT.body, run.gold >= item.price ? PAL.gold : '#ff8fa3', 'center');
  });
  let bx = 150;
  if (s.relic && !s.relic.sold) {
    button(g, bx, 492, 330, 52, `${RELICS[s.relic.id].name} — ${s.relic.price}g`, 'shop-relic', ui);
    text(g, RELICS[s.relic.id].text, bx + 165, 562, FONT.tiny, PAL.muted, 'center');
    bx += 354;
  }
  if (!s.potion.sold) { button(g, bx, 492, 240, 52, `Tide Tonic — ${s.potion.price}g`, 'shop-potion', ui); bx += 264; }
  if (!s.removed) button(g, bx, 492, 300, 52, `Remove a starter — ${s.removePrice}g`, 'shop-remove', ui);
  button(g, 520, 610, 240, 52, 'Leave the stall', 'shop-leave', ui, null, true);
}

function drawEvent(g, run, ui, t) {
  backdrop(g, t, 0.4);
  topBar(g, run, ui);
  const ev = run.event;
  panel(g, 290, 130, 700, 470);
  glyph(g, 'note', 640, 196, 64, PAL.violet);
  text(g, ev.title, 640, 262, FONT.h1, PAL.paper, 'center');
  wrap(g, ev.body, 640, 308, 580, 25, FONT.body, PAL.muted);
  ev.choices.forEach((choice, i) => {
    button(g, 390, 368 + i * 72, 500, 58, `${choice.label} — ${choice.hint}`, 'event-choice', ui, i, i === 0);
  });
}

function drawEnd(g, run, ui, t, won) {
  backdrop(g, t, 0.35);
  text(g, won ? 'THE LEDGER CLOSES' : 'THE TIDE TAKES YOU', 640, 150, FONT.title, won ? PAL.gold : '#ff8fa3', 'center');
  wrap(g, won
    ? 'The Sunken Index shuts with a sound like a distant bell. Your chart is complete, and the archive lets you surface.'
    : 'Your lantern gutters out between the shelves. Somewhere above, the tide is already rewriting your name.',
    640, 224, 720, 27, FONT.body, PAL.foam);
  panel(g, 440, 280, 400, 220);
  const rows = [
    ['Seed', run.seed], ['Depth reached', `${(run.at?.row ?? 0) + 1} / 9`],
    ['Battles won', run.stats.battles], ['Cards played', run.stats.cardsPlayed],
    ['Damage dealt', run.stats.damageDealt], ['Deck size', run.deck.length],
    ['Relics', run.relics.length], ['Gold earned', run.stats.goldEarned],
  ];
  rows.forEach(([k, v], i) => {
    const y = 312 + i * 25;
    text(g, k, 480, y, FONT.body, PAL.muted);
    text(g, String(v), 800, y, FONT.body, PAL.paper, 'right');
  });
  button(g, 490, 540, 300, 56, 'Dive again (new seed)', 'restart', ui, null, true);
}

function drawDeckOverlay(g, run, ui) {
  g.fillStyle = 'rgba(5,12,20,0.88)'; g.fillRect(0, 0, W, H);
  text(g, `Your deck — ${run.deck.length} cards`, 640, 64, FONT.h1, PAL.paper, 'center');
  const counts = {};
  for (const inst of run.deck) counts[inst.id] = (counts[inst.id] ?? 0) + 1;
  const ids = Object.keys(counts).sort((a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name));
  ids.forEach((id, i) => {
    const col = i % 6; const row = Math.floor(i / 6);
    const x = 70 + col * 196; const y = 104 + row * 196;
    if (y > 540) return;
    drawCard(g, x, y, 132, 184, CARDS[id]);
    if (counts[id] > 1) {
      g.beginPath(); g.arc(x + 124, y + 12, 15, 0, 7);
      g.fillStyle = PAL.gold; g.fill();
      text(g, `x${counts[id]}`, x + 124, y + 13, FONT.small, PAL.dark, 'center');
    }
  });
  button(g, 540, 648, 200, 46, 'Close (D)', 'deck-close', ui, null, true);
}

function drawHelp(g, ui) {
  g.fillStyle = 'rgba(5,12,20,0.88)'; g.fillRect(0, 0, W, H);
  panel(g, 290, 90, 700, 540);
  text(g, 'How to play', 640, 140, FONT.h1, PAL.paper, 'center');
  const lines = [
    'Pick a glowing room on the chart. Battles, elites, rests, shops and events',
    'branch toward one boss: The Sunken Index at depth 9.',
    '',
    'In combat you have 3 energy and draw 5 cards each turn.',
    'Click a card (or press 1-9); attacks ask you to click a target.',
    'The bubble over each enemy is its exact intent — plan Block around it.',
    'Burn ticks before the enemy acts. Weak cuts damage by a quarter.',
    'Vulnerable makes your hits land half again as hard.',
    '',
    'Win rooms to draft cards and relics. Ember burns, Tide draws,',
    'Ink weakens — a deck that commits beats a deck that dabbles.',
    'E ends the turn · D deck · P potion · M mute · Esc cancels.',
  ];
  lines.forEach((line, i) => text(g, line, 640, 196 + i * 30, FONT.body, PAL.foam, 'center'));
  button(g, 540, 556, 200, 46, 'Close', 'help-close', ui, null, true);
}

export function draw(g, run, ui, t) {
  hits.length = 0;
  if (run.screen === 'title') drawTitle(g, run, ui, t);
  else if (run.screen === 'map') drawMap(g, run, ui, t);
  else if (run.screen === 'combat') drawCombat(g, run, ui, t);
  else if (run.screen === 'reward') drawReward(g, run, ui, t);
  else if (run.screen === 'rest') drawRest(g, run, ui, t);
  else if (run.screen === 'shop') drawShop(g, run, ui, t);
  else if (run.screen === 'event') drawEvent(g, run, ui, t);
  else if (run.screen === 'win') drawEnd(g, run, ui, t, true);
  else if (run.screen === 'lose') drawEnd(g, run, ui, t, false);
  if (ui.showDeck) drawDeckOverlay(g, run, ui);
  if (ui.showHelp) drawHelp(g, ui);
  if (ui.toast && ui.toastT > 0) {
    g.font = FONT.body;
    const w = g.measureText(ui.toast).width + 44;
    rr(g, 640 - w / 2, 76, w, 40, 20);
    g.fillStyle = 'rgba(8,16,24,0.92)'; g.fill();
    g.lineWidth = 2; g.strokeStyle = PAL.gold; g.stroke();
    text(g, ui.toast, 640, 97, FONT.body, PAL.paper, 'center');
  }
}
