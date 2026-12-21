import { useState } from 'react';
import type { Project, Task } from '../types';
import {
  addProjectMarker,
  removeProjectMarker,
  type ProjectMarkerType,
} from '../utils/markerUtils';

interface UseGanttMarkersProps {
  projects: Project[];
  tasks: Task[];
  onProjectsChange: (projects: Project[]) => void;
}

export interface UseGanttMarkersReturn {
  placingMarker: { projectId?: string; type: 'start' | 'finish' } | null;
  handleStartPlacingMarker: (projectId: string, type: 'start' | 'finish') => void;
  handleStartPlacingGlobalMarker: (type: 'start' | 'finish') => void;
  handleCancelPlacingMarker: () => void;
  handleStickMarker: (taskId: string, layerId: string) => void;
  handleRemoveMarker: (projectId: string, type: ProjectMarkerType, layerId?: string) => void;
  visibleProjectOptions: Set<string>;
  visibleTaskOptions: Set<string>;
  toggleProjectOptions: (projectId: string) => void;
  toggleTaskOptions: (taskId: string) => void;
}

export const useGanttMarkers = ({ projects, tasks, onProjectsChange }: UseGanttMarkersProps) => {
  const [placingMarker, setPlacingMarker] = useState<{
    projectId?: string;
    type: 'start' | 'finish';
  } | null>(null);

  // ✅ Options visibles (vides par défaut = tout masqué)
  const [visibleProjectOptions, setVisibleProjectOptions] = useState<Set<string>>(new Set());
  const [visibleTaskOptions, setVisibleTaskOptions] = useState<Set<string>>(new Set());

  // --- Marqueurs Start/Finish ---
  const handleStartPlacingMarker = (projectId: string, type: 'start' | 'finish') => {
    setPlacingMarker({ projectId, type });
  };

  const handleStartPlacingGlobalMarker = (type: 'start' | 'finish') => {
    setPlacingMarker(current => (current?.type === type && !current.projectId ? null : { type }));
  };

  const handleCancelPlacingMarker = () => {
    setPlacingMarker(null);
  };

  const handleStickMarker = (taskId: string, layerId: string) => {
    if (!placingMarker) return;
    const task = tasks.find(t => t.id === taskId);
    if (!task?.projectId || (placingMarker.projectId && task.projectId !== placingMarker.projectId))
      return;
    if (!task.layers.some(layer => layer.id === layerId)) return;

    onProjectsChange(
      projects.map(p => {
        if (p.id !== task.projectId) return p;
        return addProjectMarker(p, placingMarker.type, layerId);
      })
    );
    setPlacingMarker(null);
  };

  const handleRemoveMarker = (projectId: string, type: ProjectMarkerType, layerId?: string) => {
    onProjectsChange(
      projects.map(p => {
        if (p.id !== projectId) return p;
        return removeProjectMarker(p, type, layerId);
      })
    );
  };

  // --- Chevrons (options masquables) ---
  const toggleProjectOptions = (projectId: string) => {
    setVisibleProjectOptions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const toggleTaskOptions = (taskId: string) => {
    setVisibleTaskOptions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  return {
    placingMarker,
    handleStartPlacingMarker,
    handleStartPlacingGlobalMarker,
    handleCancelPlacingMarker,
    handleStickMarker,
    handleRemoveMarker,
    visibleProjectOptions,
    visibleTaskOptions,
    toggleProjectOptions,
    toggleTaskOptions,
  };
};
