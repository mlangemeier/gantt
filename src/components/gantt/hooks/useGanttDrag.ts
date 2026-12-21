import { useState, useEffect, useRef, useCallback } from 'react';
import { addDays, addHours, differenceInCalendarDays } from 'date-fns';
import type { Task, DragState, LayerType } from '../types';
import { DAY_WIDTH } from '../constants';
import { propagateDependencies } from '../utils/dependencyUtils';

interface UseGanttDragProps {
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
  onTasksPreview?: (tasks: Task[]) => void;
  onTasksCommit?: (previousTasks: Task[]) => void;
  placingMarker: { projectId?: string; type: 'start' | 'finish' } | null;
  propagateParentDates: (subtaskId: string, tasks: Task[]) => Task[]; // ✅ NOUVEAU
  onDragError?: (error: Error) => void; // ✅ NOUVEAU
  dayWidth?: number;
  hourlyScale?: boolean;
  weekendEnabled?: boolean;
}

export interface UseGanttDragReturn {
  dragState: DragState | null;
  hasDraggedRef: React.RefObject<boolean>;
  handlePointerDown: (
    e: React.PointerEvent,
    taskId: string,
    layerId: string,
    layerType: LayerType,
    mode: 'move' | 'start' | 'end',
    origStart: Date,
    origEnd: Date
  ) => void;
}

export function useGanttDrag({
  tasks,
  onTasksChange,
  onTasksPreview = onTasksChange,
  onTasksCommit,
  placingMarker,
  propagateParentDates,
  onDragError,
  dayWidth = DAY_WIDTH,
  hourlyScale = false,
  weekendEnabled = false,
}: UseGanttDragProps) {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const tasksRef = useRef(tasks);
  const initialTasksRef = useRef(tasks);
  const dragStateRef = useRef<DragState | null>(null);
  const hasDraggedRef = useRef(false);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  useEffect(() => {
    if (!dragState) return;
    dragStateRef.current = dragState;

    const handleMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const step = hourlyScale ? dayWidth / 24 : dayWidth;
      const delta = Math.round((e.clientX - ds.originX) / step);
      if (delta === 0) return;
      hasDraggedRef.current = true;

      let newTasks = tasksRef.current.map(task => {
        if (task.id !== ds.taskId) return task;
        return {
          ...task,
          layers: task.layers.map(layer => {
            if (layer.id !== ds.layerId) return layer;
            if (ds.mode === 'move') {
              const startDate = hourlyScale ? addHours(ds.origStart, delta) : addDays(ds.origStart, delta);
              const endDate = hourlyScale
                ? addHours(
                    ds.origEnd,
                    delta + (!layer.hourly ? differenceInCalendarDays(ds.origEnd, ds.origStart) + 1 : 0)
                  )
                : addDays(ds.origEnd, delta);
              // ✅ Validation weekend : si W activé, interdire samedi/dimanche pour début/fin
              if (!weekendEnabled && (!hourlyScale)) {
                const startDay = startDate.getDay();
                const endDay = endDate.getDay();
                if (startDay === 0 || startDay === 6 || endDay === 0 || endDay === 6) {
                  return layer; // Annuler le déplacement
                }
              }
              return {
                ...layer,
                startDate,
                endDate,
                ...(hourlyScale ? { hourly: true } : {}),
              };
            }
            if (ds.mode === 'start') {
              const newStart = hourlyScale ? addHours(ds.origStart, delta) : addDays(ds.origStart, delta);
              const currentEnd = layer.hourly
                ? layer.endDate
                : addDays(layer.endDate, 1);
              const boundedStart = newStart > addHours(currentEnd, -1) ? addHours(currentEnd, -1) : newStart;
              // ✅ Validation weekend pour start
              if (!weekendEnabled && (!hourlyScale)) {
                const startDay = boundedStart.getDay();
                if (startDay === 0 || startDay === 6) {
                  return layer; // Annuler le redimensionnement
                }
              }
              return {
                ...layer,
                startDate: boundedStart,
                endDate: hourlyScale && !layer.hourly ? currentEnd : layer.endDate,
                ...(hourlyScale ? { hourly: true } : {}),
              };
            }
            if (ds.mode === 'end') {
              const originalEnd = hourlyScale && !layer.hourly ? addDays(ds.origEnd, 1) : ds.origEnd;
              const newEnd = hourlyScale ? addHours(originalEnd, delta) : addDays(ds.origEnd, delta);
              const currentStart = layer.startDate;
              const boundedEnd = newEnd < addHours(currentStart, 1) ? addHours(currentStart, 1) : newEnd;
              // ✅ Validation weekend pour end
              if (!weekendEnabled && (!hourlyScale)) {
                const endDay = boundedEnd.getDay();
                if (endDay === 0 || endDay === 6) {
                  return layer; // Annuler le redimensionnement
                }
              }
              return {
                ...layer,
                endDate: boundedEnd,
                ...(hourlyScale ? { hourly: true } : {}),
              };
            }
            return layer;
          }),
        };
      });

      try {
        newTasks = propagateDependencies(newTasks);

        // ✅ NOUVEAU : Propager les dates au parent si c'est une sous-tâche
        const updatedTask = newTasks.find(t => t.id === ds.taskId);
        if (updatedTask?.parentId) {
          newTasks = propagateParentDates(ds.taskId, newTasks);
        }

        onTasksPreview(newTasks);
      } catch (error) {
        // Circular dependency detected - revert and show error
        onDragError?.(error instanceof Error ? error : new Error('Erreur de dépendance circulaire'));
        // Revert to initial state
        onTasksPreview(initialTasksRef.current);
      }
    };

    const handleUp = () => {
      if (hasDraggedRef.current) onTasksCommit?.(initialTasksRef.current);
      dragStateRef.current = null;
      setDragState(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragState, onTasksCommit, onTasksPreview, propagateParentDates, onDragError, dayWidth, hourlyScale]);

  const handlePointerDown = useCallback(
    (
      e: React.PointerEvent,
      taskId: string,
      layerId: string,
      layerType: LayerType,
      mode: 'move' | 'start' | 'end',
      origStart: Date,
      origEnd: Date
    ) => {
      if (placingMarker) {
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      hasDraggedRef.current = false;
      initialTasksRef.current = tasksRef.current;
      setDragState({ taskId, layerId, layerType, mode, originX: e.clientX, origStart, origEnd });
    },
    [placingMarker]
  );

  return {
    dragState,
    hasDraggedRef,
    handlePointerDown,
  };
}
