import type { Task } from '../components/gantt/types';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

export const initialTasks: Task[] = [
  {
    id: '1',
    name: 'Conception UI',
    layers: [
      { id: '1-1', type: 'theoretique', startDate: d(2026, 3, 2), endDate: d(2026, 3, 13) },
      { id: '1-2', type: 'reel', startDate: d(2026, 3, 3), endDate: d(2026, 3, 15) },
    ],
  },
  {
    id: '2',
    name: 'Développement Backend',
    layers: [
      { id: '2-1', type: 'theoretique', startDate: d(2026, 3, 9), endDate: d(2026, 3, 27) },
      { id: '2-2', type: 'reel', startDate: d(2026, 3, 10), endDate: d(2026, 3, 25) },
      { id: '2-3', type: 'reel', startDate: d(2026, 3, 12), endDate: d(2026, 3, 30) },
    ],
  },
  {
    id: '3',
    name: 'Intégration API',
    layers: [
      { id: '3-1', type: 'theoretique', startDate: d(2026, 3, 16), endDate: d(2026, 3, 25) },
      { id: '3-2', type: 'reel', startDate: d(2026, 3, 18), endDate: d(2026, 3, 28) },
    ],
  },
  {
    id: '4',
    name: 'Tests & QA',
    layers: [{ id: '4-1', type: 'theoretique', startDate: d(2026, 3, 23), endDate: d(2026, 4, 3) }],
  },
  {
    id: '5',
    name: 'Documentation',
    layers: [
      { id: '5-1', type: 'theoretique', startDate: d(2026, 3, 5), endDate: d(2026, 3, 11) },
      { id: '5-2', type: 'reel', startDate: d(2026, 3, 5), endDate: d(2026, 3, 12) },
      { id: '5-3', type: 'reel', startDate: d(2026, 3, 6), endDate: d(2026, 3, 10) },
    ],
  },
  {
    id: '6',
    name: 'Déploiement',
    layers: [{ id: '6-1', type: 'theoretique', startDate: d(2026, 4, 1), endDate: d(2026, 4, 5) }],
  },
];
