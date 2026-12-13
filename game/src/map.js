// map.js — the run: nine floors of branching rooms, ending at the Archivist.
// The road is the strategy: detour for a shop or a rest, gamble on an elite for a relic,
// or push straight up while your deck is hot. Every run draws a different road.

export const NODE_KINDS = {
  battle: { label: "Battle", icon: "slash",   color: "#ff7a59", blurb: "Fight for gold and a card" },
  elite:  { label: "Elite",  icon: "anchor",  color: "#e07a5f", blurb: "Hard fight, win a relic" },
  rest:   { label: "Rest",   icon: "lantern", color: "#2ec4b6", blurb: "Heal, sharpen, or thin deck" },
  shop:   { label: "Shop",   icon: "compass", color: "#ffc857", blurb: "Buy cards, remove a card" },
  event:  { label: "Event",  icon: "page",    color: "#c3a6ff", blurb: "A strange shore. Choose" },
  boss:   { label: "BOSS",   icon: "flame",   color: "#ff4d6d", blurb: "The Drowned Archivist" },
};

// Floor plans keep early floors gentle and force a decision before the boss.
const FLOOR_PLANS = [
  ["battle", "battle"],
  ["battle", "event", "battle"],
  ["battle", "shop", "battle"],
  ["elite", "battle", "rest"],
  ["battle", "event", "shop"],
  ["rest", "elite", "battle"],
  ["shop", "battle", "event"],
  ["rest", "battle", "rest"],
  ["boss"],
];

export function buildMap(rng) {
  const floors = FLOOR_PLANS.map((plan, f) => {
    const kinds = [...plan];
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    return kinds.map((kind, i) => ({
      id: `f${f}n${i}`, floor: f, index: i, kind,
      x: kinds.length === 1 ? 0.5 : 0.18 + (0.64 * i) / (kinds.length - 1),
      done: false, current: false,
    }));
  });
  // Edges: each node links to the nearest one or two nodes on the next floor.
  const edges = [];
  for (let f = 0; f < floors.length - 1; f++) {
    for (const node of floors[f]) {
      const sorted = [...floors[f + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      edges.push([node.id, sorted[0].id]);
      if (sorted[1] && rng() < 0.55) edges.push([node.id, sorted[1].id]);
    }
    // Guarantee every next-floor node is reachable from somewhere.
    for (const next of floors[f + 1]) {
      if (!edges.some(([, to]) => to === next.id)) {
        const nearest = [...floors[f]].sort((a, b) => Math.abs(a.x - next.x) - Math.abs(b.x - next.x))[0];
        edges.push([nearest.id, next.id]);
      }
    }
  }
  return { floors, edges };
}

export function reachableNodes(map, currentId) {
  if (!currentId) return map.floors[0];
  const ids = map.edges.filter(([from]) => from === currentId).map(([, to]) => to);
  return map.floors.flat().filter((n) => ids.includes(n.id));
}

export function nodeById(map, id) {
  return map.floors.flat().find((n) => n.id === id) || null;
}
