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
    skyTop: '#0f2233', skyBot: '#274b5e', floor: '#1d2f38', floorLine: '#4a7a8a',
    lantern: '#ffd23c', accent: '#7fd4c8', props: 'bridge',
  },
  {
    id: 'rooftop', name: 'Rooftop Cauldron',
    skyTop: '#1c1030', skyBot: '#5e2b4a', floor: '#2c1a26', floorLine: '#8a5a7a',
    lantern: '#ff5a7a', accent: '#b3a8e8', props: 'rooftop',
  },
];

export function stageById(id) {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
