// Tidebound Ledger — shared constants: the logical stage every screen draws into,
// the palette, and the balance knobs a run is tuned by.
export const W = 1280;
export const H = 720;

export const PAL = {
  ink: '#0b1622', deep: '#10263a', sea: '#16425e', teal: '#1d7a7a', foam: '#bfe8dd',
  paper: '#f3e5c3', paperDim: '#d9c69a', gold: '#e8b34b', ember: '#e2603a',
  blood: '#c93b4a', violet: '#7a5fb0', green: '#5da85c', sky: '#7fc4c9',
  cardAttack: '#8e3b34', cardSkill: '#2e6b6b', cardPower: '#5c4a8a',
  text: '#f7efda', muted: '#a8c3c9', dark: '#1c2b38',
};

export const RUN = {
  maxHp: 80, energy: 3, draw: 5, rows: 9, cols: 5,
  startGold: 60, restHeal: 0.3,
};

export const FONT = {
  title: '700 64px Georgia, "Times New Roman", serif',
  h1: '700 34px Georgia, "Times New Roman", serif',
  h2: '700 24px Georgia, "Times New Roman", serif',
  body: '600 17px "Segoe UI", system-ui, sans-serif',
  small: '600 14px "Segoe UI", system-ui, sans-serif',
  tiny: '700 12px "Segoe UI", system-ui, sans-serif',
  cardName: '700 17px Georgia, serif',
  cardText: '600 14px "Segoe UI", system-ui, sans-serif',
  num: '800 22px "Segoe UI", system-ui, sans-serif',
};
