import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Project, Task } from './gantt/types';
import { GanttDependencies } from './GanttDependencies';

const ganttContext = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));

vi.mock('./gantt/useGanttContext', () => ({
  useGanttContext: () => ganttContext.value,
}));

describe('GanttDependencies forecast revisions', () => {
  const project: Project = { id: 'project-1', name: 'Projet', collapsed: false };
  const task: Task = {
    id: 'task-1',
    name: 'YOAN',
    projectId: project.id,
    layers: [
      {
        id: 'forecast-v1',
        type: 'theoretique',
        startDate: new Date(2026, 0, 14),
        endDate: new Date(2026, 0, 15),
      },
      {
        id: 'forecast-v2',
        type: 'theoretique',
        startDate: new Date(2026, 0, 24),
        endDate: new Date(2026, 0, 31),
        supersedesLayerId: 'forecast-v1',
      },
    ],
  };

  beforeEach(() => {
    ganttContext.value = {
      tasks: [task],
      projects: [project],
      organizedRows: [{ type: 'task', task, index: 0, depth: 0 }],
      totalWidth: 1000,
      totalHeight: 100,
      startDate: new Date(2026, 0, 14),
      dayWidth: 38,
      zoomLevel: 'day',
    };
  });

  it('draws a horizontal blue arrow from the replaced bar to the revision', () => {
    const { container } = render(<GanttDependencies />);
    const arrow = container.querySelector('path[marker-end="url(#arrowhead-revision)"]');

    expect(arrow?.getAttribute('d')).toBe('M 76 56 H 380');
    expect(arrow?.getAttribute('stroke')).toBe('#f97316');
    expect(arrow?.getAttribute('stroke-width')).toBe('1');
    expect(
      container.querySelector('marker[id="arrowhead-revision"]')?.getAttribute('markerWidth')
    ).toBe('9');
  });

  it('does not draw a revision arrow for independent theoretical deadlines', () => {
    ganttContext.value.tasks = [
      {
        ...task,
        layers: task.layers.map(layer => ({ ...layer, supersedesLayerId: undefined })),
      },
    ];

    const { container } = render(<GanttDependencies />);

    expect(container.querySelector('path[marker-end="url(#arrowhead-dep)"]')).toBeNull();
  });

  it('connects dependencies to the displayed subtask summary edge', () => {
    const sourceTask: Task = {
      id: 'source-task',
      name: 'Source',
      projectId: project.id,
      layers: [
        {
          id: 'source-layer',
          type: 'theoretique',
          startDate: new Date(2026, 0, 1),
          endDate: new Date(2026, 0, 7),
        },
      ],
    };
    const parentTask: Task = {
      id: 'parent-task',
      name: 'Parent',
      projectId: project.id,
      layers: [
        {
          id: 'parent-forecast',
          type: 'theoretique',
          startDate: new Date(2026, 0, 8),
          endDate: new Date(2026, 0, 12),
          dependencies: [{ targetLayerId: 'source-layer', type: 'FS', offset: 0 }],
        },
        {
          id: 'parent-actual',
          type: 'reel',
          startDate: new Date(2026, 0, 8),
          endDate: new Date(2026, 0, 12),
        },
      ],
    };
    const childTask: Task = {
      id: 'child-task',
      name: 'Child',
      projectId: project.id,
      parentId: parentTask.id,
      layers: [
        {
          id: 'child-actual',
          type: 'reel',
          startDate: new Date(2026, 0, 3),
          endDate: new Date(2026, 0, 12),
        },
      ],
    };
    ganttContext.value = {
      ...ganttContext.value,
      tasks: [sourceTask, parentTask, childTask],
      startDate: new Date(2026, 0, 1),
      dayWidth: 10,
      organizedRows: [
        { type: 'task', task: sourceTask, index: 0, depth: 0 },
        { type: 'task', task: parentTask, index: 1, depth: 0 },
        { type: 'subtask', task: childTask, index: 0, depth: 1 },
      ],
    };

    const { container } = render(<GanttDependencies />);
    const arrow = container.querySelector('path[marker-end="url(#arrowhead-dep)"]');

    expect(arrow?.getAttribute('d')).toBe('M 20 96 H 20');
  });
});
