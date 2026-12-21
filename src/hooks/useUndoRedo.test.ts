import { describe, it, expect, beforeEach, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useUndoRedo } from './useUndoRedo'
import type { Task, Project } from '../components/gantt/types'

const createTask = (id: string, name: string = 'Test Task'): Task => ({
  id,
  name,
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
})

const createProject = (id: string, name: string = 'Test Project'): Project => ({
  id,
  name,
  collapsed: false,
  startLayerIds: [],
  finishLayerIds: [],
})

describe('useUndoRedo', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('should initialize with provided initial values', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    expect(result.current.tasks).toEqual(initialTasks)
    expect(result.current.projects).toEqual(initialProjects)
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(false)
    expect(result.current.historyCount).toBe(0)
  })

  it('should save to localStorage on tasks change', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    expect(vi.mocked(localStorage.setItem)).toHaveBeenCalledWith(
      'test-tasks',
      expect.stringContaining('task-1')
    )
    expect(vi.mocked(localStorage.setItem)).toHaveBeenCalledWith(
      'test-projects',
      expect.stringContaining('project-1')
    )
  })

  it('should load from localStorage on init', () => {
    const savedTasks = [createTask('saved-task')]
    const savedProjects = [createProject('saved-project')]

    localStorage.setItem('test-tasks', JSON.stringify(savedTasks))
    localStorage.setItem('test-projects', JSON.stringify(savedProjects))

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', [createTask('task-1')], [createProject('project-1')], 50)
    )

    expect(result.current.tasks).toEqual(savedTasks)
    expect(result.current.projects).toEqual(savedProjects)
  })

  it('should track history on setTasks', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    const newTasks = [createTask('task-1'), createTask('task-2')]

    act(() => {
      result.current.setTasks(newTasks)
    })

    expect(result.current.tasks).toEqual(newTasks)
    expect(result.current.canUndo).toBe(true)
    expect(result.current.historyCount).toBe(1)
  })

  it('should track history on setProjects', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    const newProjects = [createProject('project-1'), createProject('project-2')]

    act(() => {
      result.current.setProjects(newProjects)
    })

    expect(result.current.projects).toEqual(newProjects)
    expect(result.current.canUndo).toBe(true)
  })

  it('should undo last change', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    act(() => {
      result.current.setTasks([createTask('task-1'), createTask('task-2')])
    })

    expect(result.current.tasks).toHaveLength(2)

    act(() => {
      result.current.undo()
    })

    expect(result.current.tasks).toHaveLength(1)
    expect(result.current.tasks[0].id).toBe('task-1')
    expect(result.current.canRedo).toBe(true)
  })

  it('should redo after undo', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    act(() => {
      result.current.setTasks([createTask('task-1'), createTask('task-2')])
    })

    act(() => {
      result.current.undo()
    })

    act(() => {
      result.current.redo()
    })

    expect(result.current.tasks).toHaveLength(2)
    expect(result.current.canUndo).toBe(true)
    expect(result.current.canRedo).toBe(false)
  })

  it('should clear redo stack on new change after undo', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    act(() => {
      result.current.setTasks([createTask('task-1'), createTask('task-2')])
    })

    act(() => {
      result.current.undo()
    })

    act(() => {
      result.current.setTasks([createTask('task-1'), createTask('task-3')])
    })

    expect(result.current.canRedo).toBe(false)
    expect(result.current.tasks.map(t => t.id)).toEqual(['task-1', 'task-3'])
  })

  it('should limit history to maxHistory', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 3)
    )

    // Add 4 changes (exceeds maxHistory of 3)
    for (let i = 2; i <= 5; i++) {
      act(() => {
        result.current.setTasks([createTask(`task-${i}`)])
      })
    }

    // Should only have 3 history entries
    expect(result.current.historyCount).toBe(3)

    // Should be able to undo 3 times
    act(() => { result.current.undo() })
    act(() => { result.current.undo() })
    act(() => { result.current.undo() })

    expect(result.current.canUndo).toBe(false)
  })

  it('should track transient changes without adding to history', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    act(() => {
      result.current.setTasksTransient([createTask('task-1'), createTask('task-2')])
    })

    expect(result.current.tasks).toHaveLength(2)
    expect(result.current.canUndo).toBe(false) // No history entry for transient

    act(() => {
      result.current.commitTasks(initialTasks)
    })

    expect(result.current.canUndo).toBe(true) // Now history has the previous state
  })

  it('should commit transient changes with commitTasks', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    act(() => {
      result.current.setTasksTransient([createTask('task-1'), createTask('task-2')])
    })

    act(() => {
      result.current.commitTasks(initialTasks)
    })

    // After commit, we should be able to undo back to initialTasks
    act(() => {
      result.current.undo()
    })

    expect(result.current.tasks).toEqual(initialTasks)
  })

  it('should not add duplicate history entry if commitTasks called with same state', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    act(() => {
      result.current.setTasksTransient([createTask('task-1'), createTask('task-2')])
    })

    // Commit with same state as current - should not add to history
    act(() => {
      result.current.commitTasks([createTask('task-1'), createTask('task-2')])
    })

    expect(result.current.historyCount).toBe(0) // No history added because no actual change
  })

  it('should set both tasks and projects atomically with setState', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    const newTasks = [createTask('task-1'), createTask('task-2')]
    const newProjects = [createProject('project-1'), createProject('project-2')]

    act(() => {
      result.current.setState(newTasks, newProjects)
    })

    expect(result.current.tasks).toEqual(newTasks)
    expect(result.current.projects).toEqual(newProjects)
    expect(result.current.historyCount).toBe(1)
  })

  it('should handle keyboard shortcuts for undo/redo', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    act(() => {
      result.current.setTasks([createTask('task-1'), createTask('task-2')])
    })

    // Simulate Ctrl+Z
    const undoEvent = new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })
    act(() => {
      window.dispatchEvent(undoEvent)
    })

    expect(result.current.tasks).toHaveLength(1)

    // Simulate Ctrl+Y
    const redoEvent = new KeyboardEvent('keydown', { key: 'y', ctrlKey: true })
    act(() => {
      window.dispatchEvent(redoEvent)
    })

    expect(result.current.tasks).toHaveLength(2)
  })

  it('should handle Ctrl+Shift+Z for redo', () => {
    const initialTasks = [createTask('task-1')]
    const initialProjects = [createProject('project-1')]

    const { result } = renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    act(() => {
      result.current.setTasks([createTask('task-1'), createTask('task-2')])
    })

    act(() => {
      result.current.undo()
    })

    // Simulate Ctrl+Shift+Z
    const redoEvent = new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, shiftKey: true })
    act(() => {
      window.dispatchEvent(redoEvent)
    })

    expect(result.current.tasks).toHaveLength(2)
  })

  it('should persist Date objects correctly in localStorage', () => {
    const initialTasks = [
      {
        ...createTask('task-1'),
        layers: [
          {
            id: 'layer-1',
            type: 'theoretique' as const,
            startDate: new Date(Date.UTC(2026, 0, 1, 10, 30, 0)),
            endDate: new Date(Date.UTC(2026, 0, 10, 15, 45, 0)),
            progress: 50,
            notes: 'Test notes',
            dependencies: [],
          },
        ],
      },
    ]
    const initialProjects = [createProject('project-1')]

    renderHook(() =>
      useUndoRedo('test-tasks', 'test-projects', initialTasks, initialProjects, 50)
    )

    // Check that localStorage was called with serialized dates
    const setItemCalls = vi.mocked(localStorage.setItem).mock.calls
    const tasksCall = setItemCalls.find(call => call[0] === 'test-tasks')
    expect(tasksCall).toBeDefined()

    const savedData = JSON.parse(tasksCall![1] as string)
    expect(savedData[0].layers[0].startDate).toBe('2026-01-01T10:30:00.000Z')
    expect(savedData[0].layers[0].endDate).toBe('2026-01-10T15:45:00.000Z')
  })
})