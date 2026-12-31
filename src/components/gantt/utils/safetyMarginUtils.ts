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
      const task = tasks.find(
        candidate =>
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

/** Jours ouvrés après la date de fin (exclut week-ends). */
export const getSafetyMarginDates = (finishDate: Date, marginDays: number): Date[] => {
  if (marginDays <= 0) return [];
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

/**
 * Nombre de jours de marge pour un projet.
 * - option désactivée → 0
 * - besoin d'un drapeau FIN (sinon rien à prolonger)
 * - ~10 % des jours ouvrés entre début et fin (min 1 jour)
 * - si pas de drapeau DÉBUT : on prend le début le plus tôt des tâches du projet
 */
export const getProjectSafetyMarginDays = (
  project: Project,
  tasks: Task[],
  enabled: boolean
): number => {
  if (!enabled) return 0;

  const { startDate, finishDate } = getProjectMarkerDates(project, tasks);
  if (!finishDate) return 0;

  let rangeStart = startDate ? startOfDay(startDate) : null;
  const rangeEnd = startOfDay(finishDate);

  if (!rangeStart) {
    let minT: number | null = null;
    for (const task of tasks) {
      if (task.projectId !== project.id) continue;
      for (const layer of task.layers) {
        const t = layer.startDate.getTime();
        if (minT === null || t < minT) minT = t;
      }
    }
    if (minT !== null) rangeStart = startOfDay(new Date(minT));
  }

  if (!rangeStart || rangeStart > rangeEnd) {
    return 1; // au moins 1 jour si un drapeau fin existe
  }

  const theoreticalDays = countWorkingDays(rangeStart, rangeEnd);
  if (theoreticalDays <= 0) return 1;
  return Math.max(1, Math.ceil(theoreticalDays * 0.1));
};
