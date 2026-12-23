import { differenceInCalendarDays } from 'date-fns';
import type { Task, Project, TaskLayer } from '../types';
import { DAY_WIDTH, ROW_HEIGHT, PROJECT_ROW_HEIGHT, TASK_COLORS } from '../constants';
import { getEffectiveDates } from './dependencyUtils';

export interface OrganizedRow {
  type: 'project' | 'task' | 'subtask'; // ✅ Ajouté 'subtask'
  project?: Project;
  task?: Task;
  index?: number;
  depth?: number; // ✅ NOUVEAU : 0 = tâche, 1 = sous-tâche
}

/**
 * Organise les rows (projets + tâches) pour le rendu
 * L'ordre des données en entrée définit l'ordre d'affichage (tri déjà fait en amont si nécessaire)
 */
export const getOrganizedRows = (
  tasks: Task[],
  projects: Project[]
): OrganizedRow[] => {
  const rows: OrganizedRow[] = [];

  projects.forEach(project => {
    // Ligne projet
    rows.push({ type: 'project', project, index: 0 });

    if (!project.collapsed) {
      // Tâches racines du projet (sans parentId) - ordre déjà défini par l'array tasks
      const rootTasks = tasks.filter(t => t.projectId === project.id && !t.parentId);

      rootTasks.forEach((task, idx) => {
        // Ligne tâche
        rows.push({ type: 'task', task, index: idx, depth: 0 });

        // ✅ Sous-tâches si non pliées
        if (!task.subtaskCollapsed) {
          const subtasks = tasks.filter(t => t.parentId === task.id);

          subtasks.forEach((subtask, subIdx) => {
            rows.push({ type: 'subtask', task: subtask, index: subIdx, depth: 1 });
          });
        }
      });
    }
  });

  return rows;
};

/**
 * Calcule la hauteur totale du Gantt
 */
export const calculateTotalHeight = (rows: OrganizedRow[]): number => {
  return rows.reduce((acc, row) => {
    return acc + (row.type === 'project' ? PROJECT_ROW_HEIGHT : ROW_HEIGHT);
  }, 0);
};

export const isProjectHourly = (projectId: string, tasks: Task[]): boolean => {
  const rootTaskIds = new Set(
    tasks
      .filter(task => task.projectId === projectId && !task.parentId)
      .map(task => task.id)
  );
  const projectTasks = tasks.filter(
    task =>
      rootTaskIds.has(task.id) ||
      (task.parentId !== undefined && rootTaskIds.has(task.parentId))
  );
  return projectTasks.length > 0 && projectTasks.every(task => task.layers.every(layer => layer.hourly));
};

/**
 * Position Y absolue d'une tâche (pour les flèches SVG)
 */
export const getTaskAbsoluteY = (taskId: string, rows: OrganizedRow[]): number => {
  let y = 0;
  for (const row of rows) {
    if ((row.type === 'task' || row.type === 'subtask') && row.task?.id === taskId) {
      return y + ROW_HEIGHT / 2;
    }
    y += row.type === 'project' ? PROJECT_ROW_HEIGHT : ROW_HEIGHT;
  }
  return 0;
};

/**
 * Position et largeur d'une barre dans un calendrier
 */
export const getBarStyle = (
  start: Date,
  end: Date,
  rangeStart: Date,
  dayWidth = DAY_WIDTH,
  hourly = false
) => {
  if (hourly) {
    const hourWidth = dayWidth / 24;
    const left = (start.getTime() - rangeStart.getTime()) / (60 * 60 * 1000) * hourWidth;
    const width = Math.max(hourWidth, (end.getTime() - start.getTime()) / (60 * 60 * 1000) * hourWidth);
    return { left, width };
  }
  const startNorm = new Date(start);
  startNorm.setHours(0, 0, 0, 0);
  const endNorm = new Date(end);
  endNorm.setHours(0, 0, 0, 0);
  const startRangeNorm = new Date(rangeStart);
  startRangeNorm.setHours(0, 0, 0, 0);
  const left = differenceInCalendarDays(startNorm, startRangeNorm) * dayWidth;
  const width = (differenceInCalendarDays(endNorm, startNorm) + 1) * dayWidth;
  return { left, width };
};

/**
 * Index du calque dans le tri par durée
 */
export const getLayerSortedIndex = (task: Task, layerId: string): number => {
  const sorted = [...task.layers].sort((a, b) => {
    const durA = a.endDate.getTime() - a.startDate.getTime();
    const durB = b.endDate.getTime() - b.startDate.getTime();
    return durB - durA;
  });
  return sorted.findIndex(l => l.id === layerId);
};

/**
 * Décalage vertical du centre d'un calque par rapport au centre de sa ligne.
 */
export const getLayerVerticalOffset = (task: Task, layerId: string): number => {
  const layer = task.layers.find(item => item.id === layerId);
  if (!layer || !task.layers.some(item => item.type !== layer.type)) return 0;

  const layerHeight = (ROW_HEIGHT - 4) / 2;
  const layerTop = layer.type === 'theoretique' ? 1 : layerHeight + 3;
  return layerTop + layerHeight / 2 - ROW_HEIGHT / 2;
};

/**
 * Plage de dates d'un projet
 */
export const getProjectDateRange = (
  projectId: string,
  tasks: Task[]
): { start: Date; end: Date } | null => {
  const rootTasks = tasks.filter(task => task.projectId === projectId && !task.parentId);
  const rootTaskIds = new Set(rootTasks.map(task => task.id));
  const projectTasks = tasks.filter(
    task =>
      rootTaskIds.has(task.id) || (task.parentId !== undefined && rootTaskIds.has(task.parentId))
  );
  if (projectTasks.length === 0) return null;

  let minTime: number | null = null;
  let maxTime: number | null = null;
  let minDate: Date | null = null;
  let maxDate: Date | null = null;

  projectTasks.forEach(task => {
    const realLayers = task.layers.filter(layer => layer.type === 'reel');
    const layersToInclude = realLayers.length > 0 ? realLayers : task.layers;
    layersToInclude.forEach(layer => {
      const effectiveDates = getEffectiveDates(task.id, layer.id, tasks);
      const startT = effectiveDates.start.getTime();
      const endT = effectiveDates.end.getTime();

      if (minTime === null || startT < minTime) {
        minTime = startT;
        minDate = effectiveDates.start;
      }
      if (maxTime === null || endT > maxTime) {
        maxTime = endT;
        maxDate = effectiveDates.end;
      }
    });
  });

  if (minDate && maxDate) return { start: minDate, end: maxDate };
  return null;
};

/**
 * Progressions des tâches et sous-tâches, en privilégiant le réel.
 */
export const getTaskLayerProgress = (task: Task): number | null => {
  const layers = task.layers.filter(layer => layer.id !== `summary-${task.id}`);
  const realLayers = layers.filter(layer => layer.type === 'reel');
  const layersToCount =
    realLayers.length > 0 ? realLayers : layers.filter(layer => layer.type === 'theoretique');
  if (layersToCount.length === 0) return null;
  return (
    layersToCount.reduce((total, layer) => total + (layer.progress ?? 0), 0) / layersToCount.length
  );
};

const getConvertedTheoreticalSnapshotIds = (
  realLayers: TaskLayer[],
  theoreticalLayers: TaskLayer[]
): Set<string> =>
  new Set(
    theoreticalLayers
      .filter(theoreticalLayer =>
        realLayers.some(realLayer => {
          const snapshotPrefix = `${realLayer.id}-initial-theorique`;
          if (!theoreticalLayer.id.startsWith(snapshotPrefix)) return false;
          const suffix = theoreticalLayer.id.slice(snapshotPrefix.length);
          return suffix === '' || /^-\d+$/.test(suffix);
        })
      )
      .map(layer => layer.id)
  );

export const getCurrentTheoreticalForecast = (task: Task): TaskLayer | null => {
  const realLayers = task.layers.filter(layer => layer.type === 'reel');
  if (realLayers.length === 0) return null;

  const theoreticalLayers = task.layers.filter(
    layer => layer.type === 'theoretique' && layer.id !== `summary-${task.id}`
  );
  if (theoreticalLayers.length === 0) return null;

  const theoreticalLayerIds = new Set(theoreticalLayers.map(layer => layer.id));
  const convertedSnapshots = getConvertedTheoreticalSnapshotIds(realLayers, theoreticalLayers);
  const activeForecasts = theoreticalLayers.filter(
    layer =>
      !convertedSnapshots.has(layer.id) &&
      !theoreticalLayers.some(candidate => candidate.supersedesLayerId === layer.id)
  );
  const activeRevisions = activeForecasts.filter(
    layer =>
      !!layer.supersedesLayerId &&
      theoreticalLayerIds.has(layer.supersedesLayerId)
  );
  const forecastCandidates = activeRevisions.length > 0 ? activeRevisions : activeForecasts;
  if (forecastCandidates.length === 0) return null;

  return forecastCandidates.reduce((latest, candidate) =>
    candidate.startDate > latest.startDate ||
    (candidate.startDate.getTime() === latest.startDate.getTime() &&
      candidate.endDate > latest.endDate)
      ? candidate
      : latest
  );
};

export interface TaskProgressCircleMetric {
  id: string;
  progress: number;
  source: 'task' | 'reel' | 'theorique';
}

export const getTaskProgressCircles = (task: Task, tasks: Task[]): TaskProgressCircleMetric[] => {
  const subtasks = tasks.filter(candidate => candidate.parentId === task.id);
  if (subtasks.length > 0) {
    return [{ id: task.id, progress: getTaskProgress(task, tasks), source: 'task' }];
  }

  const realLayers = task.layers.filter(
    layer => layer.type === 'reel' && layer.id !== `summary-${task.id}`
  );
  const theoreticalLayers = task.layers.filter(
    layer => layer.type === 'theoretique' && layer.id !== `summary-${task.id}`
  );
  const convertedSnapshots = getConvertedTheoreticalSnapshotIds(realLayers, theoreticalLayers);
  const layers = [...realLayers, ...theoreticalLayers.filter(layer => !convertedSnapshots.has(layer.id))]
    .slice()
    .sort(
      (left, right) =>
        (left.type === 'reel' ? 0 : 1) - (right.type === 'reel' ? 0 : 1) ||
        left.startDate.getTime() - right.startDate.getTime()
    );

  if (layers.length === 0) {
    return [{ id: task.id, progress: getTaskProgress(task, tasks), source: 'task' }];
  }

  return layers.map(layer => ({
    id: layer.id,
    progress: layer.progress ?? 0,
    source: layer.type === 'reel' ? 'reel' : 'theorique',
  }));
};

export const getTaskProgress = (task: Task, tasks: Task[]): number => {
  const subtasks = tasks.filter(candidate => candidate.parentId === task.id);
  if (subtasks.length === 0) return getTaskLayerProgress(task) ?? 0;
  return (
    subtasks.reduce((total, subtask) => total + (getTaskLayerProgress(subtask) ?? 0), 0) /
    subtasks.length
  );
};

const getProjectTaskProgresses = (projectId: string, tasks: Task[]): number[] => {
  const rootTasks = tasks.filter(task => task.projectId === projectId && !task.parentId);
  const rootTaskIds = new Set(rootTasks.map(task => task.id));
  const projectTasks = tasks.filter(
    task =>
      rootTaskIds.has(task.id) || (task.parentId !== undefined && rootTaskIds.has(task.parentId))
  );
  return projectTasks.flatMap(task => {
    const hasProgress =
      getTaskLayerProgress(task) !== null ||
      tasks.some(
        candidate =>
          candidate.parentId === task.id && getTaskLayerProgress(candidate) !== null
      );
    return hasProgress
      ? getTaskProgressCircles(task, tasks).map(circle => circle.progress)
      : [];
  });
};

const averageProgress = (progresses: number[]): number | null => {
  if (progresses.length === 0) return null;
  return progresses.reduce((total, progress) => total + progress, 0) / progresses.length;
};

/**
 * Progression moyenne d'un projet.
 */
export const getProjectProgress = (projectId: string, tasks: Task[]): number | null =>
  averageProgress(getProjectTaskProgresses(projectId, tasks));

/**
 * Progression moyenne de toutes les tâches et sous-tâches des projets.
 */
export const getGlobalProjectProgress = (projects: Project[], tasks: Task[]): number | null =>
  averageProgress(projects.flatMap(project => getProjectTaskProgresses(project.id, tasks)));

/**
 * Couleur d'une tâche
 */
export const getTaskColor = (task: Task, tasks: Task[]): string => {
  const rootTask = task.parentId
    ? (tasks.find(candidate => candidate.id === task.parentId) ?? task)
    : task;
  const getPrimaryLayerColor = (candidate: Task) =>
    (candidate.layers.find(layer => layer.type === 'theoretique') || candidate.layers[0])?.color;
  const childColor = tasks
    .filter(candidate => candidate.parentId === rootTask.id)
    .map(getPrimaryLayerColor)
    .find((color): color is string => !!color);
  if (childColor) return childColor;

  const primaryLayerColor = getPrimaryLayerColor(rootTask);
  if (primaryLayerColor) return primaryLayerColor;
  const idx = tasks.findIndex(candidate => candidate.id === rootTask.id);
  const color = TASK_COLORS[idx % TASK_COLORS.length];
  return `hsl(${color.h} ${color.s}% ${color.l}%)`;
};
