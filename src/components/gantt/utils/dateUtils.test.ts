import { describe, it, expect } from 'vitest'
import {
  toDate,
  normalizeLayer,
  normalizeTask,
  normalizeTasks,
  formatDateShort,
  formatDateISO,
  isSameDay,
  daysBetween,
  addDaysToDate,
  isWeekend,
  isToday,
} from './dateUtils'
import type { LayerType } from '../types'

describe('dateUtils', () => {
  describe('toDate', () => {
    it('should return the same Date object when given a Date', () => {
      const date = new Date('2026-01-01')
      expect(toDate(date)).toBe(date)
    })

    it('should return new Date for invalid Date', () => {
      const invalidDate = new Date('invalid')
      expect(toDate(invalidDate)).toBeInstanceOf(Date)
    })

    it('should parse ISO string correctly', () => {
      const result = toDate('2026-01-01T10:30:00.000Z')
      expect(result).toEqual(new Date('2026-01-01T10:30:00.000Z'))
    })

    it('should parse date-only string', () => {
      const result = toDate('2026-01-01')
      expect(result).toEqual(new Date('2026-01-01'))
    })

    it('should parse timestamp number', () => {
      const timestamp = new Date('2026-01-01').getTime()
      const result = toDate(timestamp)
      expect(result).toEqual(new Date('2026-01-01'))
    })

    it('should return current date for unknown types', () => {
      const result = toDate(null)
      expect(result).toBeInstanceOf(Date)
    })
  })

  describe('normalizeLayer', () => {
    it('should normalize a layer with all fields', () => {
      const rawLayer = {
        id: 'layer-1',
        type: 'theoretique' as LayerType,
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-01-10T00:00:00.000Z',
        hourly: true,
        progress: 50,
        color: '#ff0000',
        notes: 'Test notes',
        dependencies: [{ targetLayerId: 'layer-2', type: 'FS' as const, offset: 1 }],
        customLabel: 'Custom',
        warningStartDate: '2026-01-05T00:00:00.000Z',
        warningEndDate: '2026-01-15T00:00:00.000Z',
        warningNote: 'Warning note',
        supersedesLayerId: 'old-forecast',
      }

      const result = normalizeLayer(rawLayer)

      expect(result.id).toBe('layer-1')
      expect(result.type).toBe('theoretique')
      expect(result.startDate).toEqual(new Date('2026-01-01T00:00:00.000Z'))
      expect(result.endDate).toEqual(new Date('2026-01-10T00:00:00.000Z'))
      expect(result.hourly).toBe(true)
      expect(result.progress).toBe(50)
      expect(result.color).toBe('#ff0000')
      expect(result.notes).toBe('Test notes')
      expect(result.dependencies).toHaveLength(1)
      expect(result.customLabel).toBe('Custom')
      expect(result.warningStartDate).toEqual(new Date('2026-01-05T00:00:00.000Z'))
      expect(result.warningEndDate).toEqual(new Date('2026-01-15T00:00:00.000Z'))
      expect(result.warningNote).toBe('Warning note')
      expect(result.supersedesLayerId).toBe('old-forecast')
    })

    it('should provide defaults for missing fields', () => {
      const rawLayer = {
        id: 'layer-1',
        startDate: '2026-01-01',
        endDate: '2026-01-10',
      }

      const result = normalizeLayer(rawLayer)

      expect(result.type).toBe('theoretique')
      expect(result.progress).toBe(0)
      expect(result.color).toBeUndefined()
      expect(result.notes).toBe('')
      expect(result.dependencies).toEqual([])
      expect(result.customLabel).toBeUndefined()
      expect(result.warningStartDate).toBeUndefined()
      expect(result.warningEndDate).toBeUndefined()
      expect(result.warningNote).toBeUndefined()
    })

    it('should generate ID if missing', () => {
      const rawLayer = {
        startDate: '2026-01-01',
        endDate: '2026-01-10',
      }

      const result = normalizeLayer(rawLayer)
      expect(result.id).toMatch(/^layer-\d+$/)
    })

    it('should handle timestamp numbers for dates', () => {
      const rawLayer = {
        id: 'layer-1',
        startDate: new Date('2026-01-01').getTime(),
        endDate: new Date('2026-01-10').getTime(),
      }

      const result = normalizeLayer(rawLayer)
      expect(result.startDate).toEqual(new Date('2026-01-01'))
      expect(result.endDate).toEqual(new Date('2026-01-10'))
    })

    it('should clamp invalid dates to current date', () => {
      const rawLayer = {
        id: 'layer-1',
        startDate: 'invalid-date',
        endDate: 'also-invalid',
      }

      const result = normalizeLayer(rawLayer)
      expect(result.startDate).toBeInstanceOf(Date)
      expect(result.endDate).toBeInstanceOf(Date)
    })
  })

  describe('normalizeTask', () => {
    it('should normalize a task with all fields', () => {
      const rawTask = {
        id: 'task-1',
        name: 'Test Task',
        projectId: 'project-1',
        layers: [
          {
            id: 'layer-1',
            type: 'theoretique',
            startDate: '2026-01-01',
            endDate: '2026-01-10',
            progress: 0,
          },
        ],
        color: '#ff0000',
        parentId: 'parent-1',
        subtaskCollapsed: true,
      }

      const result = normalizeTask(rawTask)

      expect(result.id).toBe('task-1')
      expect(result.name).toBe('Test Task')
      expect(result.projectId).toBe('project-1')
      expect(result.color).toBe('#ff0000')
      expect(result.parentId).toBe('parent-1')
      expect(result.subtaskCollapsed).toBe(true)
      expect(result.layers).toHaveLength(1)
      expect(result.layers[0].startDate).toEqual(new Date('2026-01-01'))
    })

    it('should provide defaults for missing fields', () => {
      const rawTask = {}

      const result = normalizeTask(rawTask)

      expect(result.id).toMatch(/^task-\d+$/)
      expect(result.name).toBe('Nouvelle tâche')
      expect(result.projectId).toBeUndefined()
      expect(result.color).toBeUndefined()
      expect(result.parentId).toBeUndefined()
      expect(result.subtaskCollapsed).toBe(false)
      expect(result.layers).toHaveLength(1)
    })

    it('should preserve parentId and subtaskCollapsed for subtasks', () => {
      const rawTask = {
        id: 'subtask-1',
        name: 'Subtask',
        parentId: 'task-1',
        subtaskCollapsed: true,
        layers: [
          { id: 'layer-1', startDate: '2026-01-01', endDate: '2026-01-05' },
        ],
      }

      const result = normalizeTask(rawTask)

      expect(result.parentId).toBe('task-1')
      expect(result.subtaskCollapsed).toBe(true)
    })

    it('should preserve color field', () => {
      const rawTask = {
        id: 'task-1',
        color: '#00ff00',
        layers: [{ startDate: '2026-01-01', endDate: '2026-01-10' }],
      }

      const result = normalizeTask(rawTask)
      expect(result.color).toBe('#00ff00')
    })
  })

  describe('normalizeTasks', () => {
    it('should normalize array of tasks', () => {
      const rawTasks = [
        { id: 'task-1', layers: [{ startDate: '2026-01-01', endDate: '2026-01-10' }] },
        { id: 'task-2', layers: [{ startDate: '2026-01-15', endDate: '2026-01-20' }] },
      ]

      const result = normalizeTasks(rawTasks)

      expect(result).toHaveLength(2)
      expect(result[0].id).toBe('task-1')
      expect(result[1].id).toBe('task-2')
    })

    it('should return empty array for non-array input', () => {
      expect(normalizeTasks(null as unknown as unknown[])).toEqual([])
      expect(normalizeTasks(undefined as unknown as unknown[])).toEqual([])
      expect(normalizeTasks('not an array' as unknown as unknown[])).toEqual([])
    })
  })

  describe('formatDateShort', () => {
    it('should format date as dd/MM/yyyy', () => {
      const date = new Date('2026-01-01')
      expect(formatDateShort(date)).toBe('01/01/2026')
    })

    it('should handle single digit days and months', () => {
      const date = new Date('2026-09-05')
      expect(formatDateShort(date)).toBe('05/09/2026')
    })
  })

  describe('formatDateISO', () => {
    it('should format date as yyyy-MM-dd', () => {
      const date = new Date('2026-01-01')
      expect(formatDateISO(date)).toBe('2026-01-01')
    })

    it('should handle single digit days and months', () => {
      const date = new Date('2026-09-05')
      expect(formatDateISO(date)).toBe('2026-09-05')
    })
  })

  describe('isSameDay', () => {
    it('should return true for same day', () => {
      const date1 = new Date('2026-01-01T10:00:00')
      const date2 = new Date('2026-01-01T20:00:00')
      expect(isSameDay(date1, date2)).toBe(true)
    })

    it('should return false for different days', () => {
      const date1 = new Date('2026-01-01')
      const date2 = new Date('2026-01-02')
      expect(isSameDay(date1, date2)).toBe(false)
    })

    it('should handle string dates', () => {
      expect(isSameDay(new Date('2026-01-01'), new Date('2026-01-01'))).toBe(true)
      expect(isSameDay(new Date('2026-01-01'), new Date('2026-01-02'))).toBe(false)
    })
  })

  describe('daysBetween', () => {
    it('should calculate days between two dates', () => {
      const start = new Date('2026-01-01')
      const end = new Date('2026-01-11')
      expect(daysBetween(start, end)).toBe(10)
    })

    it('should return 0 for same day', () => {
      const date = new Date('2026-01-01')
      expect(daysBetween(date, date)).toBe(0)
    })

    it('should handle negative differences', () => {
      const start = new Date('2026-01-10')
      const end = new Date('2026-01-01')
      expect(daysBetween(start, end)).toBe(-9)
    })
  })

  describe('addDaysToDate', () => {
    it('should add days to a date', () => {
      const date = new Date('2026-01-01')
      const result = addDaysToDate(date, 5)
      expect(result).toEqual(new Date('2026-01-06'))
    })

    it('should subtract days with negative number', () => {
      const date = new Date('2026-01-10')
      const result = addDaysToDate(date, -5)
      expect(result).toEqual(new Date('2026-01-05'))
    })

    it('should not mutate original date', () => {
      const date = new Date('2026-01-01')
      const originalTime = date.getTime()
      addDaysToDate(date, 5)
      expect(date.getTime()).toBe(originalTime)
    })
  })

  describe('isWeekend', () => {
    it('should return true for Saturday', () => {
      const saturday = new Date('2026-01-03') // 2026-01-03 is a Saturday
      expect(isWeekend(saturday)).toBe(true)
    })

    it('should return true for Sunday', () => {
      const sunday = new Date('2026-01-04') // 2026-01-04 is a Sunday
      expect(isWeekend(sunday)).toBe(true)
    })

    it('should return false for weekdays', () => {
      const monday = new Date('2026-01-05')
      const friday = new Date('2026-01-09')
      expect(isWeekend(monday)).toBe(false)
      expect(isWeekend(friday)).toBe(false)
    })
  })

  describe('isToday', () => {
    it('should return true for today', () => {
      const today = new Date()
      expect(isToday(today)).toBe(true)
    })

    it('should return false for different day', () => {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      expect(isToday(tomorrow)).toBe(false)
    })
  })
})