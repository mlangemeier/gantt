import { describe, expect, it } from 'vitest';
import type { Project, Task } from '../types';
import { getProjectSafetyMarginDays } from './safetyMarginUtils';

const createProject = (id: string): Project => ({
  id,
  name: id,
  collapsed: false,
  startLayerIds: [`${id}-start`],
  finishLayerIds: [`${id}-finish`],
});

const createMarkerTask = (
  projectId: string,
  marker: 'start' | 'finish',
  date: Date
): Task => ({
  id: `${projectId}-${marker}-task`,
  name: `${marker} marker`,
  projectId,
  layers: [
    {
      id: `${projectId}-${marker}`,
      type: 'theoretique',
      startDate: date,
      endDate: date,
      progress: 0,
    },
  ],
});

describe('getProjectSafetyMarginDays', () => {
  it('calculates 10% from only the requested project range', () => {
    const project = createProject('project-1');
    const otherProject = createProject('project-2');
    const tasks = [
      createMarkerTask('project-1', 'start', new Date(2026, 0, 5)),
      createMarkerTask('project-1', 'finish', new Date(2026, 1, 13)),
      createMarkerTask('project-2', 'start', new Date(2025, 0, 1)),
      createMarkerTask('project-2', 'finish', new Date(2027, 0, 1)),
    ];

    expect(getProjectSafetyMarginDays(project, tasks, true)).toBe(3);
    expect(getProjectSafetyMarginDays(otherProject, tasks, true)).toBe(53);
  });

  it('uses 10% rather than increasing the rate for a short project', () => {
    const project = createProject('short-project');
    const tasks = [
      createMarkerTask('short-project', 'start', new Date(2026, 0, 5)),
      createMarkerTask('short-project', 'finish', new Date(2026, 0, 16)),
    ];

    expect(getProjectSafetyMarginDays(project, tasks, true)).toBe(1);
  });

  it('rounds a fractional safety day up to one full working day', () => {
    const project = createProject('four-day-project');
    const tasks = [
      createMarkerTask('four-day-project', 'start', new Date(2026, 0, 5)),
      createMarkerTask('four-day-project', 'finish', new Date(2026, 0, 8)),
    ];

    expect(getProjectSafetyMarginDays(project, tasks, true)).toBe(1);
  });

  it('returns no margin when disabled or when project markers are missing', () => {
    const project = createProject('project-1');

    expect(getProjectSafetyMarginDays(project, [], true)).toBe(0);
    expect(
      getProjectSafetyMarginDays(
        { ...project, startLayerIds: [], finishLayerIds: [] },
        [],
        true
      )
    ).toBe(0);
    expect(getProjectSafetyMarginDays(project, [], false)).toBe(0);
  });
});
