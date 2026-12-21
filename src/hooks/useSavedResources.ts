import { useState, useCallback, useRef } from 'react';

const STORAGE_KEY = 'gantt-saved-resources';
const TASKS_STORAGE_KEY = 'gantt-tasks';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readAssignedResources(): string[] {
  try {
    const storedTasks = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (!storedTasks) return [];

    const tasks: unknown = JSON.parse(storedTasks);
    if (!Array.isArray(tasks)) return [];

    return tasks.flatMap((task: unknown) => {
      if (!isRecord(task) || !Array.isArray(task.layers)) return [];

      return task.layers.flatMap((layer: unknown) => {
        if (!isRecord(layer) || !Array.isArray(layer.resources)) return [];

        return layer.resources.filter(
          (resource: unknown): resource is string =>
            typeof resource === 'string' && !!resource.trim()
        );
      });
    });
  } catch {
    return [];
  }
}

function readSavedResources(): string[] {
  try {
    const item = window.localStorage.getItem(STORAGE_KEY);
    if (!item) return [];

    const parsed: unknown = JSON.parse(item);
    return Array.isArray(parsed)
      ? parsed.filter(
          (resource): resource is string => typeof resource === 'string' && !!resource.trim()
        )
      : [];
  } catch {
    return [];
  }
}

function readInitialResources(): string[] {
  const resources: string[] = [];
  const seen = new Set<string>();

  for (const resource of [...readAssignedResources(), ...readSavedResources()]) {
    const trimmed = resource.trim();
    const key = trimmed.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    resources.push(trimmed);
  }

  return resources.slice(0, 50);
}

export function useSavedResources() {
  const [savedResources, setSavedResources] = useState<string[]>(readInitialResources);

  const savedResourcesRef = useRef(savedResources);

  const updateSavedResources = useCallback((update: (current: string[]) => string[]) => {
    const next = update(savedResourcesRef.current);
    savedResourcesRef.current = next;
    setSavedResources(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors.
    }
  }, []);

  const addResource = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      updateSavedResources(prev => {
        // Remove if already exists (to move to front)
        const filtered = prev.filter(r => r.toLowerCase() !== trimmed.toLowerCase());
        // Add to front, keep max 50
        return [trimmed, ...filtered].slice(0, 50);
      });
    },
    [updateSavedResources]
  );

  const removeResource = useCallback(
    (name: string) => {
      updateSavedResources(prev => prev.filter(r => r.toLowerCase() !== name.toLowerCase()));
    },
    [updateSavedResources]
  );

  const clearResources = useCallback(() => {
    updateSavedResources(() => []);
  }, [updateSavedResources]);

  return {
    savedResources,
    addResource,
    removeResource,
    clearResources,
  };
}
