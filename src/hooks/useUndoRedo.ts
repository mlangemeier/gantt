import { useRef, useCallback, useState, useEffect } from 'react';
import type { Task, Project } from '../components/gantt/types';

const deepClone = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as T;
  if (Array.isArray(obj)) return obj.map(deepClone) as T;
  const cloned = {} as T;
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      (cloned as Record<string, unknown>)[key] = deepClone((obj as Record<string, unknown>)[key]);
    }
  }
  return cloned;
};

const serializeForStorage = <T>(obj: T): string => {
  return JSON.stringify(obj, (_, value) => {
    if (value instanceof Date) return value.toISOString();
    return value;
  });
};

const deserializeFromStorage = <T>(json: string): T => {
  return JSON.parse(json, (_, value) => {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
      return new Date(value);
    }
    return value;
  });
};

interface HistoryState {
  tasks: Task[];
  projects: Project[];
}

interface UseUndoRedoReturn extends HistoryState {
  setTasks: (tasks: Task[]) => void;
  setTasksTransient: (tasks: Task[]) => void;
  commitTasks: (previousTasks: Task[]) => void;
  setProjects: (projects: Project[]) => void;
  setState: (tasks: Task[], projects: Project[]) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
  storageQuotaWarning: string | null;
  setStorageQuotaWarning: (warning: string | null) => void;
}

export function useUndoRedo(
  storageKeyTasks: string,
  storageKeyProjects: string,
  initialTasks: Task[],
  initialProjects: Project[],
  maxHistory: number = 50
): UseUndoRedoReturn {
  const [state, setStateValue] = useState<HistoryState>(() => {
    let tasks = initialTasks;
    let projects = initialProjects;
    try {
      const storedTasks = localStorage.getItem(storageKeyTasks);
      if (storedTasks) tasks = deserializeFromStorage<Task[]>(storedTasks);
    } catch {
      tasks = initialTasks;
    }
    try {
      const storedProjects = localStorage.getItem(storageKeyProjects);
      if (storedProjects) projects = deserializeFromStorage<Project[]>(storedProjects);
    } catch {
      projects = initialProjects;
    }
    return { tasks, projects };
  });

  const currentState = useRef(state);
  const undoStack = useRef<HistoryState[]>([]);
  const redoStack = useRef<HistoryState[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);
  const [storageQuotaWarning, setStorageQuotaWarning] = useState<string | null>(null);

  // Check storage quota and save
  const saveToStorage = useCallback((key: string, data: Task[] | Project[], serialize: (d: Task[] | Project[]) => string) => {
    try {
      const serialized = serialize(data);
      const estimatedSize = new Blob([serialized]).size;

      // Save synchronously first (for backward compatibility and immediate persistence)
      localStorage.setItem(key, serialized);

      // Then check quota asynchronously (non-blocking)
      if (navigator.storage && navigator.storage.estimate) {
        navigator.storage.estimate().then(estimate => {
          if (estimate.quota && estimate.usage !== undefined) {
            const available = estimate.quota - estimate.usage;
            if (available < estimatedSize * 2) {
              setStorageQuotaWarning('⚠️ Espace de stockage presque plein. Certaines données pourraient ne pas être sauvegardées.');
            } else {
              setStorageQuotaWarning(null);
            }
          }
        }).catch(() => {
          // Ignore errors
        });
      }
      return true;
    } catch (error) {
      console.error(`Erreur sauvegarde localStorage ${key}:`, error);
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        setStorageQuotaWarning('❌ Espace de stockage insuffisant. Veuillez supprimer des données ou exporter votre projet.');
      }
      return false;
    }
  }, []);

  useEffect(() => {
    saveToStorage(storageKeyTasks, state.tasks, serializeForStorage);
  }, [state.tasks, storageKeyTasks, saveToStorage]);

  useEffect(() => {
    saveToStorage(storageKeyProjects, state.projects, serializeForStorage);
  }, [state.projects, storageKeyProjects, saveToStorage]);

  const updateFlags = useCallback(() => {
    setCanUndo(undoStack.current.length > 0);
    setCanRedo(redoStack.current.length > 0);
    setHistoryCount(undoStack.current.length);
  }, []);

  const commitState = useCallback(
    (nextState: HistoryState) => {
      undoStack.current.push(deepClone(currentState.current));
      if (undoStack.current.length > maxHistory) undoStack.current.shift();
      redoStack.current = [];
      currentState.current = nextState;
      setStateValue(nextState);
      updateFlags();
    },
    [maxHistory, updateFlags]
  );

  const setTasks = useCallback(
    (tasks: Task[]) => {
      commitState({ ...currentState.current, tasks });
    },
    [commitState]
  );

  const setTasksTransient = useCallback((tasks: Task[]) => {
    const nextState = { ...currentState.current, tasks };
    currentState.current = nextState;
    setStateValue(nextState);
  }, []);

  const commitTasks = useCallback(
    (previousTasks: Task[]) => {
      if (serializeForStorage(previousTasks) === serializeForStorage(currentState.current.tasks))
        return;
      undoStack.current.push(deepClone({ ...currentState.current, tasks: previousTasks }));
      if (undoStack.current.length > maxHistory) undoStack.current.shift();
      redoStack.current = [];
      updateFlags();
    },
    [maxHistory, updateFlags]
  );

  const setProjects = useCallback(
    (projects: Project[]) => {
      commitState({ ...currentState.current, projects });
    },
    [commitState]
  );

  const setState = useCallback(
    (tasks: Task[], projects: Project[]) => {
      commitState({ tasks, projects });
    },
    [commitState]
  );

  const undo = useCallback(() => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current.push(deepClone(currentState.current));
    currentState.current = previous;
    setStateValue(previous);
    updateFlags();
  }, [updateFlags]);

  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(deepClone(currentState.current));
    currentState.current = next;
    setStateValue(next);
    updateFlags();
  }, [updateFlags]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if (
        (event.ctrlKey && event.key.toLowerCase() === 'y') ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && event.shiftKey)
      ) {
        event.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  return {
    tasks: state.tasks,
    projects: state.projects,
    setTasks,
    setTasksTransient,
    commitTasks,
    setProjects,
    setState,
    undo,
    redo,
    canUndo,
    canRedo,
    historyCount,
    storageQuotaWarning,
    setStorageQuotaWarning,
  };
}
