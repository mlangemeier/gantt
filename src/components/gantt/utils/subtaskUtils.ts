import type { Task } from '../types';

export interface SubtaskSummary {
  startDate: Date;
  endDate: Date;
  progress: number;
  hasRealProgress: boolean;
  hourly: boolean;
}

export const getSubtaskSummary = (parentTaskId: string, tasks: Task[]): SubtaskSummary | null => {
  const subtasks = tasks.filter(task => task.parentId === parentTaskId && task.layers.length > 0);
  const taskLayers = subtasks.map(task => {
    const realLayers = task.layers.filter(layer => layer.type === 'reel');
    return realLayers.length > 0 ? realLayers : task.layers;
  });
  const layers = taskLayers.flat();
  if (layers.length === 0) return null;

  const taskProgresses = taskLayers.map(
    progressLayers =>
      progressLayers.reduce((total, layer) => total + (layer.progress ?? 0), 0) /
      progressLayers.length
  );
  const progress =
    taskProgresses.reduce((total, taskProgress) => total + taskProgress, 0) / taskProgresses.length;
  const hasRealProgress = subtasks.some(task =>
    task.layers.some(layer => layer.type === 'reel' || (layer.progress ?? 0) > 0)
  );
  const startDate = layers.reduce(
    (earliest, layer) =>
      layer.startDate.getTime() < earliest.getTime() ? layer.startDate : earliest,
    layers[0].startDate
  );
  const endDate = layers.reduce(
    (latest, layer) => (layer.endDate.getTime() > latest.getTime() ? layer.endDate : latest),
    layers[0].endDate
  );

  return { startDate, endDate, progress, hasRealProgress, hourly: layers.every(layer => layer.hourly) };
};
