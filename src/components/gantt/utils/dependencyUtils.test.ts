import { describe, it, expect } from 'vitest'
import { startOfDay } from 'date-fns'
import {
  getEffectiveDates,
  propagateDependencies,
  syncTheoreticalDependenciesToRealLayers,
} from './dependencyUtils'
import type { Task, TaskLayer } from '../types'

// Helper to create fixed dates (avoiding timezone issues)
const d = (year: number, month: number, day: number) => startOfDay(new Date(year, month - 1, day))

// Helper to compare dates by timestamp (timezone-agnostic)
const expectDateEqual = (actual: Date, expected: Date) => {
  expect(actual.getTime()).toBe(expected.getTime())
}

// Helper to create a test task with layers
const createTask = (id: string, layers: Partial<TaskLayer>[]): Task => ({
  id,
  name: `Task ${id}`,
  projectId: 'project-1',
  layers: layers.map((l, i) => ({
    id: l.id ?? `${id}-layer-${i}`,
    type: l.type ?? 'theoretique',
    startDate: l.startDate ?? d(2026, 1, 1),
    endDate: l.endDate ?? d(2026, 1, 10),
    progress: l.progress ?? 0,
    color: l.color,
    notes: l.notes ?? '',
    dependencies: l.dependencies ?? [],
    customLabel: l.customLabel,
    warningStartDate: l.warningStartDate,
    warningEndDate: l.warningEndDate,
    warningNote: l.warningNote,
  })),
})

describe('dependencyUtils', () => {
  describe('syncTheoreticalDependenciesToRealLayers', () => {
    it('keeps theoretical links and mirrors them only between real layers', () => {
      const theoreticalDependency = { targetLayerId: 'source-theoretical', type: 'FS' as const, offset: 0 }
      const tasks = [
        createTask('source', [
          { id: 'source-theoretical', type: 'theoretique' },
          { id: 'source-real', type: 'reel' },
        ]),
        createTask('dependent', [
          {
            id: 'dependent-theoretical',
            type: 'theoretique',
            dependencies: [theoreticalDependency],
          },
          {
            id: 'dependent-real',
            type: 'reel',
            dependencies: [theoreticalDependency],
          },
        ]),
      ]

      const result = syncTheoreticalDependenciesToRealLayers(tasks)
      const dependent = result.find(task => task.id === 'dependent')!

      expect(dependent.layers[0].dependencies).toEqual([theoreticalDependency])
      expect(dependent.layers[1].dependencies).toEqual([
        { ...theoreticalDependency, targetLayerId: 'source-real' },
      ])
    })
  })

  describe('getEffectiveDates', () => {
    it('should return original dates when no dependencies', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
      ]

      const result = getEffectiveDates('task-1', 'layer-1', tasks)
      expectDateEqual(result.start, d(2026, 1, 1))
      expectDateEqual(result.end, d(2026, 1, 10))
    })

    it('should apply FS (Finish-Start) dependency with offset', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15),
            dependencies: [{ targetLayerId: 'layer-1', type: 'FS', offset: 0 }],
          },
        ]),
      ]

      const result = getEffectiveDates('task-2', 'layer-2', tasks)
      // FS: task-2 starts after task-1 ends + 1 day = 2026-01-11
      expectDateEqual(result.start, d(2026, 1, 11))
      // End date unchanged (getEffectiveDates only modifies start for FS)
      expectDateEqual(result.end, d(2026, 1, 15))
    })

    it('should apply FS dependency with positive offset', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15),
            dependencies: [{ targetLayerId: 'layer-1', type: 'FS', offset: 2 }],
          },
        ]),
      ]

      const result = getEffectiveDates('task-2', 'layer-2', tasks)
      // FS + offset 2: task-2 starts after task-1 ends + 1 + 2 = 2026-01-13
      expectDateEqual(result.start, d(2026, 1, 13))
    })

    it('should apply SS (Start-Start) dependency', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15),
            dependencies: [{ targetLayerId: 'layer-1', type: 'SS', offset: 3 }],
          },
        ]),
      ]

      const result = getEffectiveDates('task-2', 'layer-2', tasks)
      // SS + offset 3: task-2 starts at task-1 start + 3 = 2026-01-04
      // But original start (Jan 5) is later, so it stays at Jan 5 (dependency doesn't move backward)
      expectDateEqual(result.start, d(2026, 1, 5))
      // End date unchanged
      expectDateEqual(result.end, d(2026, 1, 15))
    })

    it('should apply FF (Finish-Finish) dependency', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15),
            dependencies: [{ targetLayerId: 'layer-1', type: 'FF', offset: 2 }],
          },
        ]),
      ]

      const result = getEffectiveDates('task-2', 'layer-2', tasks)
      // FF + offset 2: task-2 ends at task-1 end + 2 = 2026-01-12
      // But original end (Jan 15) is later, so it stays at Jan 15 (dependency doesn't move backward)
      expectDateEqual(result.end, d(2026, 1, 15))
      // Start date unchanged
      expectDateEqual(result.start, d(2026, 1, 5))
    })

    it('should apply SF (Start-Finish) dependency', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15),
            dependencies: [{ targetLayerId: 'layer-1', type: 'SF', offset: 1 }],
          },
        ]),
      ]

      const result = getEffectiveDates('task-2', 'layer-2', tasks)
      // SF + offset 1: task-2 ends at task-1 start + 1 + 1 = 2026-01-03
      // But original end (Jan 15) is later, so it stays at Jan 15 (dependency doesn't move backward)
      expectDateEqual(result.end, d(2026, 1, 15))
      // Start date unchanged
      expectDateEqual(result.start, d(2026, 1, 5))
    })

    it('should not move dates backward when dependency is earlier', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 20), endDate: d(2026, 1, 30) },
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 1),
            endDate: d(2026, 1, 10),
            dependencies: [{ targetLayerId: 'layer-1', type: 'FS', offset: 0 }],
          },
        ]),
      ]

      const result = getEffectiveDates('task-2', 'layer-2', tasks)
      // task-2 already starts before the dependency would require, so it should move forward
      expectDateEqual(result.start, d(2026, 1, 31))
    })

    it('should handle multiple dependencies taking the maximum constraint', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
        createTask('task-2', [
          { id: 'layer-2', startDate: d(2026, 1, 15), endDate: d(2026, 1, 20) },
        ]),
        createTask('task-3', [
          {
            id: 'layer-3',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15),
            dependencies: [
              { targetLayerId: 'layer-1', type: 'FS', offset: 0 }, // requires start >= 2026-01-11
              { targetLayerId: 'layer-2', type: 'FS', offset: 0 }, // requires start >= 2026-01-21
            ],
          },
        ]),
      ]

      const result = getEffectiveDates('task-3', 'layer-3', tasks)
      // Should take the maximum: 2026-01-21
      expectDateEqual(result.start, d(2026, 1, 21))
    })

    it('should ignore missing target layers', () => {
      const tasks = [
        createTask('task-1', [
          {
            id: 'layer-1',
            startDate: d(2026, 1, 1),
            endDate: d(2026, 1, 10),
            dependencies: [{ targetLayerId: 'non-existent', type: 'FS', offset: 0 }],
          },
        ]),
      ]

      const result = getEffectiveDates('task-1', 'layer-1', tasks)
      // Should return original dates when dependency target not found
      expectDateEqual(result.start, d(2026, 1, 1))
      expectDateEqual(result.end, d(2026, 1, 10))
    })
  })

  describe('propagateDependencies', () => {
    it('should propagate FS dependency chain', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15),
            dependencies: [{ targetLayerId: 'layer-1', type: 'FS', offset: 0 }],
          },
        ]),
        createTask('task-3', [
          {
            id: 'layer-3',
            startDate: d(2026, 1, 10),
            endDate: d(2026, 1, 20),
            dependencies: [{ targetLayerId: 'layer-2', type: 'FS', offset: 0 }],
          },
        ]),
      ]

      const result = propagateDependencies(tasks)

      // task-1: unchanged
      expectDateEqual(result.find(t => t.id === 'task-1')!.layers[0].startDate, d(2026, 1, 1))

      // task-2: moved to start after task-1 ends + 1
      expectDateEqual(result.find(t => t.id === 'task-2')!.layers[0].startDate, d(2026, 1, 11))

      // task-3: moved to start after task-2 ends + 1 (task-2 now ends 2026-01-21)
      expectDateEqual(result.find(t => t.id === 'task-3')!.layers[0].startDate, d(2026, 1, 22))
    })

    it('should handle tasks with multiple layers', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1a', type: 'theoretique', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
          { id: 'layer-1b', type: 'reel', startDate: d(2026, 1, 3), endDate: d(2026, 1, 12) },
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15),
            dependencies: [{ targetLayerId: 'layer-1a', type: 'FS', offset: 0 }],
          },
        ]),
      ]

      const result = propagateDependencies(tasks)

      // Only the dependent layer should be moved
      expectDateEqual(result.find(t => t.id === 'task-2')!.layers[0].startDate, d(2026, 1, 11))
    })

    it('should not modify tasks without dependencies', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) },
        ]),
        createTask('task-2', [
          { id: 'layer-2', startDate: d(2026, 1, 15), endDate: d(2026, 1, 25) },
        ]),
      ]

      const result = propagateDependencies(tasks)

      expectDateEqual(result[0].layers[0].startDate, d(2026, 1, 1))
      expectDateEqual(result[1].layers[0].startDate, d(2026, 1, 15))
    })

    it('should preserve layer duration when moving', () => {
      const tasks = [
        createTask('task-1', [
          { id: 'layer-1', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10) }, // 9 days
        ]),
        createTask('task-2', [
          {
            id: 'layer-2',
            startDate: d(2026, 1, 5),
            endDate: d(2026, 1, 15), // 10 days
            dependencies: [{ targetLayerId: 'layer-1', type: 'FS', offset: 0 }],
          },
        ]),
      ]

      const result = propagateDependencies(tasks)
      const movedLayer = result.find(t => t.id === 'task-2')!.layers[0]

      // Duration should be preserved: 10 days
      const duration = movedLayer.endDate.getTime() - movedLayer.startDate.getTime()
      const expectedDuration = 10 * 24 * 60 * 60 * 1000
      expect(duration).toBe(expectedDuration)
    })

    it('should converge after multiple iterations for complex chains', () => {
      // Create a longer chain that needs multiple passes
      const tasks = Array.from({ length: 5 }, (_, i) =>
        createTask(`task-${i + 1}`, [
          {
            id: `layer-${i + 1}`,
            startDate: d(2026, 1, i * 3 + 1),
            endDate: d(2026, 1, i * 3 + 5),
            dependencies: i > 0 ? [{ targetLayerId: `layer-${i}`, type: 'FS', offset: 0 }] : [],
          },
        ])
      )

      const result = propagateDependencies(tasks)

      // Each task should be positioned after the previous one
      for (let i = 1; i < 5; i++) {
        const prevEnd = result[i - 1].layers[0].endDate
        const currStart = result[i].layers[0].startDate
        expect(currStart.getTime()).toBe(prevEnd.getTime() + 24 * 60 * 60 * 1000) // +1 day
      }
    })
  })
})