import { createContext } from 'react';
import type { Task, Project, TaskLayer, LayerType } from './types';
import type { UseGanttTasksReturn } from './hooks/useGanttTasks';
import type { UseGanttProjectsReturn } from './hooks/useGanttProjects';
import type { UseGanttMarkersReturn } from './hooks/useGanttMarkers';
import type { UseGanttLayersReturn } from './hooks/useGanttLayers';
import type { UseGanttDragReturn } from './hooks/useGanttDrag';
import type { UseGanttResizeReturn } from './hooks/useGanttResize';
import type { TimelineZoomLevel } from './utils/timelineScale';

/**
 * ==========================================
 * SPLIT CONTEXTS FOR PERFORMANCE
 * ==========================================
 *
 * GanttDataContext: Rarely changes (tasks, projects)
 * GanttUIContext: Changes frequently (hover, focus, sidebar)
 * GanttComputedContext: Memoized computed values
 * GanttActionsContext: Stable handlers
 */

// ==========================================
// 1. DATA CONTEXT - Stable data
// ==========================================
export interface GanttDataContextValue {
  tasks: Task[];
  projects: Project[];
}

export const GanttDataContext = createContext<GanttDataContextValue | null>(null);

// ==========================================
// 2. UI STATE CONTEXT - Frequent changes
// ==========================================
export interface GanttUIContextValue {
  placingMarker: { projectId?: string; type: 'start' | 'finish' } | null;
  visibleTaskOptions: Set<string>;
  visibleProjectOptions: Set<string>;
  safetyMarginEnabled: boolean;
  globalExpanded: boolean;
  weekendEnabled: boolean;
  hoveredTaskId: string | null;
  hoveredLayerId: string | null;
  focusDate: Date | null;
  sidebarWidth: number;
  setSidebarWidth: (width: number) => void;
  setHoveredTaskId: (id: string | null) => void;
  setHoveredLayerId: (id: string | null) => void;
  setFocusDate: (date: Date | null) => void;
  // Mobile sidebar
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  // Header scroll sync
  headerScrollRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  isResizing: boolean;
  handleResizeStart: (e: React.PointerEvent) => void;
}

export const GanttUIContext = createContext<GanttUIContextValue | null>(null);

// ==========================================
// 3. COMPUTED CONTEXT - Memoized values
// ==========================================
export interface GanttComputedContextValue {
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
  focusColumnLeft: number;
  focusDate: Date | null;
  currentMonth: Date;
  dateRange: { start: Date; end: Date };
  pendingScroll: { direction: -1 | 1; addedDays: number } | null;
  setPendingScroll: (value: { direction: -1 | 1; addedDays: number } | null) => void;
  setDateRange: React.Dispatch<React.SetStateAction<{ start: Date; end: Date }>>;
  safetyMarginDays: Map<string, number>;
}

export const GanttComputedContext = createContext<GanttComputedContextValue | null>(null);

// ==========================================
// 4. ACTIONS CONTEXT - Stable handlers
// ==========================================
export interface GanttActionsContextValue {
  // Refs
  containerRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  headerScrollRef: React.RefObject<HTMLDivElement | null>;
  hasDraggedRef: React.RefObject<boolean>;
  // Handlers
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
}

export const GanttActionsContext = createContext<GanttActionsContextValue | null>(null);

// ==========================================
// 5. NAVIGATION CONTEXT - Date/navigation state
// ==========================================
export interface GanttNavigationContextValue {
  currentMonth: Date;
  zoomLevel: TimelineZoomLevel;
  zoomTo: (zoomLevel: TimelineZoomLevel) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  dateRange: { start: Date; end: Date };
  navigateToMonth: (month: Date) => void;
  scrollLeft: () => void;
  scrollRight: () => void;
  pendingScroll: { direction: -1 | 1; addedDays: number } | null;
  setPendingScroll: (value: { direction: -1 | 1; addedDays: number } | null) => void;
  setDateRange: React.Dispatch<React.SetStateAction<{ start: Date; end: Date }>>;
}

export const GanttNavigationContext = createContext<GanttNavigationContextValue | null>(null);

// ==========================================
// Helper hook to access all contexts
// ==========================================
import { useContext } from 'react';

export const useGanttData = () => {
  const ctx = useContext(GanttDataContext);
  if (!ctx) throw new Error('useGanttData must be used within GanttDataProvider');
  return ctx;
};

export const useGanttUI = () => {
  const ctx = useContext(GanttUIContext);
  if (!ctx) throw new Error('useGanttUI must be used within GanttUIProvider');
  return ctx;
};

export const useGanttComputed = () => {
  const ctx = useContext(GanttComputedContext);
  if (!ctx) throw new Error('useGanttComputed must be used within GanttComputedProvider');
  return ctx;
};

export const useGanttActions = () => {
  const ctx = useContext(GanttActionsContext);
  if (!ctx) throw new Error('useGanttActions must be used within GanttActionsProvider');
  return ctx;
};

export const useGanttNavigation = () => {
  const ctx = useContext(GanttNavigationContext);
  if (!ctx) throw new Error('useGanttNavigation must be used within GanttNavigationProvider');
  return ctx;
};

// ==========================================
// Combined hook for backward compatibility
// ==========================================
import type { GanttContextValue } from './GanttContextTypes';

export const useGanttContext = (): GanttContextValue => {
  const data = useGanttData();
  const ui = useGanttUI();
  const computed = useGanttComputed();
  const actions = useGanttActions();
  const nav = useGanttNavigation();

  return {
    // Core data
    tasks: data.tasks,
    projects: data.projects,
    // UI state
    placingMarker: ui.placingMarker,
    visibleTaskOptions: ui.visibleTaskOptions,
    visibleProjectOptions: ui.visibleProjectOptions,
    safetyMarginDays: computed.safetyMarginDays,
    safetyMarginEnabled: ui.safetyMarginEnabled,
    globalExpanded: ui.globalExpanded,
    weekendEnabled: ui.weekendEnabled,
    hoveredTaskId: ui.hoveredTaskId,
    hoveredLayerId: ui.hoveredLayerId,
    focusDate: ui.focusDate,
    // Computed values
    startDate: computed.startDate,
    dayWidth: computed.dayWidth,
    totalWidth: computed.totalWidth,
    days: computed.days,
    todayIndex: computed.todayIndex,
    todayColumnLeft: computed.todayColumnLeft,
    projectSafetyMargins: computed.projectSafetyMargins,
    organizedRows: computed.organizedRows,
    totalHeight: computed.totalHeight,
    globalProjectDateRange: computed.globalProjectDateRange,
    globalProjectProgress: computed.globalProjectProgress,
    globalProjectMarkers: computed.globalProjectMarkers,
    globalProjectWarnings: computed.globalProjectWarnings,
    // Refs
    containerRef: actions.containerRef,
    scrollContainerRef: actions.scrollContainerRef,
    headerScrollRef: actions.headerScrollRef,
    hasDraggedRef: actions.hasDraggedRef,
    // Handlers
    setHoveredTaskId: ui.setHoveredTaskId,
    setHoveredLayerId: ui.setHoveredLayerId,
    setFocusDate: ui.setFocusDate,
    onPointerDown: actions.onPointerDown,
    onDoubleClick: actions.onDoubleClick,
    onStickMarker: actions.onStickMarker,
    onRemoveStartMarker: actions.onRemoveStartMarker,
    onRemoveFinishMarker: actions.onRemoveFinishMarker,
    navigateToTask: actions.navigateToTask,
    navigateToProject: actions.navigateToProject,
    // Hook returns
    tasksHooks: actions.tasksHooks,
    projectsHooks: actions.projectsHooks,
    markersHooks: actions.markersHooks,
    layersHooks: actions.layersHooks,
    dragHooks: actions.dragHooks,
    resizeHooks: actions.resizeHooks,
    // Helpers
    getTaskColor: actions.getTaskColor,
    getProjectMarkerLayerIds: actions.getProjectMarkerLayerIds,
    getSafetyMarginDates: actions.getSafetyMarginDates,
    // Navigation
    zoomLevel: nav.zoomLevel,
    zoomTo: nav.zoomTo,
    zoomIn: nav.zoomIn,
    zoomOut: nav.zoomOut,
    navigateToMonth: nav.navigateToMonth,
    scrollLeft: nav.scrollLeft,
    scrollRight: nav.scrollRight,
    currentMonth: nav.currentMonth,
    dateRange: nav.dateRange,
    pendingScroll: nav.pendingScroll,
    setPendingScroll: nav.setPendingScroll,
    setDateRange: nav.setDateRange,
    focusColumnLeft: computed.focusColumnLeft,
  };
};