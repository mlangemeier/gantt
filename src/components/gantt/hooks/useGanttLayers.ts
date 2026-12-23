import { useState } from 'react';
import { addDays, differenceInDays } from 'date-fns';
import type { Task, TaskLayer } from '../types';

interface UseGanttLayersProps {
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
  hasDraggedRef: React.RefObject<boolean>;
}

export interface UseGanttLayersReturn {
  editingLayer: {
    taskId: string;
    layer: TaskLayer | null;
    initialStartDate?: Date;
    initialEndDate?: Date;
  } | null;
  setEditingLayer: (value: {
    taskId: string;
    layer: TaskLayer | null;
    initialStartDate?: Date;
    initialEndDate?: Date;
  } | null) => void;
  handleAddLayer: (taskId: string) => void;
  handleEditLayer: (taskId: string, layer: TaskLayer) => void;
  handleSaveLayer: (layer: TaskLayer, notify?: boolean) => Task[];
  handleDuplicateLayer: (notify?: boolean) => { tasks: Task[]; layer: TaskLayer } | null;
  handleCreateRevision: (notify?: boolean) => { tasks: Task[]; layer: TaskLayer } | null;
  handleDeleteLayer: (notify?: boolean) => Task[];
}

export const useGanttLayers = ({ tasks, onTasksChange, hasDraggedRef }: UseGanttLayersProps) => {
  const [editingLayer, setEditingLayer] = useState<{
    taskId: string;
    layer: TaskLayer | null;
    initialStartDate?: Date;
    initialEndDate?: Date;
  } | null>(null);

  const handleAddLayer = (taskId: string) => {
    const initialStartDate = new Date();
    const initialEndDate = addDays(initialStartDate, 7);
    setEditingLayer({ taskId, layer: null, initialStartDate, initialEndDate });
  };

  const handleEditLayer = (taskId: string, layer: TaskLayer) => {
    if (hasDraggedRef.current) return;
    setEditingLayer({ taskId, layer });
  };

  const handleSaveLayer = (layer: TaskLayer, notify = true): Task[] => {
    if (!editingLayer) return tasks;
    let theoreticalLayerIdRemap: { from: string; to: string } | undefined;
    let updatedTasks = tasks.map(task => {
      if (task.id !== editingLayer.taskId) return task;
      const idx = task.layers.findIndex(l => l.id === layer.id);
      const newLayers = [...task.layers];
      if (idx >= 0) {
        const originalLayer = newLayers[idx];
        const shouldPreserveTheoretical =
          originalLayer.type === 'theoretique' && layer.type === 'reel';

        if (shouldPreserveTheoretical) {
          const existingLayerIds = new Set(task.layers.map(existing => existing.id));
          const baseSnapshotId = `${originalLayer.id}-initial-theorique`;
          let theoreticalSnapshotId = baseSnapshotId;
          let suffix = 1;
          while (existingLayerIds.has(theoreticalSnapshotId)) {
            theoreticalSnapshotId = `${baseSnapshotId}-${suffix}`;
            suffix += 1;
          }
          theoreticalLayerIdRemap = { from: originalLayer.id, to: theoreticalSnapshotId };
          newLayers.splice(
            idx,
            1,
            {
              ...originalLayer,
              id: theoreticalSnapshotId,
              type: 'theoretique',
            },
            layer
          );
          const remappedLayers = newLayers.map(existing =>
            existing.supersedesLayerId === originalLayer.id
              ? { ...existing, supersedesLayerId: theoreticalSnapshotId }
              : existing
          );
          newLayers.splice(0, newLayers.length, ...remappedLayers);
        } else {
          newLayers[idx] = layer;
        }
      } else {
        newLayers.push(layer);
      }
      return { ...task, layers: newLayers };
    });
    const layerIdRemap = theoreticalLayerIdRemap;
    if (layerIdRemap) {
      updatedTasks = updatedTasks.map(task => {
        let taskChanged = false;
        const layers = task.layers.map(existing => {
          if (existing.type !== 'theoretique' || !existing.dependencies?.length) return existing;
          let layerChanged = false;
          const dependencies = existing.dependencies.map(dependency => {
            if (dependency.targetLayerId !== layerIdRemap.from) return dependency;
            taskChanged = true;
            layerChanged = true;
            return { ...dependency, targetLayerId: layerIdRemap.to };
          });
          return layerChanged ? { ...existing, dependencies } : existing;
        });
        return taskChanged ? { ...task, layers } : task;
      });
    }
    const updatedTask = updatedTasks.find(task => task.id === editingLayer.taskId);
    if (updatedTask && layer.type !== 'theoretique') {
      updatedTasks = updatedTasks.map(task =>
        task.id !== editingLayer.taskId
          ? task
          : {
              ...task,
              layers: task.layers.map(existing =>
                existing.supersedesLayerId === layer.id
                  ? { ...existing, supersedesLayerId: undefined }
                  : existing
              ),
            }
      );
    }
    if (notify) onTasksChange(updatedTasks);
    setEditingLayer(null);
    return updatedTasks;
  };

  const createLayerCopy = (
    supersedesLayerId?: string,
    notify = true
  ): { tasks: Task[]; layer: TaskLayer } | null => {
    if (!editingLayer || !editingLayer.layer) return null;
    const originalLayer = editingLayer.layer;
    if (supersedesLayerId && originalLayer.type !== 'theoretique') return null;
    const duplicateStartDate = addDays(originalLayer.endDate, 1);
    const dateOffset = differenceInDays(duplicateStartDate, originalLayer.startDate);
    const newLayer: TaskLayer = {
      id: `layer-${Date.now()}`,
      type: originalLayer.type,
      startDate: duplicateStartDate,
      endDate: addDays(
        originalLayer.endDate,
        1 + differenceInDays(originalLayer.endDate, originalLayer.startDate)
      ),
      progress: originalLayer.progress || 0,
      color: originalLayer.color,
      notes: originalLayer.notes,
      dependencies: originalLayer.dependencies,
      warningStartDate: originalLayer.warningStartDate
        ? addDays(originalLayer.warningStartDate, dateOffset)
        : undefined,
      warningEndDate: originalLayer.warningEndDate
        ? addDays(originalLayer.warningEndDate, dateOffset)
        : undefined,
      warningNote: originalLayer.warningNote,
      supersedesLayerId,
    };
    const updatedTasks = tasks.map(task => {
      if (task.id !== editingLayer.taskId) return task;
      return { ...task, layers: [...task.layers, newLayer] };
    });
    if (notify) onTasksChange(updatedTasks);
    setEditingLayer({ taskId: editingLayer.taskId, layer: newLayer });
    return { tasks: updatedTasks, layer: newLayer };
  };

  const handleDuplicateLayer = (notify = true) => createLayerCopy(undefined, notify);

  const handleCreateRevision = (notify = true) => {
    const originalLayer = editingLayer?.layer;
    if (!originalLayer || originalLayer.type !== 'theoretique') return null;
    return createLayerCopy(originalLayer.id, notify);
  };

  const handleDeleteLayer = (notify = true): Task[] => {
    if (!editingLayer || !editingLayer.layer) return tasks;
    const updatedTasks = tasks.map(task =>
      task.id !== editingLayer.taskId
        ? task
        : {
            ...task,
            layers: task.layers
              .filter(l => l.id !== editingLayer.layer!.id)
              .map(l =>
                l.supersedesLayerId === editingLayer.layer!.id
                  ? { ...l, supersedesLayerId: undefined }
                  : l
              ),
          }
    );
    if (notify) onTasksChange(updatedTasks);
    setEditingLayer(null);
    return updatedTasks;
  };

  return {
    editingLayer,
    setEditingLayer,
    handleAddLayer,
    handleEditLayer,
    handleSaveLayer,
    handleDuplicateLayer,
    handleCreateRevision,
    handleDeleteLayer,
  };
};
