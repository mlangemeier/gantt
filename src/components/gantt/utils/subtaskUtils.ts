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
    const usefulLayers = task.layers.filter(layer => !layer.notUseful);
    const realLayers = usefulLayers.filter(layer => layer.type === 'reel');
    return realLayers.length > 0 ? realLayers : usefulLayers;
  });
  const layers = subtasks.flatMap(task => task.layers);
  if (layers.length === 0) return null;

  const taskProgresses = taskLayers
    .filter(progressLayers => progressLayers.length > 0)
    .map(
      progressLayers =>
        progressLayers.reduce((total, layer) => total + (layer.progress ?? 0), 0) /
        progressLayers.length
    );
  const progress = taskProgresses.length
    ? taskProgresses.reduce((total, taskProgress) => total + taskProgress, 0) /
      taskProgresses.length
    : 0;
  const hasRealProgress = subtasks.some(task =>
    task.layers.some(
      layer => !layer.notUseful && (layer.type === 'reel' || (layer.progress ?? 0) > 0)
    )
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

  return {
    startDate,
    endDate,
    progress,
    hasRealProgress,
    hourly: layers.every(layer => layer.hourly),
  };
};
