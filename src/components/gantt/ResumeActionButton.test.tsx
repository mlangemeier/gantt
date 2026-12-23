import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Project, Task } from './types';
import { ResumeActionButton } from './ResumeActionButton';

describe('ResumeActionButton', () => {
  it('shows real progress instead of theoretical progress in the summary', () => {
    const project: Project = { id: 'project-1', name: 'Projet', collapsed: false };
    const tasks: Task[] = [
      {
        id: 'in-progress-task',
        name: 'Task in progress',
        projectId: project.id,
        layers: [
          {
            id: 'theoretical-layer',
            type: 'theoretique',
            startDate: new Date(2026, 0, 1),
            endDate: new Date(2026, 0, 2),
            progress: 0,
          },
          {
            id: 'real-layer',
            type: 'reel',
            startDate: new Date(2026, 0, 1),
            endDate: new Date(2026, 0, 2),
            progress: 50,
          },
        ],
      },
    ];

    render(<ResumeActionButton tasks={tasks} projects={[project]} onSelectItem={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Résumé des tâches' }));

    expect(screen.getByRole('dialog', { name: 'Résumé' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Done' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'In progress' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'To do' })).toBeTruthy();
    expect(screen.getByText('Projet › Task in progress')).toBeTruthy();
    expect(screen.getByText('(Réel)')).toBeTruthy();
    expect(screen.queryByText('(Théorique)')).toBeNull();
    expect(screen.getByText('Total : 1 élément')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'To do' }).parentElement?.textContent).toContain(
      '0'
    );
  });

  it('puts both duplicate Remonter subtasks in Done using their real progress', () => {
    const project: Project = { id: 'mecanique', name: 'MECANIQUE', collapsed: false };
    const layer = (id: string, type: 'theoretique' | 'reel', progress: number) => ({
      id,
      type,
      startDate: new Date(2026, 0, 1),
      endDate: new Date(2026, 0, 2),
      progress,
    });
    const moduleTasks: Task[] = [
      {
        id: 'sample-wheel',
        name: 'Module SampleWheel',
        projectId: project.id,
        layers: [],
      },
      {
        id: 'incubator',
        name: 'Module Incubateur',
        projectId: project.id,
        layers: [],
      },
    ];
    const remonterTasks: Task[] = [
      {
        id: 'remonter-wheel',
        name: 'Remonter',
        projectId: project.id,
        parentId: 'sample-wheel',
        layers: [layer('wheel-plan', 'theoretique', 0), layer('wheel-real', 'reel', 100)],
      },
      {
        id: 'remonter-incubator',
        name: 'Remonter',
        projectId: project.id,
        parentId: 'incubator',
        layers: [layer('incubator-plan', 'theoretique', 0), layer('incubator-real', 'reel', 100)],
      },
    ];
    const tasks = [...moduleTasks, ...remonterTasks];

    render(<ResumeActionButton tasks={tasks} projects={[project]} onSelectItem={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Résumé des tâches' }));

    expect(
      screen.getByRole('button', {
        name: 'Ouvrir MECANIQUE › Module SampleWheel › Remonter — 100% (Réel)',
      })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: 'Ouvrir MECANIQUE › Module Incubateur › Remonter — 100% (Réel)',
      })
    ).toBeTruthy();
    expect(screen.queryByText('(Théorique)')).toBeNull();
    expect(screen.getByRole('heading', { name: 'To do' }).parentElement?.textContent).toContain(
      '0'
    );
  });

  it('closes the summary and selects the corresponding task layer', () => {
    const project: Project = { id: 'project-1', name: 'Projet', collapsed: true };
    const tasks: Task[] = [
      {
        id: 'task-1',
        name: 'MP89 SW 1.26',
        projectId: project.id,
        layers: [
          {
            id: 'theoretical-layer',
            type: 'theoretique',
            startDate: new Date(2026, 0, 1),
            endDate: new Date(2026, 0, 2),
            progress: 0,
          },
        ],
      },
    ];
    const onSelectItem = vi.fn();

    render(<ResumeActionButton tasks={tasks} projects={[project]} onSelectItem={onSelectItem} />);
    fireEvent.click(screen.getByRole('button', { name: 'Résumé des tâches' }));
    fireEvent.click(screen.getByRole('button', { name: /Ouvrir Projet › MP89 SW 1.26/ }));

    expect(screen.queryByRole('dialog', { name: 'Résumé' })).toBeNull();
    expect(onSelectItem).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'task-1', layerId: 'theoretical-layer' })
    );
  });

  it('navigates to the matching layer when selecting a second bar', () => {
    const project: Project = { id: 'project-1', name: 'HOLIDAYS', collapsed: false };
    const task: Task = {
      id: 'task-1',
      name: 'YOAN',
      projectId: project.id,
      layers: [
        {
          id: 'real-first',
          type: 'reel',
          startDate: new Date(2026, 0, 1),
          endDate: new Date(2026, 0, 2),
          progress: 100,
        },
        {
          id: 'real-second',
          type: 'reel',
          startDate: new Date(2026, 0, 3),
          endDate: new Date(2026, 0, 4),
          progress: 23,
        },
      ],
    };
    const onSelectItem = vi.fn();

    render(
      <ResumeActionButton tasks={[task]} projects={[project]} onSelectItem={onSelectItem} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Résumé des tâches' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Ouvrir HOLIDAYS › YOAN — Barre 2/ })
    );

    expect(onSelectItem).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'task-1', layerId: 'real-second', progress: 23 })
    );
  });
});
