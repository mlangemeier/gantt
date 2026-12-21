import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Project, Task } from './gantt/types';
import { GanttBars } from './GanttBars';

const ganttContext = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));

vi.mock('./gantt/useGanttContext', () => ({
  useGanttContext: () => ganttContext.value,
}));

describe('GanttBars parent summary', () => {
  const project: Project = { id: 'project-1', name: 'Projet', collapsed: false };
  const startDate = new Date(2026, 0, 14);
  const taskStartDate = new Date(2026, 0, 15);
  const endDate = new Date(2026, 0, 16);
  const parent: Task = {
    id: 'module-incubateur',
    name: 'Module Incubateur',
    projectId: project.id,
    layers: [],
  };
  const subtasks: Task[] = ['Démonter', 'Courroie', 'Aspirer', 'Nettoyer', 'Remonter'].map(
    (name, index) => ({
      id: `subtask-${index}`,
      name,
      projectId: project.id,
      parentId: parent.id,
      layers: [
        {
          id: `layer-${index}`,
          type: 'reel',
          startDate: taskStartDate,
          endDate,
          progress: 100,
        },
      ],
    })
  );

  beforeEach(() => {
    ganttContext.value = {
      tasks: [parent, ...subtasks],
      projects: [project],
      days: [],
      startDate,
      todayIndex: -1,
      todayColumnLeft: 0,
      totalWidth: 500,
      hoveredLayerId: null,
      placingMarker: null,
      setHoveredLayerId: () => {},
      onPointerDown: () => {},
      onDoubleClick: () => {},
      onStickMarker: () => {},
      onRemoveStartMarker: () => {},
      onRemoveFinishMarker: () => {},
      getSafetyMarginDates: () => [],
      getProjectMarkerLayerIds: () => [],
      getTaskColor: () => '#0ea5e9',
      projectSafetyMargins: new Map(),
      globalProjectMarkers: [],
      hoveredTaskId: null,
    };
  });

  it('renders a 100% summary bar for completed subtasks when the parent has no layers', () => {
    render(<GanttBars task={parent} />);

    const summaryBar = screen.getByRole('img', {
      name: 'Synthèse des sous-tâches : 100%',
    });
    expect(summaryBar.getAttribute('style')).toContain('left: 38px');
    expect(summaryBar.getAttribute('style')).toContain('width: 76px');
    expect(screen.getByText('100%')).toBeDefined();
  });

  it('shows progress and resource labels on one readable line when the bar has room', () => {
    const task: Task = {
      id: 'task-with-resource',
      name: 'Intervention',
      projectId: project.id,
      layers: [
        {
          id: 'layer-with-resource',
          type: 'reel',
          startDate: taskStartDate,
          endDate,
          progress: 15,
          resources: ['MICHAEL'],
        },
      ],
    };
    ganttContext.value.tasks = [task];

    render(<GanttBars task={task} />);

    const bar = screen.getByRole('button', {
      name: /15% complété, ressources : MICHAEL/,
    });
    const progressLabel = screen.getByText('15%');
    const resourceLabel = screen.getByText('MICHAEL');

    expect(progressLabel.parentElement?.style.display).toBe('flex');
    expect(progressLabel.parentElement).toBe(resourceLabel.parentElement);
    expect(progressLabel.parentElement?.firstElementChild).toBe(resourceLabel);
    expect(resourceLabel.className).not.toContain('bg-');
    expect(progressLabel.className).not.toContain('bg-');
    expect(progressLabel.parentElement?.style.fontSize).toBe('9px');
    expect(bar.getAttribute('title')).toContain('Ressources : MICHAEL');
  });

  it('distinguishes a replaced theoretical forecast from its revision', () => {
    const task: Task = {
      id: 'task-with-revision',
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
    ganttContext.value.tasks = [task];

    render(<GanttBars task={task} />);

    const replacedBar = screen.getByRole('button', { name: /Prévision remplacée par celle du/ });
    const revisionBar = screen.getByRole('button', { name: /Révision de la prévision du/ });
    expect(screen.getByText('Remplacée')).toBeDefined();
    expect(screen.getByText('Révisée')).toBeDefined();
    expect(replacedBar.firstElementChild?.getAttribute('style')).toContain('border: 2px dashed');
    expect(revisionBar.firstElementChild?.getAttribute('style')).toContain('rgb(217, 119, 6)');
  });

  it('leaves separate theoretical deadlines unmarked as revisions', () => {
    const task: Task = {
      id: 'task-with-deadlines',
      name: 'YOAN',
      projectId: project.id,
      layers: [
        {
          id: 'deadline-1',
          type: 'theoretique',
          startDate: new Date(2026, 0, 14),
          endDate: new Date(2026, 0, 15),
        },
        {
          id: 'deadline-2',
          type: 'theoretique',
          startDate: new Date(2026, 0, 24),
          endDate: new Date(2026, 0, 31),
        },
      ],
    };
    ganttContext.value.tasks = [task];

    render(<GanttBars task={task} />);

    expect(screen.queryByText('Remplacée')).toBeNull();
    expect(screen.queryByText('Révisée')).toBeNull();
  });
});
