import { describe, expect, it } from 'vitest';
import type { Project, Task } from '../types';
import { buildResumeSections } from './resumeUtils';

const project: Project = { id: 'project-1', name: 'Projet', collapsed: false };

const createLayer = (id: string, type: 'theoretique' | 'reel', progress: number) => ({
  id,
  type,
  startDate: new Date(2026, 0, 1),
  endDate: new Date(2026, 0, 2),
  progress,
});

const createTask = (
  id: string,
  name: string,
  progress: number,
  type: 'theoretique' | 'reel' = 'reel',
  overrides: Partial<Task> = {}
): Task => ({
  id,
  name,
  projectId: project.id,
  layers: [createLayer(`${id}-${type}`, type, progress)],
  ...overrides,
});

describe('buildResumeSections', () => {
  it('omits empty tasks without planned bars or subtasks', () => {
    const tasks = [
      createTask('empty-task', 'Nouvelle tâche', 0, 'reel', { layers: [] }),
      createTask('empty-parent', 'Empty parent', 0, 'reel', { layers: [] }),
      createTask('empty-subtask', 'Empty subtask', 0, 'reel', {
        parentId: 'empty-parent',
        layers: [],
      }),
    ];

    expect(buildResumeSections(tasks, [project])).toEqual({
      done: [],
      inProgress: [],
      toDo: [],
    });
  });

  it('uses real bars instead of theoretical progress when both are available', () => {
    const tasks = [
      createTask('parent', 'Parent', 0, 'reel', { layers: [] }),
      createTask('finished-child', 'Finished child', 100, 'reel', { parentId: 'parent' }),
      createTask('in-progress', 'In progress', 45, 'reel', {
        layers: [
          createLayer('theoretical-layer', 'theoretique', 80),
          createLayer('real-layer', 'reel', 45),
        ],
      }),
      createTask('to-do', 'To do', 0, 'reel', {
        layers: [
          createLayer('theoretical-zero', 'theoretique', 0),
          createLayer('real-zero', 'reel', 0),
        ],
      }),
      createTask('theoretical-progress', 'Theoretical progress', 30, 'theoretique'),
    ];

    const sections = buildResumeSections(tasks, [project]);

    expect(sections.done.map(item => [item.label, item.progress])).toEqual([
      ['Projet › Parent', 100],
      ['Projet › Parent › Finished child', 100],
    ]);
    expect(sections.inProgress.map(item => [item.label, item.progress, item.progressSource])).toEqual([
      ['Projet › In progress', 45, 'Réel'],
      ['Projet › Theoretical progress', 30, 'Théorique'],
    ]);
    expect(sections.inProgress.map(item => item.layerId)).toEqual([
      'real-layer',
      'theoretical-progress-theoretique',
    ]);
    expect(sections.toDo.map(item => item.progressSource)).toEqual(['Réel']);
  });

  it('does not put a zero-percent theoretical bar in To do when its task is complete in real progress', () => {
    const task = createTask('mechanique', 'Remonter', 0, 'reel', {
      layers: [
        createLayer('theoretical-plan', 'theoretique', 0),
        createLayer('real-completion', 'reel', 100),
      ],
    });

    const sections = buildResumeSections([task], [project]);

    expect(sections.done.map(item => [item.label, item.progress, item.progressSource])).toEqual([
      ['Projet › Remonter', 100, 'Réel'],
    ]);
    expect(sections.toDo).toEqual([]);
  });

  it('marks duplicate Remonter subtasks done from their own real bars', () => {
    const sampleWheel: Task = {
      id: 'module-sample-wheel',
      name: 'Module SampleWheel',
      projectId: project.id,
      layers: [],
    };
    const incubator: Task = {
      id: 'module-incubator',
      name: 'Module Incubateur',
      projectId: project.id,
      layers: [],
    };
    const tasks = [
      sampleWheel,
      incubator,
      {
        ...createTask('remonter-wheel', 'Remonter', 0, 'reel', {
          layers: [
            createLayer('wheel-plan', 'theoretique', 0),
            createLayer('wheel-actual', 'reel', 100),
          ],
        }),
        parentId: sampleWheel.id,
      },
      {
        ...createTask('remonter-incubator', 'Remonter', 0, 'reel', {
          layers: [
            createLayer('incubator-plan', 'theoretique', 0),
            createLayer('incubator-actual', 'reel', 100),
          ],
        }),
        parentId: incubator.id,
      },
    ];

    const sections = buildResumeSections(tasks, [project]);
    const remonterItems = sections.done.filter(item => item.label.endsWith('› Remonter'));

    expect(remonterItems.map(item => [item.label, item.progress, item.layerId])).toEqual([
      ['Projet › Module SampleWheel › Remonter', 100, 'wheel-actual'],
      ['Projet › Module Incubateur › Remonter', 100, 'incubator-actual'],
    ]);
    expect(sections.toDo.some(item => item.label.endsWith('› Remonter'))).toBe(false);
  });

  it('creates distinct selectable summary items for each real layer', () => {
    const task = createTask('yoan', 'YOAN', 0, 'reel', {
      layers: [
        createLayer('actual-first', 'reel', 100),
        createLayer('actual-second', 'reel', 23),
      ],
    });

    const sections = buildResumeSections([task], [project]);

    expect(sections.done.map(item => [item.label, item.progress, item.layerId])).toEqual([
      ['Projet › YOAN — Barre 1', 100, 'actual-first'],
    ]);
    expect(sections.inProgress.map(item => [item.label, item.progress, item.layerId])).toEqual([
      ['Projet › YOAN — Barre 2', 23, 'actual-second'],
    ]);
  });
});
