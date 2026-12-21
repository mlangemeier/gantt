import { addDays, isWeekend, startOfDay } from 'date-fns';
import type { Project, Task } from '../types';
import { getEffectiveDates } from './dependencyUtils';
import { getProjectMarkerLayerIds } from './markerUtils';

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

/**
 * Trouve toutes les dates de marqueurs Start (drapeau vert) dans TOUS les projets/tâches
 */
const getAllStartMarkerDates = (tasks: Task[]): Date[] => {
  const dates: Date[] = [];
  tasks.forEach(task => {
    task.layers.forEach(layer => {
      const projectMarkerLayerIds = getProjectMarkerLayerIds(
        { id: '', name: '', collapsed: false, startLayerIds: [layer.id], finishLayerIds: [] },
        'start'
      );
      if (projectMarkerLayerIds.includes(layer.id)) {
        const effectiveDates = getEffectiveDates(task.id, layer.id, tasks);
        dates.push(startOfDay(effectiveDates.start));
      }
    });
  });
  return dates;
};

/**
 * Trouve toutes les dates de marqueurs Finish (drapeau damier) dans TOUS les projets/tâches
 */
const getAllFinishMarkerDates = (tasks: Task[]): Date[] => {
  const dates: Date[] = [];
  tasks.forEach(task => {
    task.layers.forEach(layer => {
      const projectMarkerLayerIds = getProjectMarkerLayerIds(
        { id: '', name: '', collapsed: false, startLayerIds: [], finishLayerIds: [layer.id] },
        'finish'
      );
      if (projectMarkerLayerIds.includes(layer.id)) {
        const effectiveDates = getEffectiveDates(task.id, layer.id, tasks);
        dates.push(startOfDay(effectiveDates.end));
      }
    });
  });
  return dates;
};

export const getProjectSafetyMarginDays = (
  project: Project,
  tasks: Task[],
  enabled: boolean
): number => {
  if (!enabled) return 0;

  // ✅ NOUVEAU : Chercher TOUS les marqueurs Start et Finish dans TOUS les projets
  const allStartDates = getAllStartMarkerDates(tasks);
  const allFinishDates = getAllFinishMarkerDates(tasks);

  if (allStartDates.length === 0 || allFinishDates.length === 0) return 0;

  // Prendre le start le plus tôt et le finish le plus tard
  const rangeStart = startOfDay(new Date(Math.min(...allStartDates.map(d => d.getTime()))));
  const rangeEnd = startOfDay(new Date(Math.max(...allFinishDates.map(d => d.getTime()))));

  if (rangeStart > rangeEnd) return 0;

  // Calculer les jours ouvrés entre les deux drapeaux
  const theoreticalDays = countWorkingDays(rangeStart, rangeEnd);

  if (theoreticalDays < 3) return 0;
  const rate = theoreticalDays >= 20 ? 0.1 : 0.2;
  return Math.floor(theoreticalDays * rate);
};
