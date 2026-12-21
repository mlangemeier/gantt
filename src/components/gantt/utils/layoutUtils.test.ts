import { describe, it, expect } from 'vitest'
import { startOfDay } from 'date-fns'
import {
  getBarStyle,
  getOrganizedRows,
  calculateTotalHeight,
  getTaskAbsoluteY,
  getProjectDateRange,
  getProjectProgress,
  getGlobalProjectProgress,
  getTaskProgressCircles,
  getTaskProgress,
  getTaskColor,
  getLayerSortedIndex,
  getLayerVerticalOffset,
} from './layoutUtils'
import type { Task, Project, TaskLayer } from '../types'

const DAY_WIDTH = 38
const ROW_HEIGHT = 40
const PROJECT_ROW_HEIGHT = 36

const d = (year: number, month: number, day: number) => startOfDay(new Date(year, month - 1, day))

const createLayer = (overrides: Partial<TaskLayer> = {}): TaskLayer => ({
  id: 'layer-1',
  type: 'theoretique',
  startDate: d(2026, 1, 1),
  endDate: d(2026, 1, 10),
  progress: 0,
  notes: '',
  dependencies: [],
  ...overrides,
})

const createTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  name: 'Test Task',
  projectId: 'project-1',
  layers: [createLayer()],
  parentId: undefined,
  subtaskCollapsed: false,
  ...overrides,
})

const createProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'project-1',
  name: 'Test Project',
  collapsed: false,
  startLayerIds: [],
  finishLayerIds: [],
  ...overrides,
})

describe('layoutUtils', () => {
  describe('getBarStyle', () => {
    it('should calculate correct position and width', () => {
      const rangeStart = startOfDay(new Date('2026-01-01'))
      const start = startOfDay(new Date('2026-01-01'))
      const end = startOfDay(new Date('2026-01-05')) // 4 days duration

      const result = getBarStyle(start, end, rangeStart)

      expect(result.left).toBe(0) // Same as range start
      expect(result.width).toBe(5 * DAY_WIDTH) // 5 days inclusive
    })

    it('should calculate offset for later start date', () => {
      const rangeStart = startOfDay(new Date('2026-01-01'))
      const start = startOfDay(new Date('2026-01-05')) // 4 days after range start
      const end = startOfDay(new Date('2026-01-10'))

      const result = getBarStyle(start, end, rangeStart)

      expect(result.left).toBe(4 * DAY_WIDTH)
      expect(result.width).toBe(6 * DAY_WIDTH)
    })

    it('should handle single day task', () => {
      const rangeStart = startOfDay(new Date('2026-01-01'))
      const date = startOfDay(new Date('2026-01-05'))

      const result = getBarStyle(date, date, rangeStart)

      expect(result.left).toBe(4 * DAY_WIDTH)
      expect(result.width).toBe(DAY_WIDTH)
    })

    it('positions an hourly task using its exact start and one-hour minimum width', () => {
      const rangeStart = new Date(2026, 0, 5, 0);
      const start = new Date(2026, 0, 5, 9);
      const end = new Date(2026, 0, 5, 12);
      expect(getBarStyle(start, end, rangeStart, 24 * 48, true)).toEqual({
        left: 9 * 48,
        width: 3 * 48,
      });
      expect(getBarStyle(start, start, rangeStart, 24 * 48, true).width).toBe(48);
    })

    it('should apply the active timeline scale to the bar geometry', () => {
      const rangeStart = startOfDay(new Date('2026-01-01'))
      const result = getBarStyle(
        startOfDay(new Date('2026-01-03')),
        startOfDay(new Date('2026-01-04')),
        rangeStart,
        5
      )

      expect(result.left).toBe(10)
      expect(result.width).toBe(10)
    })

    it('keeps bars aligned to calendar-day columns across daylight-saving dates', () => {
      const rangeStart = new Date(2026, 2, 28)
      const start = new Date(2026, 2, 29)
      const end = new Date(2026, 2, 30)

      expect(getBarStyle(start, end, rangeStart, 38)).toEqual({ left: 38, width: 76 })
      expect(getBarStyle(start, end, rangeStart, 64 / 7)).toEqual({
        left: 64 / 7,
        width: (64 / 7) * 2,
      })
      expect(getBarStyle(start, end, rangeStart, 1.25)).toEqual({ left: 1.25, width: 2.5 })
    })
  })

  describe('getOrganizedRows', () => {
    it('should organize projects with tasks', () => {
      const tasks = [
        createTask({ id: 'task-1', projectId: 'project-1' }),
        createTask({ id: 'task-2', projectId: 'project-1' }),
      ]
      const projects = [
        createProject({ id: 'project-1', collapsed: false }),
      ]

      const result = getOrganizedRows(tasks, projects)

      expect(result).toHaveLength(3) // 1 project + 2 tasks
      expect(result[0].type).toBe('project')
      expect(result[0].project?.id).toBe('project-1')
      expect(result[1].type).toBe('task')
      expect(result[1].task?.id).toBe('task-1')
      expect(result[2].type).toBe('task')
      expect(result[2].task?.id).toBe('task-2')
    })

    it('should not include tasks for collapsed projects', () => {
      const tasks = [
        createTask({ id: 'task-1', projectId: 'project-1' }),
      ]
      const projects = [
        createProject({ id: 'project-1', collapsed: true }),
      ]

      const result = getOrganizedRows(tasks, projects)

      expect(result).toHaveLength(1) // Only project row
      expect(result[0].type).toBe('project')
    })

    it('should include subtasks for non-collapsed parent tasks', () => {
      const tasks = [
        createTask({ id: 'task-1', parentId: undefined, subtaskCollapsed: false }),
        createTask({ id: 'subtask-1', parentId: 'task-1' }),
        createTask({ id: 'subtask-2', parentId: 'task-1' }),
      ]
      const projects = [createProject({ id: 'project-1', collapsed: false })]

      const result = getOrganizedRows(tasks, projects)

      expect(result).toHaveLength(4) // 1 project + 1 task + 2 subtasks
      expect(result[1].type).toBe('task')
      expect(result[2].type).toBe('subtask')
      expect(result[3].type).toBe('subtask')
      expect(result[2].depth).toBe(1)
      expect(result[3].depth).toBe(1)
    })

    it('should not include subtasks for collapsed parent tasks', () => {
      const tasks = [
        createTask({ id: 'task-1', parentId: undefined, subtaskCollapsed: true }),
        createTask({ id: 'subtask-1', parentId: 'task-1' }),
      ]
      const projects = [createProject({ id: 'project-1', collapsed: false })]

      const result = getOrganizedRows(tasks, projects)

      expect(result).toHaveLength(2) // 1 project + 1 task (no subtasks)
      expect(result[1].type).toBe('task')
    })
  })

  describe('calculateTotalHeight', () => {
    it('should calculate height for project and tasks', () => {
      const rows = [
        { type: 'project' as const, project: createProject() },
        { type: 'task' as const, task: createTask() },
        { type: 'task' as const, task: createTask({ id: 'task-2' }) },
      ]

      const height = calculateTotalHeight(rows)

      expect(height).toBe(PROJECT_ROW_HEIGHT + 2 * ROW_HEIGHT)
    })

    it('should handle empty rows', () => {
      expect(calculateTotalHeight([])).toBe(0)
    })
  })

  describe('getTaskAbsoluteY', () => {
    it('should return correct Y position for task', () => {
      const tasks = [
        createTask({ id: 'task-1' }),
        createTask({ id: 'task-2' }),
        createTask({ id: 'task-3' }),
      ]
      const projects = [createProject({ id: 'project-1', collapsed: false })]

      const rows = getOrganizedRows(tasks, projects)

      // task-1 is at index 1 (after project row)
      const y1 = getTaskAbsoluteY('task-1', rows)
      expect(y1).toBe(PROJECT_ROW_HEIGHT + ROW_HEIGHT / 2)

      // task-2 is at index 2
      const y2 = getTaskAbsoluteY('task-2', rows)
      expect(y2).toBe(PROJECT_ROW_HEIGHT + 1.5 * ROW_HEIGHT)

      // task-3 is at index 3
      const y3 = getTaskAbsoluteY('task-3', rows)
      expect(y3).toBe(PROJECT_ROW_HEIGHT + 2.5 * ROW_HEIGHT)
    })

    it('should return 0 for non-existent task', () => {
      const rows = [{ type: 'project' as const, project: createProject() }]
      const y = getTaskAbsoluteY('non-existent', rows)
      expect(y).toBe(0)
    })
  })

  describe('getProjectDateRange', () => {
    it('should return date range for project with tasks', () => {
      const tasks = [
        createTask({ id: 'task-1', projectId: 'project-1', layers: [createLayer({ startDate: startOfDay(new Date('2026-01-01')), endDate: startOfDay(new Date('2026-01-10')) })] }),
        createTask({ id: 'task-2', projectId: 'project-1', layers: [createLayer({ startDate: startOfDay(new Date('2026-01-05')), endDate: startOfDay(new Date('2026-01-15')) })] }),
      ]
      const range = getProjectDateRange('project-1', tasks)

      expect(range).not.toBeNull()
      expect(range?.start).toEqual(startOfDay(new Date('2026-01-01')))
      expect(range?.end).toEqual(startOfDay(new Date('2026-01-15')))
    })

    it('should return null for project with no tasks', () => {
      const tasks: Task[] = []
      const range = getProjectDateRange('project-1', tasks)

      expect(range).toBeNull()
    })

    it('should include subtasks in date range', () => {
      const tasks = [
        createTask({ id: 'task-1', projectId: 'project-1', layers: [createLayer({ startDate: startOfDay(new Date('2026-01-10')), endDate: startOfDay(new Date('2026-01-20')) })] }),
        createTask({ id: 'subtask-1', parentId: 'task-1', projectId: 'project-1', layers: [createLayer({ startDate: startOfDay(new Date('2026-01-01')), endDate: startOfDay(new Date('2026-01-05')) })] }),
      ]
      const range = getProjectDateRange('project-1', tasks)

      expect(range).not.toBeNull()
      expect(range?.start).toEqual(startOfDay(new Date('2026-01-01'))) // subtask starts earlier
      expect(range?.end).toEqual(startOfDay(new Date('2026-01-20')))
    })

    it('should prefer real layers over theoretical', () => {
      const tasks = [
        createTask({
          id: 'task-1',
          projectId: 'project-1',
          layers: [
            createLayer({ type: 'theoretique', startDate: startOfDay(new Date('2026-01-01')), endDate: startOfDay(new Date('2026-01-20')) }),
            createLayer({ type: 'reel', startDate: startOfDay(new Date('2026-01-05')), endDate: startOfDay(new Date('2026-01-15')), id: 'layer-reel' }),
          ],
        }),
      ]
      const range = getProjectDateRange('project-1', tasks)

      expect(range).not.toBeNull()
      // Should use real layer dates
      expect(range?.start).toEqual(startOfDay(new Date('2026-01-05')))
      expect(range?.end).toEqual(startOfDay(new Date('2026-01-15')))
    })
  })

  describe('getProjectProgress', () => {
    it('should calculate average progress', () => {
      const tasks = [
        createTask({ id: 'task-1', projectId: 'project-1', layers: [createLayer({ progress: 50 })] }),
        createTask({ id: 'task-2', projectId: 'project-1', layers: [createLayer({ progress: 100 })] }),
      ]
      const progress = getProjectProgress('project-1', tasks)

      expect(progress).toBe(75) // (50 + 100) / 2
    })

    it('should return null for project with no tasks', () => {
      const progress = getProjectProgress('project-1', [])
      expect(progress).toBeNull()
    })

    it('includes real and active theoretical progress indicators', () => {
      const tasks = [
        createTask({
          id: 'task-1',
          projectId: 'project-1',
          layers: [
            createLayer({ type: 'theoretique', progress: 100 }),
            createLayer({ type: 'reel', progress: 50, id: 'layer-reel' }),
          ],
        }),
      ]
      const progress = getProjectProgress('project-1', tasks)

      expect(progress).toBe(75)
    })

    it('averages every real bar progress when a task has multiple real layers', () => {
      const task = createTask({
        id: 'task-1',
        projectId: 'project-1',
        layers: [
          createLayer({ id: 'real-1', type: 'reel', progress: 100 }),
          createLayer({
            id: 'real-2',
            type: 'reel',
            startDate: d(2026, 1, 15),
            progress: 23,
          }),
        ],
      })

      expect(getProjectProgress('project-1', [task])).toBe(61.5)
    })
  })

  describe('getTaskProgress', () => {
    it('averages all subtasks instead of the parent task progress', () => {
      const parent = createTask({
        id: 'parent',
        layers: [createLayer({ progress: 90 })],
      })
      const tasks = [
        parent,
        createTask({
          id: 'subtask-1',
          parentId: parent.id,
          layers: [createLayer({ id: 'layer-1', progress: 50 })],
        }),
        createTask({
          id: 'subtask-2',
          parentId: parent.id,
          layers: [createLayer({ id: 'layer-2', progress: 100 })],
        }),
        createTask({
          id: 'subtask-without-progress',
          parentId: parent.id,
          layers: [],
        }),
      ]

      expect(getTaskProgress(parent, tasks)).toBe(50)
    })

    it('uses the real progress for a task without subtasks', () => {
      const task = createTask({
        layers: [
          createLayer({ type: 'theoretique', progress: 100 }),
          createLayer({ id: 'real-layer', type: 'reel', progress: 40 }),
        ],
      })

      expect(getTaskProgress(task, [task])).toBe(40)
    })

    it('returns one progress indicator per real layer in chronological order', () => {
      const task = createTask({
        layers: [
          createLayer({
            id: 'later',
            type: 'reel',
            startDate: d(2026, 1, 15),
            progress: 23,
          }),
          createLayer({
            id: 'earlier',
            type: 'reel',
            startDate: d(2026, 1, 1),
            progress: 100,
          }),
        ],
      })

      expect(getTaskProgressCircles(task, [task]).map(circle => circle.progress)).toEqual([
        100,
        23,
      ])
    })
  })

  describe('getGlobalProjectProgress', () => {
    it('should calculate average across all projects', () => {
      const tasks = [
        createTask({ id: 'task-1', projectId: 'project-1', layers: [createLayer({ progress: 50 })] }),
        createTask({ id: 'task-2', projectId: 'project-2', layers: [createLayer({ progress: 100 })] }),
      ]
      const projects = [
        createProject({ id: 'project-1' }),
        createProject({ id: 'project-2' }),
      ]

      const progress = getGlobalProjectProgress(projects, tasks)

      expect(progress).toBe(75)
    })

    it('should return null for no projects', () => {
      const progress = getGlobalProjectProgress([], [])
      expect(progress).toBeNull()
    })
  })

  describe('getTaskColor', () => {
    it('should return consistent color for same task', () => {
      const tasks = [createTask({ id: 'task-1' }), createTask({ id: 'task-2' })]

      const color1 = getTaskColor(tasks[0], tasks)
      const color2 = getTaskColor(tasks[0], tasks)

      expect(color1).toBe(color2)
    })

    it('should return different colors for different tasks', () => {
      const tasks = [createTask({ id: 'task-1' }), createTask({ id: 'task-2' })]

      const color1 = getTaskColor(tasks[0], tasks)
      const color2 = getTaskColor(tasks[1], tasks)

      expect(color1).not.toBe(color2)
    })

    it('should use theoretical layer color if defined', () => {
      const tasks = [createTask({ id: 'task-1', layers: [{ id: 'layer-1', type: 'theoretique', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10), color: '#ff0000' }] })]

      const color = getTaskColor(tasks[0], tasks)
      expect(color).toBe('#ff0000')
    })

    it('should inherit color from parent theoretical layer for subtasks', () => {
      const parent = createTask({ id: 'parent', layers: [{ id: 'layer-1', type: 'theoretique', startDate: d(2026, 1, 1), endDate: d(2026, 1, 10), color: '#00ff00' }] })
      const child = createTask({ id: 'child', parentId: 'parent' })
      const tasks = [parent, child]

      const color = getTaskColor(child, tasks)
      expect(color).toBe('#00ff00')
    })
  })

  describe('getLayerSortedIndex', () => {
    it('should sort layers by duration descending', () => {
      const task = createTask({
        layers: [
          createLayer({ id: 'short', startDate: startOfDay(new Date('2026-01-01')), endDate: startOfDay(new Date('2026-01-03')) }), // 2 days
          createLayer({ id: 'long', startDate: startOfDay(new Date('2026-01-01')), endDate: startOfDay(new Date('2026-01-10')) }), // 9 days
          createLayer({ id: 'medium', startDate: startOfDay(new Date('2026-01-01')), endDate: startOfDay(new Date('2026-01-05')) }), // 4 days
        ],
      })

      expect(getLayerSortedIndex(task, 'long')).toBe(0) // Longest first
      expect(getLayerSortedIndex(task, 'medium')).toBe(1)
      expect(getLayerSortedIndex(task, 'short')).toBe(2) // Shortest last
    })
  })

  describe('getLayerVerticalOffset', () => {
    it('should return 0 for single layer type', () => {
      const task = createTask({
        layers: [createLayer({ type: 'theoretique' }), createLayer({ type: 'theoretique', id: 'layer-2' })],
      })

      const offset = getLayerVerticalOffset(task, 'layer-1')
      expect(offset).toBe(0)
    })

    it('should calculate offset for theoretical layer', () => {
      const task = createTask({
        layers: [
          createLayer({ type: 'theoretique' }),
          createLayer({ type: 'reel', id: 'layer-reel' }),
        ],
      })

      const offset = getLayerVerticalOffset(task, 'layer-1')
      // theoretical layer is on top (position 1), center offset from row center
      const layerHeight = (ROW_HEIGHT - 4) / 2
      const layerTop = 1
      const expected = layerTop + layerHeight / 2 - ROW_HEIGHT / 2
      expect(offset).toBe(expected)
    })

    it('should calculate offset for real layer', () => {
      const task = createTask({
        layers: [
          createLayer({ type: 'theoretique' }),
          createLayer({ type: 'reel', id: 'layer-reel' }),
        ],
      })

      const offset = getLayerVerticalOffset(task, 'layer-reel')
      const layerHeight = (ROW_HEIGHT - 4) / 2
      const layerTop = layerHeight + 3
      const expected = layerTop + layerHeight / 2 - ROW_HEIGHT / 2
      expect(offset).toBe(expected)
    })
  })
})