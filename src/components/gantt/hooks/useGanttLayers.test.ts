import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Task } from '../types';
import { useGanttLayers } from './useGanttLayers';

describe('useGanttLayers revisions', () => {
  it('creates a theoretical revision linked to the forecast it replaces', () => {
    const originalLayer = {
      id: 'forecast-v1',
      type: 'theoretique' as const,
      startDate: new Date('2026-01-14'),
      endDate: new Date('2026-01-15'),
      progress: 0,
    };
    const task: Task = {
      id: 'task-1',
      name: 'YOAN',
      layers: [originalLayer],
    };
    const onTasksChange = vi.fn();
    const { result } = renderHook(() =>
      useGanttLayers({
        tasks: [task],
        onTasksChange,
        hasDraggedRef: { current: false },
      })
    );

    act(() => result.current.handleEditLayer(task.id, originalLayer));
    let revision: ReturnType<typeof result.current.handleCreateRevision> = null;
    act(() => {
      revision = result.current.handleCreateRevision(false);
    });

    expect(revision).not.toBeNull();
    expect(revision!.layer.type).toBe('theoretique');
    expect(revision!.layer.supersedesLayerId).toBe(originalLayer.id);
    expect(revision!.tasks[0].layers).toHaveLength(2);
    expect(onTasksChange).not.toHaveBeenCalled();
  });
});
