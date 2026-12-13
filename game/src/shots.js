// Screenshot scenes (?shot=combat|map|reward|boss). Each stages a real run
// through the same state/combat code the player uses, then arranges the
// mid-run moment the frame should show: a readable hand against telegraphed
// intents, the branching chart, a draft choice, and the boss.
import { startCombat } from './combat.js';
import { cardInstance } from './state.js';

function midRun(run) {
  run.deck.push(...['cinder', 'redpen', 'riptide', 'backdraft', 'inkpot', 'secondwind'].map(cardInstance));
  run.relics = ['compass', 'kettle'];
  run.gold = 118;
  run.hp = 58;
  run.at = { row: 3, col: run.rows[3][0].col };
  for (let r = 0; r <= 3; r++) run.rows[r][0].done = true;
}

function stageCombat(run, enemyIds, handIds, tweak) {
  midRun(run);
  run.screen = 'combat';
  const c = startCombat(run, enemyIds, enemyIds.includes('index') ? 'boss' : 'battle');
  c.hand = handIds.map(cardInstance);
  c.drawPile = run.deck.slice(0, 8);
  c.discard = run.deck.slice(8, 14);
  tweak(c);
  return run;
}

export function stageShot(name, run) {
  if (name === 'map') {
    midRun(run);
    run.screen = 'map';
    run.message = 'Two routes down: an elite hoards a relic, the rest alcove is safer.';
    return run;
  }
  if (name === 'reward') {
    midRun(run);
    run.screen = 'reward';
    run.reward = { cards: ['maelstrom', 'kiln', 'riptide'], gold: 47, relic: 'tideglass', taken: true };
    return run;
  }
  if (name === 'boss') {
    return stageCombat(run, ['index'],
      ['backdraft', 'barnacle', 'marginalia', 'gaff', 'secondwind'], (c) => {
        c.turn = 4; c.energy = 3; c.block = 9; c.powers = ['kiln'];
        const boss = c.enemies[0];
        boss.hp = 87; boss.burn = 6; boss.vuln = 2; boss.moveIdx = 4; // intent: ATK 20
        run.hp = 44;
        run.at = { row: 7, col: run.rows[7][0].col };
        c.fx = [{ kind: 'enemy', slot: 0, text: '-18', color: '#ffd166', t: 0.3 }];
      });
  }
  // Default and cover frame: a two-enemy fight mid-plan.
  return stageCombat(run, ['lantern', 'siltcrab'],
    ['backdraft', 'cinder', 'bulkhead', 'riptide', 'redpen'], (c) => {
      c.turn = 3; c.energy = 2; c.block = 5;
      const [eel, crab] = c.enemies;
      eel.hp = 17; eel.burn = 4; eel.vuln = 2; eel.moveIdx = 2; // intent: ATK 10
      crab.hp = 24; crab.block = 8; crab.moveIdx = 2; // intent: ATK 9
      c.fx = [
        { kind: 'enemy', slot: 0, text: '-9', color: '#ffd166', t: 0.25 },
        { kind: 'player', slot: 0, text: 'Blocked', color: '#7fc4c9', t: 0.45 },
      ];
    });
}
