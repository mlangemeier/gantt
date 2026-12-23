import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Task } from './gantt/types';
import { TaskProgressCircles } from './TaskProgressCircles';

describe('TaskProgressCircles', () => {
  it('shows one progress circle for every theoretical and real layer', () => {
    const task: Task = {
      id: 'task-1',
      name: 'YOAN',
      layers: [
        {
          id: 'forecast-v1',
          type: 'theoretique',
          startDate: new Date(2026, 0, 14),
          endDate: new Date(2026, 0, 15),
          progress: 100,
        },
        {
          id: 'actual',
          type: 'reel',
          startDate: new Date(2026, 0, 14),
          endDate: new Date(2026, 0, 15),
          progress: 100,
        },
        {
          id: 'forecast-v2',
          type: 'theoretique',
          startDate: new Date(2026, 0, 24),
          endDate: new Date(2026, 0, 31),
          progress: 0,
          supersedesLayerId: 'forecast-v1',
        },
      ],
    };

    render(<TaskProgressCircles task={task} tasks={[task]} />);

    expect(screen.getByRole('img', { name: 'Prévision théorique de YOAN : 100%' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Progression de YOAN : 100%' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Prévision théorique 2 de YOAN : 0%' })).toBeDefined();
  });

  it('shows every theoretical deadline when actual progress also exists', () => {
    const task: Task = {
      id: 'task-1',
      name: 'YOAN',
      layers: [
        {
          id: 'deadline-1',
          type: 'theoretique',
          startDate: new Date(2026, 0, 14),
          endDate: new Date(2026, 0, 15),
          progress: 100,
        },
        {
          id: 'deadline-2',
          type: 'theoretique',
          startDate: new Date(2026, 0, 24),
          endDate: new Date(2026, 0, 31),
          progress: 0,
        },
        {
          id: 'actual',
          type: 'reel',
          startDate: new Date(2026, 0, 14),
          endDate: new Date(2026, 0, 15),
          progress: 100,
        },
      ],
    };

    render(<TaskProgressCircles task={task} tasks={[task]} />);

    expect(screen.getByRole('img', { name: 'Prévision théorique de YOAN : 100%' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Prévision théorique 2 de YOAN : 0%' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Progression de YOAN : 100%' })).toBeDefined();
  });

  it('counts a converted theoretical bar and its real bar as one progress circle', () => {
    const task: Task = {
      id: 'task-1',
      name: 'YOAN',
      layers: [
        {
          id: 'real-v1-initial-theorique',
          type: 'theoretique',
          startDate: new Date(2026, 0, 14),
          endDate: new Date(2026, 0, 15),
          progress: 0,
        },
        {
          id: 'real-v1',
          type: 'reel',
          startDate: new Date(2026, 0, 14),
          endDate: new Date(2026, 0, 15),
          progress: 100,
        },
        {
          id: 'forecast-v2',
          type: 'theoretique',
          startDate: new Date(2026, 0, 24),
          endDate: new Date(2026, 0, 31),
          progress: 23,
          supersedesLayerId: 'real-v1-initial-theorique',
        },
        {
          id: 'forecast-v3',
          type: 'theoretique',
          startDate: new Date(2026, 1, 4),
          endDate: new Date(2026, 1, 11),
          progress: 0,
          supersedesLayerId: 'forecast-v2',
        },
      ],
    };

    render(<TaskProgressCircles task={task} tasks={[task]} />);

    expect(screen.getByRole('img', { name: 'Prévision théorique de YOAN : 23%' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Progression de YOAN : 100%' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Prévision théorique 2 de YOAN : 0%' })).toBeDefined();
    expect(screen.getAllByRole('img')).toHaveLength(3);
  });

  it('shows each theoretical bar when there is no real layer', () => {
    const task: Task = {
      id: 'task-1',
      name: 'YOAN',
      layers: [
        {
          id: 'deadline-1',
          type: 'theoretique',
          startDate: new Date(2026, 0, 14),
          endDate: new Date(2026, 0, 15),
          progress: 100,
        },
        {
          id: 'deadline-2',
          type: 'theoretique',
          startDate: new Date(2026, 0, 24),
          endDate: new Date(2026, 0, 31),
          progress: 0,
        },
      ],
    };

    render(<TaskProgressCircles task={task} tasks={[task]} />);

    expect(screen.getByRole('img', { name: 'Prévision théorique de YOAN : 100%' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Prévision théorique 2 de YOAN : 0%' })).toBeDefined();
  });
});
