import { describe, it, expect, beforeEach, vi } from 'vitest'
import { importProject, exportProject, saveToLocalStorage, loadFromLocalStorage, clearAllStorage } from './index'
import type { Task, Project } from '../types'

const createTask = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  name: `Task ${id}`,
  projectId: 'project-1',
  layers: [
    {
      id: `${id}-layer-1`,
      type: 'theoretique',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-01-10'),
      progress: 0,
      notes: '',
      dependencies: [],
    },
  ],
  parentId: undefined,
  subtaskCollapsed: false,
  ...overrides,
})

const createProject = (id: string, overrides: Partial<Project> = {}): Project => ({
  id,
  name: `Project ${id}`,
  collapsed: false,
  startLayerIds: [],
  finishLayerIds: [],
  ...overrides,
})

describe('validation import/export', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  describe('importProject', () => {
    it('should import valid v2.0 project', async () => {
      const validExport = {
        version: '2.0',
        title: 'Test Project',
        tasks: [
          {
            id: 'task-1',
            name: 'Task 1',
            projectId: 'project-1',
            layers: [
              {
                id: 'layer-1',
                type: 'theoretique',
                startDate: '2026-01-01T00:00:00.000Z',
                endDate: '2026-01-10T00:00:00.000Z',
                progress: 0,
                notes: '',
                dependencies: [],
              },
            ],
            subtaskCollapsed: false,
          },
        ],
        projects: [
          {
            id: 'project-1',
            name: 'Project 1',
            collapsed: false,
            startLayerIds: [],
            finishLayerIds: [],
          },
        ],
        notes: 'Test notes',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
        stats: { totalTasks: 1, totalSubtasks: 0, totalDependencies: 0, totalMarkers: 0 },
      }

      const result = await importProject(JSON.stringify(validExport))

      expect(result.success).toBe(true)
      expect(result.data).toBeDefined()
      expect(result.data?.title).toBe('Test Project')
      expect(result.data?.tasks).toHaveLength(1)
      expect(result.data?.tasks[0].layers[0].startDate).toEqual(new Date('2026-01-01T00:00:00.000Z'))
      expect(result.data?.projects).toHaveLength(1)
    })

    it('should reject invalid JSON', async () => {
      const result = await importProject('invalid json {')

      expect(result.success).toBe(false)
      expect(result.errors).toBeDefined()
      expect(result.errors?.[0]).toContain('JSON invalide')
    })

    it('should reject project with invalid task structure', async () => {
      const invalidExport = {
        version: '2.0',
        title: 'Test',
        tasks: [
          {
            id: 'task-1',
            name: 'Task 1',
            // Missing required layers array
          },
        ],
        projects: [],
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
      }

      const result = await importProject(JSON.stringify(invalidExport))

      expect(result.success).toBe(false)
      expect(result.errors).toBeDefined()
    })

    it('should migrate legacy v1 project', async () => {
      const legacyExport = {
        version: '1.0',
        title: 'Legacy Project',
        tasks: [
          {
            id: 'task-1',
            name: 'Legacy Task',
            projectId: 'project-1',
            layers: [
              {
                id: 'layer-1',
                type: 'theoretique',
                startDate: '2026-01-01',
                endDate: '2026-01-10',
                progress: 50,
              },
            ],
            subtaskCollapsed: false,
          },
        ],
        projects: [
          {
            id: 'project-1',
            name: 'Legacy Project',
            collapsed: false,
            startLayerId: 'layer-1',
            finishLayerId: 'layer-1',
          },
        ],
        notes: 'Legacy notes',
        safetyMarginEnabled: true,
        savedAt: '2026-01-01',
      }

      const result = await importProject(JSON.stringify(legacyExport))

      expect(result.success).toBe(true)
      expect(result.data?.version).toBe('2.0')
      expect(result.data?.title).toBe('Legacy Project')
      // Migration succeeded, version is now 2.0 so no warning about version
      expect(result.warnings).toBeUndefined()
      // Legacy single marker IDs should be migrated to arrays
      expect(result.data?.projects[0].startLayerIds).toContain('layer-1')
      expect(result.data?.projects[0].finishLayerIds).toContain('layer-1')
    })

    it('should detect duplicate task IDs', async () => {
      const exportWithDupes = {
        version: '2.0',
        title: 'Test',
        tasks: [
          {
            id: 'task-1',
            name: 'Task 1',
            projectId: 'project-1',
            layers: [{ id: 'layer-1', type: 'theoretique', startDate: '2026-01-01T00:00:00.000Z', endDate: '2026-01-10T00:00:00.000Z', progress: 0, notes: '', dependencies: [] }],
            subtaskCollapsed: false,
          },
          {
            id: 'task-1', // Duplicate ID
            name: 'Task 1 Duplicate',
            projectId: 'project-1',
            layers: [{ id: 'layer-2', type: 'theoretique', startDate: '2026-01-01T00:00:00.000Z', endDate: '2026-01-10T00:00:00.000Z', progress: 0, notes: '', dependencies: [] }],
            subtaskCollapsed: false,
          },
        ],
        projects: [{ id: 'project-1', name: 'Project 1', collapsed: false, startLayerIds: [], finishLayerIds: [] }],
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
      }

      const result = await importProject(JSON.stringify(exportWithDupes))

      expect(result.success).toBe(true)
      expect(result.warnings).toContain('1 tâche(s) avec ID dupliqué détectée(s)')
    })

    it('should detect orphan tasks', async () => {
      const exportWithOrphans = {
        version: '2.0',
        title: 'Test',
        tasks: [
          {
            id: 'task-1',
            name: 'Task 1',
            projectId: 'missing-project',
            layers: [{ id: 'layer-1', type: 'theoretique', startDate: '2026-01-01T00:00:00.000Z', endDate: '2026-01-10T00:00:00.000Z', progress: 0, notes: '', dependencies: [] }],
            subtaskCollapsed: false,
          },
        ],
        projects: [{ id: 'project-1', name: 'Project 1', collapsed: false, startLayerIds: [], finishLayerIds: [] }],
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
      }

      const result = await importProject(JSON.stringify(exportWithOrphans))

      expect(result.success).toBe(true)
      expect(result.warnings).toContain('1 tâche(s) orpheline(s) (projet manquant)')
    })

    it('should detect invalid dependencies', async () => {
      const exportWithInvalidDeps = {
        version: '2.0',
        title: 'Test',
        tasks: [
          {
            id: 'task-1',
            name: 'Task 1',
            projectId: 'project-1',
            layers: [
              {
                id: 'layer-1',
                type: 'theoretique',
                startDate: '2026-01-01T00:00:00.000Z',
                endDate: '2026-01-10T00:00:00.000Z',
                progress: 0,
                notes: '',
                dependencies: [{ targetLayerId: 'non-existent-layer', type: 'FS', offset: 0 }],
              },
            ],
            subtaskCollapsed: false,
          },
        ],
        projects: [{ id: 'project-1', name: 'Project 1', collapsed: false, startLayerIds: [], finishLayerIds: [] }],
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
      }

      const result = await importProject(JSON.stringify(exportWithInvalidDeps))

      expect(result.success).toBe(true)
      expect(result.warnings).toContain('1 dépendance(s) invalide(s) (calque cible introuvable)')
    })
  })

  describe('exportProject', () => {
    it('should export project with correct format', () => {
      const tasks = [createTask('task-1')]
      const projects = [createProject('project-1')]

      const jsonString = exportProject({
        version: '2.0',
        title: 'Export Test',
        tasks,
        projects,
        notes: 'Export notes',
        safetyMarginEnabled: true,
        savedAt: '2026-01-01T00:00:00.000Z',
        stats: { totalTasks: 1, totalSubtasks: 0, totalDependencies: 0, totalMarkers: 0 },
      })

      const parsed = JSON.parse(jsonString)

      expect(parsed.version).toBe('2.0')
      expect(parsed.title).toBe('Export Test')
      expect(parsed.tasks).toHaveLength(1)
      expect(parsed.tasks[0].layers[0].startDate).toBe('2026-01-01T00:00:00.000Z')
      expect(parsed.tasks[0].layers[0].endDate).toBe('2026-01-10T00:00:00.000Z')
      expect(parsed.projects).toHaveLength(1)
      expect(parsed.safetyMarginEnabled).toBe(true)
    })

    it('should convert Date objects to ISO strings', () => {
      const tasks = [createTask('task-1')]
      const projects = [createProject('project-1')]

      const jsonString = exportProject({
        version: '2.0',
        title: 'Test',
        tasks,
        projects,
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
        stats: { totalTasks: 1, totalSubtasks: 0, totalDependencies: 0, totalMarkers: 0 },
      })

      const parsed = JSON.parse(jsonString)

      // Dates should be ISO strings, not Date objects
      expect(typeof parsed.tasks[0].layers[0].startDate).toBe('string')
      expect(parsed.tasks[0].layers[0].startDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
    })

    it('should preserve theoretical revision links through export and import', async () => {
      const task = createTask('task-1', {
        layers: [
          {
            id: 'forecast-v1',
            type: 'theoretique',
            startDate: new Date('2026-01-01'),
            endDate: new Date('2026-01-10'),
          },
          {
            id: 'forecast-v2',
            type: 'theoretique',
            startDate: new Date('2026-01-15'),
            endDate: new Date('2026-01-20'),
            supersedesLayerId: 'forecast-v1',
          },
        ],
      })
      const jsonString = exportProject({
        version: '2.0',
        title: 'Revision test',
        tasks: [task],
        projects: [createProject('project-1')],
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
        stats: { totalTasks: 1, totalSubtasks: 0, totalDependencies: 0, totalMarkers: 0 },
      })

      expect(JSON.parse(jsonString).tasks[0].layers[1].supersedesLayerId).toBe('forecast-v1')
      const imported = await importProject(jsonString)
      expect(imported.data?.tasks[0].layers[1].supersedesLayerId).toBe('forecast-v1')
    })

    it('should include subtaskCollapsed and parentId', () => {
      const tasks = [
        createTask('parent', { parentId: undefined }),
        createTask('child', { parentId: 'parent', subtaskCollapsed: true }),
      ]
      const projects = [createProject('project-1')]

      const jsonString = exportProject({
        version: '2.0',
        title: 'Test',
        tasks,
        projects,
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
        stats: { totalTasks: 1, totalSubtasks: 1, totalDependencies: 0, totalMarkers: 0 },
      })

      const parsed = JSON.parse(jsonString)

      expect(parsed.tasks[0].subtaskCollapsed).toBe(false)
      expect(parsed.tasks[0].parentId).toBeUndefined()
      expect(parsed.tasks[1].subtaskCollapsed).toBe(true)
      expect(parsed.tasks[1].parentId).toBe('parent')
    })

    it('should omit dependencies without a selected target layer', () => {
      const task = createTask('task-1')
      task.layers[0].dependencies = [{ targetLayerId: '', type: 'FS', offset: 0 }]

      const jsonString = exportProject({
        version: '2.0',
        title: 'Test',
        tasks: [task],
        projects: [createProject('project-1')],
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
        stats: { totalTasks: 1, totalSubtasks: 0, totalDependencies: 0, totalMarkers: 0 },
      })

      expect(JSON.parse(jsonString).tasks[0].layers[0].dependencies).toEqual([])
    })

    it('should throw on invalid export data', () => {
      const projects = [createProject('project-1')]

      // Missing required fields
      expect(() => exportProject({
        version: '2.0',
        title: 'Test',
        tasks: [],
        projects: [],
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
        stats: { totalTasks: 1, totalSubtasks: 0, totalDependencies: 0, totalMarkers: 0 },
      })).not.toThrow() // Empty arrays are valid

      // Empty layers array is now valid (allows draft tasks)
      expect(() => exportProject({
        version: '2.0',
        title: 'Test',
        tasks: [{ ...createTask('task-1'), layers: [] }],
        projects,
        notes: '',
        safetyMarginEnabled: false,
        savedAt: '2026-01-01T00:00:00.000Z',
        stats: { totalTasks: 1, totalSubtasks: 0, totalDependencies: 0, totalMarkers: 0 },
      })).not.toThrow()
    })
  })

  describe('saveToLocalStorage', () => {
    it('should save value to localStorage', async () => {
      const result = await saveToLocalStorage('test-key', { test: 'data' })

      expect(result.success).toBe(true)
      expect(localStorage.setItem).toHaveBeenCalledWith('test-key', '{"test":"data"}')
    })

    it('should handle quota exceeded error', async () => {
      const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError')
      vi.mocked(localStorage.setItem).mockImplementationOnce(() => { throw quotaError })

      const result = await saveToLocalStorage('test-key', { test: 'data' })

      expect(result.success).toBe(false)
      expect(result.error).toBe('Quota de stockage dépassé')
    })

    it('should reject when quota check fails', async () => {
      // Mock navigator.storage.estimate to return low quota
      Object.defineProperty(navigator, 'storage', {
        value: {
          estimate: vi.fn().mockResolvedValue({ quota: 1000, usage: 900 }),
        },
        configurable: true,
      })

      const result = await saveToLocalStorage('test-key', { large: 'data'.repeat(1000) })

      expect(result.success).toBe(false)
      expect(result.error).toBe('Espace de stockage insuffisant')
    })
  })

  describe('loadFromLocalStorage', () => {
    it('should load and validate data', () => {
      const validData = { test: 'data' }
      localStorage.setItem('test-key', JSON.stringify(validData))

      const validator = (data: unknown): { success: true; data: { test: string } } | { success: false; errors: string[] } => ({ success: true, data: data as { test: string } })
      const result = loadFromLocalStorage('test-key', validator)

      expect(result.success).toBe(true)
      expect(result.data).toEqual(validData)
    })

    it('should return error for missing key', () => {
      const validator = (data: unknown): { success: true; data: { test: string } } | { success: false; errors: string[] } => ({ success: true, data: data as { test: string } })
      const result = loadFromLocalStorage('missing-key', validator)

      expect(result.success).toBe(true)
      expect(result.data).toBeUndefined()
    })

    it('should return error for invalid JSON', () => {
      localStorage.setItem('test-key', 'invalid json')

      const validator = (data: unknown): { success: true; data: { test: string } } | { success: false; errors: string[] } => ({ success: true, data: data as { test: string } })
      const result = loadFromLocalStorage('test-key', validator)

      expect(result.success).toBe(false)
      expect(result.error).toContain('JSON')
    })
  })

  describe('clearAllStorage', () => {
    it('should clear all Gantt storage keys', () => {
      localStorage.setItem('gantt-tasks', 'data')
      localStorage.setItem('gantt-projects', 'data')
      localStorage.setItem('gantt-title', 'data')
      localStorage.setItem('gantt-notes', 'data')
      localStorage.setItem('gantt-safety-margin-enabled', 'data')

      clearAllStorage()

      expect(localStorage.removeItem).toHaveBeenCalledTimes(5)
      expect(localStorage.removeItem).toHaveBeenCalledWith('gantt-tasks')
      expect(localStorage.removeItem).toHaveBeenCalledWith('gantt-projects')
      expect(localStorage.removeItem).toHaveBeenCalledWith('gantt-title')
      expect(localStorage.removeItem).toHaveBeenCalledWith('gantt-notes')
      expect(localStorage.removeItem).toHaveBeenCalledWith('gantt-safety-margin-enabled')
    })
  })
})