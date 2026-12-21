import type { Project, Task, TaskLayer } from '../types';
import { getEffectiveDates } from './dependencyUtils';

export type ProjectMarkerType = 'start' | 'finish';

export const getProjectMarkerLayerIds = (project: Project, type: ProjectMarkerType): string[] => {
  const legacyLayerId = type === 'start' ? project.startLayerId : project.finishLayerId;
  const layerIds = type === 'start' ? project.startLayerIds : project.finishLayerIds;
  return [...new Set([legacyLayerId, ...(layerIds ?? [])].filter((id): id is string => !!id))];
};

export const addProjectMarker = (
  project: Project,
  type: ProjectMarkerType,
  layerId: string
): Project => {
  const layerIds = [...new Set([...getProjectMarkerLayerIds(project, type), layerId])];
  return type === 'start'
    ? { ...project, startLayerId: layerIds[0], startLayerIds: layerIds }
    : { ...project, finishLayerId: layerIds[0], finishLayerIds: layerIds };
};

export const removeProjectMarker = (
  project: Project,
  type: ProjectMarkerType,
  layerId?: string
): Project => {
  const layerIds = getProjectMarkerLayerIds(project, type);
  const remaining = layerId ? layerIds.filter(id => id !== layerId) : [];
  return type === 'start'
    ? { ...project, startLayerId: remaining[0], startLayerIds: remaining }
    : { ...project, finishLayerId: remaining[0], finishLayerIds: remaining };
};

/**
 * Get the start and finish dates for a project based on its markers.
 * Returns an object with startDate, finishDate, and the number of days between them (inclusive).
 */
export const getProjectMarkerDates = (
  project: Project,
  tasks: Task[]
): { startDate: Date | null; finishDate: Date | null; days: number | null } => {
  const startLayerIds = getProjectMarkerLayerIds(project, 'start');
  const finishLayerIds = getProjectMarkerLayerIds(project, 'finish');

  let startDate: Date | null = null;
  let finishDate: Date | null = null;

  // Get the earliest start date from all start markers
  for (const layerId of startLayerIds) {
    const task = tasks.find(item => item.projectId === project.id && item.layers.some(layer => layer.id === layerId));
    const layer = task?.layers.find(item => item.id === layerId);
    if (task && layer) {
      const effectiveDates = getEffectiveDates(task.id, layer.id, tasks);
      if (!startDate || effectiveDates.start < startDate) {
        startDate = effectiveDates.start;
      }
    }
  }

  // Get the latest finish date from all finish markers
  for (const layerId of finishLayerIds) {
    const task = tasks.find(item => item.projectId === project.id && item.layers.some(layer => layer.id === layerId));
    const layer = task?.layers.find(item => item.id === layerId);
    if (task && layer) {
      const effectiveDates = getEffectiveDates(task.id, layer.id, tasks);
      if (!finishDate || effectiveDates.end > finishDate) {
        finishDate = effectiveDates.end;
      }
    }
  }

  let days: number | null = null;
  if (startDate && finishDate) {
    const diffTime = finishDate.getTime() - startDate.getTime();
    days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // inclusive
  }

  return { startDate, finishDate, days };
};
