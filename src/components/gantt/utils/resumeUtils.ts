import type { Project, Task } from '../types';
import { getTaskProgressCircles } from './layoutUtils';

export type ResumeCategory = 'done' | 'inProgress' | 'toDo';

export interface ResumeItem {
  id: string;
  layerId?: string;
  label: string;
  progress: number;
  progressSource?: 'Réel' | 'Théorique' | 'Sous-tâches';
}

export interface ResumeSections {
  done: ResumeItem[];
  inProgress: ResumeItem[];
  toDo: ResumeItem[];
}

export const buildResumeSections = (tasks: Task[], projects: Project[]): ResumeSections => {
  const sections: ResumeSections = { done: [], inProgress: [], toDo: [] };

  tasks.forEach(task => {
    const project = projects.find(candidate => candidate.id === task.projectId);
    const parent = task.parentId
      ? tasks.find(candidate => candidate.id === task.parentId)
      : undefined;
    const hasSubtasks = tasks.some(candidate => candidate.parentId === task.id);
    const layerProgress = getLayerProgress(task);
    const hasPlannedSubtasks = tasks.some(
      candidate => candidate.parentId === task.id && getLayerProgress(candidate) !== null
    );
    if (layerProgress === null && !hasPlannedSubtasks) return;

    const labelParts = [project?.name, parent?.name, task.name].filter(
      (part): part is string => !!part
    );
    const baseLabel = labelParts.join(' › ');
    const progressCircles = getTaskProgressCircles(task, tasks);
    const realProgressCircles = progressCircles.filter(circle => circle.source === 'reel');
    const resumeProgressCircles =
      realProgressCircles.length > 0 ? realProgressCircles : progressCircles;

    resumeProgressCircles.forEach((circle, index) => {
      const progress = normalizeProgress(circle.progress);
      const item: ResumeItem = {
        id: task.id,
        layerId: circle.source === 'task' ? layerProgress?.layerId : circle.id,
        label:
          resumeProgressCircles.length > 1
            ? `${baseLabel} — Barre ${index + 1}`
            : baseLabel,
        progress,
        progressSource: hasSubtasks
          ? 'Sous-tâches'
          : circle.source === 'reel'
            ? 'Réel'
            : circle.source === 'theorique'
              ? 'Théorique'
              : layerProgress?.source,
      };

      const category: ResumeCategory =
        progress >= 100 ? 'done' : progress > 0 ? 'inProgress' : 'toDo';
      sections[category].push(item);
    });
  });

  return sections;
};

const getLayerProgress = (
  task: Task
): { progress: number; source: 'Réel' | 'Théorique'; layerId: string } | null => {
  const layers = task.layers.filter(layer => layer.id !== `summary-${task.id}`);
  const realLayers = layers.filter(layer => layer.type === 'reel');
  const layersToCount =
    realLayers.length > 0 ? realLayers : layers.filter(layer => layer.type === 'theoretique');
  if (layersToCount.length === 0) return null;
  return {
    progress:
      layersToCount.reduce((total, layer) => total + (layer.progress ?? 0), 0) /
      layersToCount.length,
    source: realLayers.length > 0 ? 'Réel' : 'Théorique',
    layerId: layersToCount[0].id,
  };
};

const normalizeProgress = (progress: number): number =>
  Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0;
