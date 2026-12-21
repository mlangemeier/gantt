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

  it('lists every progress bar independently in the appropriate category', () => {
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
      ['Projet › In progress — Barre 1', 45, 'Réel'],
      ['Projet › In progress — Barre 2', 80, 'Théorique'],
      ['Projet › Theoretical progress', 30, 'Théorique'],
    ]);
    expect(sections.inProgress.map(item => item.layerId)).toEqual([
      'real-layer',
      'theoretical-layer',
      'theoretical-progress-theoretique',
    ]);
    expect(sections.toDo.map(item => item.progressSource)).toEqual(['Réel', 'Théorique']);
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
