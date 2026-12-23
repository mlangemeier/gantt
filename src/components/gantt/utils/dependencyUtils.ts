import { addDays, differenceInDays, startOfDay } from 'date-fns';
import type { Task, TaskLayer, DependencyType } from '../types';

/**
 * Calcule les dates effectives d'un calque en tenant compte des dépendances
 */
export const getEffectiveDates = (
  taskId: string,
  layerId: string,
  tasks: Task[]
): { start: Date; end: Date } => {
  const task = tasks.find(t => t.id === taskId);
  const layer = task?.layers?.find(l => l.id === layerId); // ✅ layers?.find
  if (!layer) return { start: new Date(), end: new Date() };

  let effectiveStart = layer.startDate;
  let effectiveEnd = layer.endDate;

  const deps = layer.dependencies || [];
  deps.forEach(dep => {
    let targetTask: Task | undefined;
    let targetLayer: TaskLayer | undefined;
    for (const t of tasks) {
      const l = t.layers?.find(la => la.id === dep.targetLayerId); // ✅ layers?.find
      if (l) {
        targetTask = t;
        targetLayer = l;
        break;
      }
    }
    if (!targetTask || !targetLayer) return;

    const depStart = startOfDay(targetLayer.startDate);
    const depEnd = startOfDay(targetLayer.endDate);

    switch (dep.type) {
      case 'FS': {
        const newStart = addDays(depEnd, dep.offset + 1);
        if (newStart > effectiveStart) effectiveStart = newStart;
        break;
      }
      case 'SS': {
        const ssStart = addDays(depStart, dep.offset);
        if (ssStart > effectiveStart) effectiveStart = ssStart;
        break;
      }
      case 'FF': {
        const ffEnd = addDays(depEnd, dep.offset);
        if (ffEnd > effectiveEnd) effectiveEnd = ffEnd;
        break;
      }
      case 'SF': {
        const sfEnd = addDays(depStart, dep.offset + 1);
        if (sfEnd > effectiveEnd) effectiveEnd = sfEnd;
        break;
      }
    }
  });

  return { start: effectiveStart, end: effectiveEnd };
};

/**
 * Duplicates theoretical dependencies onto real layers when each endpoint has
 * exactly one real layer.
 */
export const syncTheoreticalDependenciesToRealLayers = (tasks: Task[]): Task[] => {
  const taskByLayerId = new Map<string, { task: Task; layer: TaskLayer }>();
  tasks.forEach(task => {
    task.layers.forEach(layer => taskByLayerId.set(layer.id, { task, layer }));
  });

  const dependenciesByLayerId = new Map<string, NonNullable<TaskLayer['dependencies']>>();
  tasks.forEach(dependentTask => {
    const realDependentLayers = dependentTask.layers.filter(layer => layer.type === 'reel');
    if (realDependentLayers.length !== 1) return;
    const realDependentLayer = realDependentLayers[0];
    let dependencies = [...(realDependentLayer.dependencies ?? [])];

    dependentTask.layers
      .filter(layer => layer.type === 'theoretique')
      .forEach(theoreticalLayer => {
        (theoreticalLayer.dependencies || []).forEach(dependency => {
          const target = taskByLayerId.get(dependency.targetLayerId);
          if (!target || target.layer.type !== 'theoretique') return;

          const realTargetLayers = target.task.layers.filter(layer => layer.type === 'reel');
          if (realTargetLayers.length !== 1) return;
          const realTargetLayer = realTargetLayers[0];
          if (realTargetLayer.id === realDependentLayer.id) return;

          dependencies = dependencies.filter(
            existing =>
              existing.targetLayerId !== dependency.targetLayerId ||
              existing.type !== dependency.type ||
              existing.offset !== dependency.offset
          );
          const mirroredDependency = {
            ...dependency,
            targetLayerId: realTargetLayer.id,
          };
          const alreadyExists = dependencies.some(
            existing =>
              existing.targetLayerId === mirroredDependency.targetLayerId &&
              existing.type === mirroredDependency.type &&
              existing.offset === mirroredDependency.offset
          );
          if (!alreadyExists) dependencies.push(mirroredDependency);
        });
      });

    dependenciesByLayerId.set(realDependentLayer.id, dependencies);
  });

  if (dependenciesByLayerId.size === 0) return tasks;

  return tasks.map(task => {
    let taskChanged = false;
    const layers = task.layers.map(layer => {
      const dependencies = dependenciesByLayerId.get(layer.id);
      const currentDependencies = layer.dependencies ?? [];
      if (
        !dependencies ||
        (currentDependencies.length === dependencies.length &&
          currentDependencies.every(
            (dependency, index) =>
              dependency.targetLayerId === dependencies[index].targetLayerId &&
              dependency.type === dependencies[index].type &&
              dependency.offset === dependencies[index].offset
          ))
      )
        return layer;
      taskChanged = true;
      return { ...layer, dependencies };
    });
    return taskChanged ? { ...task, layers } : task;
  });
};

/**
 * Propagation en cascade des dépendances lors du drag
 */
export const propagateDependencies = (tasks: Task[]): Task[] => {
  // Validate for circular dependencies first
  validateDependencies(tasks);

  let changed = true;
  let result = [...tasks];
  let iterations = 0;
  const maxIterations = 10;

  while (changed && iterations < maxIterations) {
    changed = false;
    iterations++;

    result = result.map(task => {
      let taskChanged = false;
      const newLayers = task.layers?.map(layer => {
        // ✅ layers?.map
        const deps = layer.dependencies || [];
        if (deps.length === 0) return layer;

        let newStart = layer.startDate;
        let newEnd = layer.endDate;
        const originalDuration = differenceInDays(layer.endDate, layer.startDate);
        let layerChanged = false;

        deps.forEach(dep => {
          let targetTask: Task | undefined;
          let targetLayer: TaskLayer | undefined;
          for (const t of result) {
            const l = t.layers?.find(la => la.id === dep.targetLayerId); // ✅ layers?.find
            if (l) {
              targetTask = t;
              targetLayer = l;
              break;
            }
          }
          if (!targetTask || !targetLayer) return;

          const depStart = startOfDay(targetLayer.startDate);
          const depEnd = startOfDay(targetLayer.endDate);

          switch (dep.type) {
            case 'FS': {
              const requiredStart = addDays(depEnd, dep.offset + 1);
              if (requiredStart > newStart) {
                newStart = requiredStart;
                newEnd = addDays(newStart, originalDuration);
                layerChanged = true;
              }
              break;
            }
            case 'SS': {
              const requiredStart = addDays(depStart, dep.offset);
              if (requiredStart > newStart) {
                newStart = requiredStart;
                newEnd = addDays(newStart, originalDuration);
                layerChanged = true;
              }
              break;
            }
            case 'FF': {
              const requiredEnd = addDays(depEnd, dep.offset);
              if (requiredEnd > newEnd) {
                newEnd = requiredEnd;
                newStart = addDays(newEnd, -originalDuration);
                layerChanged = true;
              }
              break;
            }
            case 'SF': {
              const requiredEnd = addDays(depStart, dep.offset + 1);
              if (requiredEnd > newEnd) {
                newEnd = requiredEnd;
                newStart = addDays(newEnd, -originalDuration);
                layerChanged = true;
              }
              break;
            }
          }
        });

        if (layerChanged) {
          taskChanged = true;
          return { ...layer, startDate: newStart, endDate: newEnd };
        }
        return layer;
      });

      if (taskChanged) {
        changed = true;
        return { ...task, layers: newLayers || task.layers };
      }
      return task;
    });
  }
  return result;
};

/**
 * Détecte les dépendances circulaires dans le graphe des tâches
 * Retourne le cycle trouvé ou null si pas de cycle
 */
export interface CircularDependencyInfo {
  cycle: Array<{
    taskId: string;
    taskName: string;
    layerId: string;
    layerType: 'theoretique' | 'reel';
  }>;
  message: string;
}

export const detectCircularDependency = (tasks: Task[]): CircularDependencyInfo | null => {
  // Build adjacency list: layerId -> { targetLayerId, type }
  const adj = new Map<string, Array<{ targetLayerId: string; type: DependencyType }>>();
  const layerInfo = new Map<string, { taskId: string; taskName: string; layerId: string; layerType: 'theoretique' | 'reel' }>();

  tasks.forEach(task => {
    task.layers.forEach(layer => {
      layerInfo.set(layer.id, {
        taskId: task.id,
        taskName: task.name,
        layerId: layer.id,
        layerType: layer.type,
      });
      if (layer.dependencies) {
        adj.set(layer.id, layer.dependencies.map(dep => ({
          targetLayerId: dep.targetLayerId,
          type: dep.type,
        })));
      }
    });
  });

  const visited = new Set<string>();
  const recStack = new Set<string>();
  const path: string[] = [];

  const dfs = (node: string): CircularDependencyInfo | null => {
    visited.add(node);
    recStack.add(node);
    path.push(node);

    const neighbors = adj.get(node) || [];
    for (const neighbor of neighbors) {
      const targetId = neighbor.targetLayerId;
      if (!layerInfo.has(targetId)) continue; // Skip broken references

      if (!visited.has(targetId)) {
        const result = dfs(targetId);
        if (result) return result;
      } else if (recStack.has(targetId)) {
        // Cycle detected - extract the cycle path
        const cycleStart = path.indexOf(targetId);
        const cyclePath = path.slice(cycleStart);
        const cycleInfo = cyclePath.map(layerId => layerInfo.get(layerId)!);
        return {
          cycle: cycleInfo,
          message: `Dépendance circulaire détectée : ${cycleInfo.map(c => `${c.taskName} (${c.layerType})`).join(' → ')} → ${cycleInfo[0].taskName} (${cycleInfo[0].layerType})`,
        };
      }
    }

    recStack.delete(node);
    path.pop();
    return null;
  };

  for (const node of adj.keys()) {
    if (!visited.has(node)) {
      const result = dfs(node);
      if (result) return result;
    }
  }

  return null;
};

/**
 * Valide les dépendances avant propagation (lance une erreur si cycle détecté)
 */
export const validateDependencies = (tasks: Task[]): void => {
  const circular = detectCircularDependency(tasks);
  if (circular) {
    throw new Error(circular.message);
  }
};
