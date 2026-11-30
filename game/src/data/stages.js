// Three stages. Each is a palette plus a backdrop recipe the arena draws:
// the stage dresses the fight and never fights the sprites.
export const STAGES = [
  {
    id: 'stall', name: 'Stall Row',
    skyTop: '#2b1a2e', skyBot: '#7a3b2e', floor: '#3a2418', floorLine: '#8a5a34',
    lantern: '#ffb347', accent: '#ff8a5c', props: 'stalls',
  },
  {
    id: 'bridge', name: 'Lantern Bridge',
    skyTop: '#173550', skyBot: '#3d6e82', floor: '#28444f', floorLine: '#5d93a5',
    lantern: '#ffd23c', accent: '#7fd4c8', props: 'bridge',
  },
  {
    id: 'rooftop', name: 'Rooftop Cauldron',
    skyTop: '#2b1a4c', skyBot: '#7d3f63', floor: '#3d2536', floorLine: '#a3708f',
    lantern: '#ff5a7a', accent: '#b3a8e8', props: 'rooftop',
  },
];

export function stageById(id) {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
