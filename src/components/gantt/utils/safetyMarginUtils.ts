import { addDays, isWeekend, startOfDay } from 'date-fns';
import type { Project, Task } from '../types';
import { getEffectiveDates } from './dependencyUtils';
import { getProjectMarkerDates, getProjectMarkerLayerIds } from './markerUtils';

export interface LatestFinishMarker {
  projectId: string;
  taskId: string;
  layerId: string;
  date: Date;
}

export const getLatestFinishMarker = (
  projects: Project[],
  tasks: Task[]
): LatestFinishMarker | null => {
  let latestMarker: LatestFinishMarker | null = null;
  projects.forEach(project => {
    getProjectMarkerLayerIds(project, 'finish').forEach(layerId => {
      const task = tasks.find(candidate =>
        candidate.projectId === project.id && candidate.layers.some(layer => layer.id === layerId)
      );
      if (!task) return;
      const layer = task.layers.find(candidate => candidate.id === layerId);
      if (!layer) return;
      const date = getEffectiveDates(task.id, layer.id, tasks).end;
      if (!latestMarker || date > latestMarker.date) {
        latestMarker = { projectId: project.id, taskId: task.id, layerId, date };
      }
    });
  });
  return latestMarker;
};

export const getSafetyMarginDates = (finishDate: Date, marginDays: number): Date[] => {
  const dates: Date[] = [];
  let date = startOfDay(finishDate);
  while (dates.length < marginDays) {
    date = addDays(date, 1);
    if (!isWeekend(date)) dates.push(date);
  }
  return dates;
};

const countWorkingDays = (start: Date, end: Date): number => {
  let count = 0;
  for (let date = start; date <= end; date = addDays(date, 1)) {
    if (!isWeekend(date)) count += 1;
  }
  return count;
};

export const getProjectSafetyMarginDays = (
  project: Project,
  tasks: Task[],
  enabled: boolean
): number => {
  if (!enabled) return 0;

  const { startDate, finishDate } = getProjectMarkerDates(project, tasks);
  if (!startDate || !finishDate) return 0;

  const rangeStart = startOfDay(startDate);
  const rangeEnd = startOfDay(finishDate);

  if (rangeStart > rangeEnd) return 0;

  const theoreticalDays = countWorkingDays(rangeStart, rangeEnd);
  if (theoreticalDays < 3) return 0;
  return Math.ceil(theoreticalDays * 0.1);
};
