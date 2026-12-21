import { createContext } from 'react';
import type { Task, Project, TaskLayer, LayerType } from './types';
import type { UseGanttTasksReturn } from './hooks/useGanttTasks';
import type { UseGanttProjectsReturn } from './hooks/useGanttProjects';
import type { UseGanttMarkersReturn } from './hooks/useGanttMarkers';
import type { UseGanttLayersReturn } from './hooks/useGanttLayers';
import type { UseGanttDragReturn } from './hooks/useGanttDrag';
import type { UseGanttResizeReturn } from './hooks/useGanttResize';
import type { TimelineZoomLevel } from './utils/timelineScale';

export const GanttContext = createContext<GanttContextValue | null>(null);

export interface GanttContextValue {
  // Core data
  tasks: Task[];
  projects: Project[];
  // UI state
  placingMarker: { projectId?: string; type: 'start' | 'finish' } | null;
  visibleTaskOptions: Set<string>;
  visibleProjectOptions: Set<string>;
  safetyMarginDays: Map<string, number>;
  safetyMarginEnabled: boolean;
  globalExpanded: boolean;
  weekendEnabled: boolean;
  hoveredTaskId: string | null;
  hoveredLayerId: string | null;
  focusDate: Date | null;
  // Computed values
  startDate: Date;
  dayWidth: number;
  totalWidth: number;
  days: Date[];
  todayIndex: number;
  todayColumnLeft: number;
  projectSafetyMargins: Map<string, number>;
  organizedRows: Array<{
    type: 'project' | 'task' | 'subtask';
    project?: Project;
    task?: Task;
    index?: number;
    depth?: number;
  }>;
  totalHeight: number;
  // Computed global project values
  globalProjectDateRange: { start: Date; end: Date } | null;
  globalProjectProgress: number | null;
  globalProjectMarkers: Array<{
    id: string;
    projectId: string;
    layerId: string;
    type: 'start' | 'finish';
    projectName: string;
    originalDate: Date;
    safetyMarginDays: number;
    date: Date;
  }>;
  globalProjectWarnings: Array<{
    id: string;
    taskName: string;
    layerId: string;
    type: 'début' | 'fin';
    date: Date;
    note: string | undefined;
  }>;
  // Refs
  containerRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  headerScrollRef: React.RefObject<HTMLDivElement | null>;
  hasDraggedRef: React.RefObject<boolean>;
  // Handlers - direct functions from hooks
  setHoveredTaskId: (id: string | null) => void;
  setHoveredLayerId: (id: string | null) => void;
  setFocusDate: (date: Date | null) => void;
  onPointerDown: (
    e: React.PointerEvent,
    taskId: string,
    layerId: string,
    layerType: LayerType,
    mode: 'move' | 'start' | 'end',
    origStart: Date,
    origEnd: Date
  ) => void;
  onDoubleClick: (taskId: string, layer: TaskLayer) => void;
  onStickMarker: (taskId: string, layerId: string) => void;
  onRemoveStartMarker: (projectId: string, layerId: string) => void;
  onRemoveFinishMarker: (projectId: string, layerId: string) => void;
  navigateToTask: (taskId: string) => void;
  navigateToProject: (projectId: string) => void;
  // Hook returns
  tasksHooks: UseGanttTasksReturn;
  projectsHooks: UseGanttProjectsReturn;
  markersHooks: UseGanttMarkersReturn;
  layersHooks: UseGanttLayersReturn;
  dragHooks: UseGanttDragReturn;
  resizeHooks: UseGanttResizeReturn;
  // Helpers
  getTaskColor: (task: Task) => string;
  getProjectMarkerLayerIds: (project: Project, type: 'start' | 'finish') => string[];
  getSafetyMarginDates: (date: Date, days: number) => Date[];
  // Navigation
  zoomLevel: TimelineZoomLevel;
  zoomTo: (zoomLevel: TimelineZoomLevel) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  navigateToMonth: (month: Date) => void;
  scrollLeft: () => void;
  scrollRight: () => void;
  currentMonth: Date;
  dateRange: { start: Date; end: Date };
  pendingScroll: { direction: -1 | 1; addedDays: number } | null;
  setPendingScroll: (value: { direction: -1 | 1; addedDays: number } | null) => void;
  setDateRange: React.Dispatch<React.SetStateAction<{ start: Date; end: Date }>>;
  focusColumnLeft: number;
}

export const GanttProvider = ({ children, value }: { children: React.ReactNode; value: GanttContextValue }) => (
  <GanttContext.Provider value={value}>{children}</GanttContext.Provider>
);
