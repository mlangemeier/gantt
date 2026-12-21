import { useState, useMemo, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  addMonths,
  eachDayOfInterval,
  addDays,
  differenceInCalendarDays,
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  isToday,
} from 'date-fns';
import type { Task, Project } from './types';
import { LayerModal } from './LayerModal';
import { ROW_HEIGHT, PROJECT_ROW_HEIGHT } from './constants';
import { useResponsiveDayWidth } from '../../hooks/useMobile';
import { SidebarDrawer } from '../SidebarDrawer';
import {
  getOrganizedRows,
  calculateTotalHeight,
  getBarStyle,
  getProjectDateRange,
  getGlobalProjectProgress,
  getTaskColor,
  isProjectHourly,
} from './utils/layoutUtils';
import { getSubtaskSummary } from './utils/subtaskUtils';
import {
  getEffectiveDates,
  syncTheoreticalDependenciesToRealLayers,
} from './utils/dependencyUtils';
import {
  addProjectMarker,
  getProjectMarkerLayerIds,
  removeProjectMarker,
} from './utils/markerUtils';
import {
  getLatestFinishMarker,
  getProjectSafetyMarginDays,
  getSafetyMarginDates,
} from './utils/safetyMarginUtils';
import { useGanttDrag } from './hooks/useGanttDrag';
import { useGanttResize } from './hooks/useGanttResize';
import { useGanttTasks } from './hooks/useGanttTasks';
import { useGanttProjects } from './hooks/useGanttProjects';
import { useGanttLayers } from './hooks/useGanttLayers';
import { useGanttMarkers } from './hooks/useGanttMarkers';
import { ProjectRow } from '../ProjectRow';
import { TaskRow } from '../TaskRow';
import { SubtaskRow } from '../SubtaskRow';
import { GanttBars } from '../GanttBars';
import { GanttDependencies } from '../GanttDependencies';
import { MarkerNotification } from '../MarkerNotification';
import { EmptyState } from '../EmptyState';
import { GlobalProjectRowSidebar, GlobalProjectRowTimeline } from './GlobalProjectRow';
import { TimelineHeader, NavigationToolbar } from './TimelineHeader';
import { FocusColumn } from './FocusColumn';
import { ProjectTimelineRow } from './ProjectTimelineRow';
import {
  GanttDataContext,
  GanttUIContext,
  GanttComputedContext,
  GanttActionsContext,
  GanttNavigationContext,
} from './GanttContexts';
import { GanttContext } from './GanttContextTypes';
import type { GanttContextValue } from './GanttContextTypes';
import {
  alignTimelineRangeToWeeks,
  getTimelineDayWidth,
  getTimelineZoomAnchorDayOffset,
  TIMELINE_ZOOM_LEVELS,
  type TimelineZoomLevel,
} from './utils/timelineScale';
import { useVirtualizer } from '@tanstack/react-virtual';

interface Props {
  tasks: Task[];
  projects: Project[];
  onTasksChange: (tasks: Task[]) => void;
  onTasksPreview?: (tasks: Task[]) => void;
  onTasksCommit?: (previousTasks: Task[]) => void;
  onProjectsChange: (projects: Project[]) => void;
  onStateChange?: (tasks: Task[], projects: Project[]) => void;
  onError?: (error: Error) => void; // ✅ NOUVEAU
  safetyMarginEnabled: boolean;
  globalExpanded: boolean;
  weekendEnabled: boolean;
  resumeTarget: { id: string; layerId?: string; requestId: number } | null;
  navigationToolbarContainer: HTMLDivElement | null;
}

export const GanttChart = ({
  tasks,
  projects,
  onTasksChange,
  onTasksPreview,
  onTasksCommit,
  onProjectsChange,
  onStateChange,
  onError,
  safetyMarginEnabled,
  globalExpanded,
  weekendEnabled,
  resumeTarget,
  navigationToolbarContainer,
}: Props) => {
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [hoveredLayerId, setHoveredLayerId] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [zoomLevel, setZoomLevel] = useState<TimelineZoomLevel>('day');
  const [timelineViewportWidth, setTimelineViewportWidth] = useState(0);
  const [dateRange, setDateRange] = useState(() => {
    const monthStart = startOfMonth(new Date());
    return {
      start: addDays(startOfDay(monthStart), -2),
      end: addDays(startOfDay(endOfMonth(monthStart)), 3),
    };
  });
  const [pendingScroll, setPendingScroll] = useState<{
    direction: -1 | 1;
    addedDays: number;
  } | null>(null);
  const [pendingResumeNavigation, setPendingResumeNavigation] = useState<{
    taskId?: string;
    layerId?: string;
    projectId?: string;
  } | null>(null);
  const [focusDate, setFocusDate] = useState<Date | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // ✅ Responsive
  const responsiveDayWidth = useResponsiveDayWidth();

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const headerScrollRef = useRef<HTMLDivElement>(null);
  const lastHandledResumeRequestRef = useRef<number | null>(null);
  const pendingZoomAnchorRef = useRef<Date | null>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const updateViewportWidth = () => setTimelineViewportWidth(container.clientWidth);
    updateViewportWidth();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateViewportWidth);
      return () => window.removeEventListener('resize', updateViewportWidth);
    }

    const observer = new ResizeObserver(updateViewportWidth);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const globalProjectDateRange = useMemo(
    () =>
      projects.reduce<{ start: Date; end: Date } | null>((range, project) => {
        const projectRange = getProjectDateRange(project.id, tasks);
        if (!projectRange) return range;
        if (!range) return projectRange;
        return {
          start: projectRange.start < range.start ? projectRange.start : range.start,
          end: projectRange.end > range.end ? projectRange.end : range.end,
        };
      }, null),
    [projects, tasks]
  );
  const dateCount = differenceInCalendarDays(dateRange.end, dateRange.start) + 1;
  const dayWidth = getTimelineDayWidth(
    zoomLevel,
    responsiveDayWidth,
    dateCount,
    timelineViewportWidth
  );

  const zoomTo = useCallback(
    (nextZoomLevel: TimelineZoomLevel) => {
      if (nextZoomLevel === zoomLevel) return;

      let anchorDate: Date;
      if (nextZoomLevel !== 'day' && globalProjectDateRange) {
        const scheduleStart = addDays(startOfDay(globalProjectDateRange.start), -2);
        const scheduleEnd = addDays(startOfDay(globalProjectDateRange.end), 3);
        setDateRange(current => {
          const expandedRange = {
            start: scheduleStart < current.start ? scheduleStart : current.start,
            end: scheduleEnd > current.end ? scheduleEnd : current.end,
          };
          const nextRange =
            nextZoomLevel === 'week' ? alignTimelineRangeToWeeks(expandedRange) : expandedRange;
          if (
            nextRange.start.getTime() === current.start.getTime() &&
            nextRange.end.getTime() === current.end.getTime()
          ) {
            return current;
          }
          return nextRange;
        });
        const scheduleDuration =
          differenceInCalendarDays(globalProjectDateRange.end, globalProjectDateRange.start) + 1;
        anchorDate = addDays(
          startOfDay(globalProjectDateRange.start),
          Math.floor(scheduleDuration / 2)
        );
      } else {
        const container = scrollContainerRef.current;
        const centerOffset = container
          ? getTimelineZoomAnchorDayOffset(
              container.scrollLeft,
              container.clientWidth,
              dayWidth,
              dateCount
            )
          : dateCount / 2;
        anchorDate = addDays(startOfDay(dateRange.start), Math.floor(centerOffset));
        if (nextZoomLevel === 'week') {
          setDateRange(current => {
            const alignedRange = alignTimelineRangeToWeeks(current);
            if (
              alignedRange.start.getTime() === current.start.getTime() &&
              alignedRange.end.getTime() === current.end.getTime()
            ) {
              return current;
            }
            return alignedRange;
          });
        }
      }

      pendingZoomAnchorRef.current = anchorDate;
      setCurrentMonth(startOfMonth(anchorDate));
      setPendingScroll(null);
      setZoomLevel(nextZoomLevel);
    },
    [
      zoomLevel,
      globalProjectDateRange,
      setDateRange,
      dayWidth,
      dateCount,
      dateRange.start,
      setCurrentMonth,
      setPendingScroll,
      setZoomLevel,
    ]
  );

  const zoomIn = useCallback(() => {
    const currentIndex = TIMELINE_ZOOM_LEVELS.indexOf(zoomLevel);
    if (currentIndex > 0) zoomTo(TIMELINE_ZOOM_LEVELS[currentIndex - 1]);
  }, [zoomLevel, zoomTo]);

  const zoomOut = useCallback(() => {
    const currentIndex = TIMELINE_ZOOM_LEVELS.indexOf(zoomLevel);
    if (currentIndex < TIMELINE_ZOOM_LEVELS.length - 1) {
      zoomTo(TIMELINE_ZOOM_LEVELS[currentIndex + 1]);
    }
  }, [zoomLevel, zoomTo]);

  useLayoutEffect(() => {
    const anchorDate = pendingZoomAnchorRef.current;
    const container = scrollContainerRef.current;
    if (!anchorDate || !container) return;

    const anchorOffset = differenceInCalendarDays(anchorDate, startOfDay(dateRange.start)) + 0.5;
    const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
    container.scrollTo({
      left: Math.max(
        0,
        Math.min(anchorOffset * dayWidth - container.clientWidth / 2, maxScrollLeft)
      ),
    });
    pendingZoomAnchorRef.current = null;
  }, [zoomLevel, dateRange, dayWidth]);

  const markersHooks = useGanttMarkers({ projects, tasks, onProjectsChange });
  const tasksHooks = useGanttTasks({ tasks, onTasksChange });

  const { dragState, hasDraggedRef, handlePointerDown } = useGanttDrag({
    tasks,
    onTasksChange,
    onTasksPreview,
    onTasksCommit,
    placingMarker: markersHooks.placingMarker,
    propagateParentDates: tasksHooks.propagateParentDates,
    onDragError: onError,
    dayWidth,
    hourlyScale: zoomLevel === 'hour',
    weekendEnabled,
  });

  const { sidebarWidth, setSidebarWidth, isResizing, handleResizeStart } = useGanttResize({
    containerRef,
  });
  const projectsHooks = useGanttProjects({ projects, tasks, onTasksChange, onProjectsChange });
  const layersHooks = useGanttLayers({ tasks, onTasksChange, hasDraggedRef });

  useEffect(() => {
    if (!resumeTarget || lastHandledResumeRequestRef.current === resumeTarget.requestId) return;
    lastHandledResumeRequestRef.current = resumeTarget.requestId;

    const task = tasks.find(candidate => candidate.id === resumeTarget.id);
    if (!task) return;

    if (projects.some(project => project.id === task.projectId && project.collapsed)) {
      onProjectsChange(
        projects.map(project =>
          project.id === task.projectId ? { ...project, collapsed: false } : project
        )
      );
    }

    if (task.parentId) {
      const parent = tasks.find(candidate => candidate.id === task.parentId);
      if (parent?.subtaskCollapsed) {
        onTasksChange(
          tasks.map(candidate =>
            candidate.id === parent.id ? { ...candidate, subtaskCollapsed: false } : candidate
          )
        );
      }
    }

    const layer = task.layers.find(candidate => candidate.id === resumeTarget.layerId);
    if (layer) {
      const { start, end } = getEffectiveDates(task.id, layer.id, tasks);
      const layerStart = startOfDay(start);
      const layerEnd = startOfDay(end);
      const visibleStart = startOfDay(dateRange.start);
      const visibleEnd = startOfDay(dateRange.end);
      let nextStart =
        layerStart < visibleStart
          ? addDays(startOfDay(startOfMonth(layerStart)), -2)
          : dateRange.start;
      let nextEnd =
        layerEnd > visibleEnd ? addDays(startOfDay(endOfMonth(layerEnd)), 3) : dateRange.end;

      if (zoomLevel === 'week') {
        const weeklyRange = alignTimelineRangeToWeeks({ start: nextStart, end: nextEnd });
        nextStart = weeklyRange.start;
        nextEnd = weeklyRange.end;
      }

      if (
        nextStart.getTime() !== dateRange.start.getTime() ||
        nextEnd.getTime() !== dateRange.end.getTime()
      ) {
        setDateRange({ start: nextStart, end: nextEnd });
      }
      setCurrentMonth(startOfMonth(layerStart));
    }

    setPendingResumeNavigation({ taskId: task.id, layerId: layer?.id });
  }, [resumeTarget, tasks, projects, onTasksChange, onProjectsChange, dateRange, zoomLevel]);

  const projectSafetyMargins = useMemo(
    () =>
      new Map(
        projects.map(project => [
          project.id,
          getProjectSafetyMarginDays(project, tasks, safetyMarginEnabled),
        ])
      ),
    [projects, tasks, safetyMarginEnabled]
  );

  const commitDataChange = (nextTasks: Task[], nextProjects: Project[]) => {
    if (onStateChange) {
      onStateChange(nextTasks, nextProjects);
      return;
    }
    if (nextTasks !== tasks) onTasksChange(nextTasks);
    if (nextProjects !== projects) onProjectsChange(nextProjects);
  };

  // ✅ Keyboard Navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      // Don't handle keys if user is typing in an input
      if (
        isInput &&
        (e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight' ||
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown')
      ) {
        return;
      }

      // Arrow keys for timeline navigation
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const container = scrollContainerRef.current;
        if (!container) return;
        const scrollAmount = dayWidth * 3; // 3 days
        container.scrollBy({
          left: e.key === 'ArrowLeft' ? -scrollAmount : scrollAmount,
          behavior: 'smooth',
        });
      }

      // Arrow Up/Down for task navigation
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const taskRows = Array.from(containerRef.current?.querySelectorAll('[data-task-id]') || []);
        const currentIndex = taskRows.findIndex(
          row => row === document.activeElement || row.contains(document.activeElement as Node)
        );
        if (currentIndex >= 0) {
          const nextIndex =
            e.key === 'ArrowUp'
              ? Math.max(0, currentIndex - 1)
              : Math.min(taskRows.length - 1, currentIndex + 1);
          (taskRows[nextIndex] as HTMLElement)?.focus();
        }
      }

      // Home/End for timeline start/end
      if (e.key === 'Home') {
        e.preventDefault();
        scrollContainerRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
      }
      if (e.key === 'End') {
        e.preventDefault();
        scrollContainerRef.current?.scrollTo({
          left: scrollContainerRef.current?.scrollWidth || 0,
          behavior: 'smooth',
        });
      }

      // Escape to close modals/sidebar
      if (e.key === 'Escape') {
        if (isSidebarOpen) setIsSidebarOpen(false);
        if (layersHooks.editingLayer) layersHooks.setEditingLayer(null);
        if (markersHooks.placingMarker) markersHooks.handleCancelPlacingMarker();
      }
    },
    [isSidebarOpen, dayWidth, layersHooks, markersHooks]
  );

  const addMarkersToNewLayer = (
    taskId: string,
    layerId: string,
    sourceTasks: Task[],
    sourceProjects: Project[]
  ) => {
    const sourceTask = sourceTasks.find(task => task.id === taskId);
    if (!sourceTask?.projectId) return sourceProjects;

    return sourceProjects.map(project => {
      if (project.id !== sourceTask.projectId) return project;
      let updatedProject = project;
      for (const type of ['start', 'finish'] as const) {
        const hasMarkerOnTask = sourceTask.layers.some(layer =>
          getProjectMarkerLayerIds(project, type).includes(layer.id)
        );
        if (hasMarkerOnTask) updatedProject = addProjectMarker(updatedProject, type, layerId);
      }
      return updatedProject;
    });
  };

  const { days, todayIndex } = useMemo(() => {
    const days = eachDayOfInterval(dateRange);
    const todayIdx = days.findIndex(d => isToday(d));
    return { days, todayIndex: todayIdx };
  }, [dateRange]);

  const startDate = dateRange.start;
  const totalWidth = days.length * dayWidth;
  const todayColumnLeft = todayIndex >= 0 ? todayIndex * dayWidth : 0;
  const hasTasks = tasks.length > 0;
  const organizedRows = getOrganizedRows(tasks, projects);
  const totalHeight = calculateTotalHeight(organizedRows);

  // ✅ Virtualizer for sidebar rows
  const rowsScrollRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: organizedRows.length,
    getScrollElement: () => rowsScrollRef.current,
    estimateSize: index =>
      organizedRows[index]?.type === 'project' ? PROJECT_ROW_HEIGHT : ROW_HEIGHT,
    overscan: 5,
    scrollMargin: PROJECT_ROW_HEIGHT,
  });

  const navigateToTask = useCallback(
    (taskId: string) => {
      const task = tasks.find(candidate => candidate.id === taskId);
      if (!task) return;
      const regularLayers = task.layers.filter(layer => layer.id !== `summary-${task.id}`);
      const realLayers = regularLayers.filter(layer => layer.type === 'reel');
      const layersToNavigate =
        realLayers.length > 0
          ? realLayers
          : regularLayers.filter(layer => layer.type === 'theoretique');
      const layer = layersToNavigate[0] ?? task.layers[0];
      setPendingResumeNavigation({ taskId, layerId: layer?.id });
    },
    [tasks]
  );

  const navigateToProject = useCallback((projectId: string) => {
    setPendingResumeNavigation({ projectId });
  }, []);

  useEffect(() => {
    if (!pendingResumeNavigation) return;

    const ensureVisibleRange = (range: { start: Date; end: Date }): boolean => {
      const visibleStart = startOfDay(dateRange.start);
      const visibleEnd = startOfDay(dateRange.end);
      let nextStart = dateRange.start;
      let nextEnd = dateRange.end;

      if (startOfDay(range.start) < visibleStart) {
        nextStart = addDays(startOfDay(startOfMonth(range.start)), -2);
      }
      if (startOfDay(range.end) > visibleEnd) {
        nextEnd = addDays(startOfDay(endOfMonth(range.end)), 3);
      }
      if (zoomLevel === 'week') {
        const aligned = alignTimelineRangeToWeeks({ start: nextStart, end: nextEnd });
        nextStart = aligned.start;
        nextEnd = aligned.end;
      }
      if (
        nextStart.getTime() !== dateRange.start.getTime() ||
        nextEnd.getTime() !== dateRange.end.getTime()
      ) {
        setDateRange({ start: nextStart, end: nextEnd });
        setCurrentMonth(startOfMonth(range.start));
        return false;
      }
      return true;
    };

    if (pendingResumeNavigation.projectId) {
      const project = projects.find(
        candidate => candidate.id === pendingResumeNavigation.projectId
      );
      if (!project) {
        setPendingResumeNavigation(null);
        return;
      }
      const rowIndex = organizedRows.findIndex(
        row => row.type === 'project' && row.project?.id === project.id
      );
      if (rowIndex >= 0) rowVirtualizer.scrollToIndex(rowIndex, { align: 'center' });

      const projectRange = getProjectDateRange(project.id, tasks);
      const container = scrollContainerRef.current;
      if (projectRange && container) {
        if (!ensureVisibleRange(projectRange)) return;
        const bar = getBarStyle(
          projectRange.start,
          projectRange.end,
          startDate,
          dayWidth,
          zoomLevel === 'hour' && isProjectHourly(project.id, tasks)
        );
        const targetLeft = bar.left + bar.width / 2 - container.clientWidth / 2;
        const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
        container.scrollTo({
          left: Math.max(0, Math.min(targetLeft, maxScrollLeft)),
          behavior: 'smooth',
        });
      }
      setPendingResumeNavigation(null);
      return;
    }

    const task = tasks.find(candidate => candidate.id === pendingResumeNavigation.taskId);
    if (!task) {
      setPendingResumeNavigation(null);
      return;
    }

    const project = projects.find(candidate => candidate.id === task.projectId);
    if (project?.collapsed) {
      onProjectsChange(
        projects.map(candidate =>
          candidate.id === project.id ? { ...candidate, collapsed: false } : candidate
        )
      );
      return;
    }
    const parent = task.parentId
      ? tasks.find(candidate => candidate.id === task.parentId)
      : undefined;
    if (parent?.subtaskCollapsed) {
      onTasksChange(
        tasks.map(candidate =>
          candidate.id === parent.id ? { ...candidate, subtaskCollapsed: false } : candidate
        )
      );
      return;
    }

    const rowIndex = organizedRows.findIndex(row => row.task?.id === task.id);
    if (rowIndex < 0) {
      setPendingResumeNavigation(null);
      return;
    }
    rowVirtualizer.scrollToIndex(rowIndex, { align: 'center' });

    const layer =
      task.layers.find(candidate => candidate.id === pendingResumeNavigation.layerId) ??
      task.layers.find(candidate => candidate.id !== `summary-${task.id}`);
    const container = scrollContainerRef.current;
    const subtaskSummary = !layer ? getSubtaskSummary(task.id, tasks) : null;
    const targetRange = layer
      ? getEffectiveDates(task.id, layer.id, tasks)
      : subtaskSummary?.hasRealProgress
        ? { start: subtaskSummary.startDate, end: subtaskSummary.endDate }
        : null;
    if (targetRange && container) {
      if (!ensureVisibleRange(targetRange)) return;
      const bar = getBarStyle(
        targetRange.start,
        targetRange.end,
        startDate,
        dayWidth,
        zoomLevel === 'hour' && (layer?.hourly ?? subtaskSummary?.hourly ?? false)
      );
      const targetLeft = bar.left + bar.width / 2 - container.clientWidth / 2;
      const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);

      container.scrollTo({
        left: Math.max(0, Math.min(targetLeft, maxScrollLeft)),
        behavior: 'smooth',
      });
    }

    setPendingResumeNavigation(null);
  }, [
    pendingResumeNavigation,
    tasks,
    projects,
    organizedRows,
    dateRange,
    rowVirtualizer,
    dayWidth,
    startDate,
    zoomLevel,
    onProjectsChange,
    onTasksChange,
  ]);

  // ✅ PROJET GLOBAL : Calcul des marqueurs Start/Finish
  const globalProjectProgress = getGlobalProjectProgress(projects, tasks);
  const globalProjectMarkers = useMemo(() => {
    const latestFinishMarker = getLatestFinishMarker(projects, tasks);
    return projects.flatMap(project =>
      [{ type: 'start' as const }, { type: 'finish' as const }].flatMap(marker =>
        getProjectMarkerLayerIds(project, marker.type).flatMap(layerId => {
          const task = tasks.find(
            item => item.projectId === project.id && item.layers.some(layer => layer.id === layerId)
          );
          const layer = task?.layers.find(item => item.id === layerId);
          if (!task || !layer) return [];
          const effectiveDates = getEffectiveDates(task.id, layer.id, tasks);
          const isLatestFinishMarker =
            marker.type === 'finish' &&
            latestFinishMarker?.projectId === project.id &&
            latestFinishMarker.layerId === layerId;
          const safetyMarginDays = isLatestFinishMarker
            ? (projectSafetyMargins.get(project.id) ?? 0)
            : 0;
          const safetyMarginDates =
            marker.type === 'finish' && safetyMarginDays > 0
              ? getSafetyMarginDates(effectiveDates.end, safetyMarginDays)
              : [];
          return [
            {
              id: `${project.id}-${marker.type}-${layerId}`,
              projectId: project.id,
              layerId,
              type: marker.type,
              projectName: project.name,
              originalDate: marker.type === 'start' ? effectiveDates.start : effectiveDates.end,
              safetyMarginDays,
              date:
                marker.type === 'start'
                  ? effectiveDates.start
                  : (safetyMarginDates[safetyMarginDates.length - 1] ?? effectiveDates.end),
            },
          ];
        })
      )
    );
  }, [projects, tasks, projectSafetyMargins]);

  const globalProjectWarnings = useMemo(
    () =>
      tasks.flatMap(task =>
        task.layers.flatMap(layer =>
          [
            { type: 'début' as const, date: layer.warningStartDate },
            { type: 'fin' as const, date: layer.warningEndDate },
          ].flatMap(warning =>
            warning.date
              ? [
                  {
                    id: `${layer.id}-warning-${warning.type}`,
                    taskName: task.name,
                    layerId: layer.id,
                    type: warning.type,
                    date: warning.date,
                    note: layer.warningNote,
                  },
                ]
              : []
          )
        )
      ),
    [tasks]
  );

  // ✅ EN COURS : Calcul de la position X de la colonne focus
  const focusColumnLeft = useMemo(() => {
    if (!focusDate) return -1;
    const startNorm = startOfDay(startDate);
    const focusNorm = startOfDay(focusDate);
    const daysDiff = Math.round(
      (focusNorm.getTime() - startNorm.getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysDiff * dayWidth;
  }, [focusDate, startDate, dayWidth]);

  // ✅ EN COURS : Déployer les projets/tâches/sous-tâches quand focusDate change
  useEffect(() => {
    if (!focusDate) return;

    const focusDayStart = startOfDay(focusDate);
    const focusDayEnd = endOfDay(focusDate);

    const newProjects = projects.map(project => {
      const projectTasks = tasks.filter(t => t.projectId === project.id);
      const hasTaskOnDate = projectTasks.some(task =>
        task.layers.some(
          layer =>
            layer.startDate.getTime() <= focusDayEnd.getTime() &&
            layer.endDate.getTime() >= focusDayStart.getTime()
        )
      );
      if (!hasTaskOnDate) return project;
      return { ...project, collapsed: false };
    });

    const newTasks = tasks.map(task => {
      const hasLayerOnDate = task.layers.some(
        layer =>
          layer.startDate.getTime() <= focusDayEnd.getTime() &&
          layer.endDate.getTime() >= focusDayStart.getTime()
      );
      if (!hasLayerOnDate) return task;
      return { ...task, subtaskCollapsed: false };
    });

    // ✅ CORRECTION : Comparaison robuste (JSON.stringify ne gère pas les Date)
    const projectsChanged = newProjects.some(
      (p, i) =>
        p.id !== projects[i]?.id ||
        p.collapsed !== projects[i]?.collapsed ||
        p.name !== projects[i]?.name
    );
    const tasksChanged = newTasks.some(
      (t, i) => t.id !== tasks[i]?.id || t.subtaskCollapsed !== tasks[i]?.subtaskCollapsed
    );

    if (projectsChanged) onProjectsChange(newProjects);
    if (tasksChanged) onTasksChange(newTasks);
  }, [focusDate, projects, tasks, onProjectsChange, onTasksChange]);

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    const headerContainer = headerScrollRef.current;
    if (!scrollContainer || !headerContainer) return;
    const handleScroll = () => {
      headerContainer.scrollLeft = scrollContainer.scrollLeft;
    };
    scrollContainer.addEventListener('scroll', handleScroll);
    return () => scrollContainer.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!pendingScroll) return;
    const scrollContainer = scrollContainerRef.current;
    if (!scrollContainer) return;

    if (pendingScroll.direction < 0) {
      scrollContainer.scrollLeft += pendingScroll.addedDays * dayWidth;
    }
    scrollContainer.scrollBy({
      left: pendingScroll.direction * dayWidth * (zoomLevel === 'hour' ? 1 : 7),
      behavior: 'smooth',
    });
    setPendingScroll(null);
  }, [dateRange, pendingScroll, dayWidth, zoomLevel]);

  // ✅ Sync globalExpanded to all projects' collapsed state
  // globalExpanded=true means expanded (collapsed=false), globalExpanded=false means collapsed (collapsed=true)
  useEffect(() => {
    projectsHooks.setAllProjectsCollapsed(!globalExpanded);
  }, [globalExpanded]);

  const navigateToMonth = useCallback(
    (month: Date) => {
      const monthStart = startOfMonth(month);
      setCurrentMonth(month);
      const nextRange = {
        start: addDays(startOfDay(monthStart), -2),
        end: addDays(startOfDay(endOfMonth(monthStart)), 3),
      };
      setDateRange(zoomLevel === 'week' ? alignTimelineRangeToWeeks(nextRange) : nextRange);
      setPendingScroll(null);
      scrollContainerRef.current?.scrollTo({ left: 0 });
    },
    [zoomLevel]
  );

  const scrollLeft = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const daysPerScroll = zoomLevel === 'hour' ? 1 : 7;
    if (container.scrollLeft <= dayWidth * daysPerScroll) {
      const monthEarlier = addMonths(dateRange.start, -1);
      const start =
        zoomLevel === 'week'
          ? alignTimelineRangeToWeeks({ start: monthEarlier, end: dateRange.end }).start
          : monthEarlier;
      setPendingScroll({
        direction: -1,
        addedDays: differenceInCalendarDays(dateRange.start, start),
      });
      setDateRange(current => ({ ...current, start }));
      return;
    }
    container.scrollBy({ left: -dayWidth * daysPerScroll, behavior: 'smooth' });
  }, [dateRange.start, dateRange.end, dayWidth, zoomLevel]);

  const scrollRight = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const daysPerScroll = zoomLevel === 'hour' ? 1 : 7;
    const maxScroll = container.scrollWidth - container.clientWidth;
    if (container.scrollLeft + dayWidth * daysPerScroll >= maxScroll) {
      setPendingScroll({ direction: 1, addedDays: 0 });
      setDateRange(current => {
        const nextEnd = addMonths(current.end, 1);
        return {
          ...current,
          end:
            zoomLevel === 'week'
              ? alignTimelineRangeToWeeks({ start: current.start, end: nextEnd }).end
              : nextEnd,
        };
      });
      return;
    }
    container.scrollBy({ left: dayWidth * daysPerScroll, behavior: 'smooth' });
  }, [dayWidth, zoomLevel]);

  // ✅ Split Context Values - computed once per render
  const dataContextValue = useMemo(() => ({ tasks, projects }), [tasks, projects]);

  const uiContextValue = useMemo(
    () => ({
      placingMarker: markersHooks.placingMarker,
      visibleTaskOptions: markersHooks.visibleTaskOptions,
      visibleProjectOptions: markersHooks.visibleProjectOptions,
      safetyMarginEnabled,
      globalExpanded,
      weekendEnabled,
      hoveredTaskId,
      hoveredLayerId,
      focusDate,
      sidebarWidth,
      setSidebarWidth,
      setHoveredTaskId,
      setHoveredLayerId,
      setFocusDate,
      isSidebarOpen,
      setIsSidebarOpen,
      headerScrollRef,
      scrollContainerRef,
      isResizing,
      handleResizeStart,
    }),
    [
      markersHooks.placingMarker,
      markersHooks.visibleTaskOptions,
      markersHooks.visibleProjectOptions,
      safetyMarginEnabled,
      globalExpanded,
      weekendEnabled,
      hoveredTaskId,
      hoveredLayerId,
      focusDate,
      sidebarWidth,
      setSidebarWidth,
      isSidebarOpen,
      headerScrollRef,
      scrollContainerRef,
      isResizing,
      handleResizeStart,
    ]
  );

  const computedContextValue = useMemo(
    () => ({
      startDate,
      dayWidth,
      totalWidth,
      days,
      todayIndex,
      todayColumnLeft,
      projectSafetyMargins,
      organizedRows,
      totalHeight,
      globalProjectDateRange,
      globalProjectProgress,
      globalProjectMarkers,
      globalProjectWarnings,
      focusColumnLeft,
      focusDate,
      safetyMarginDays: projectSafetyMargins,
      currentMonth,
      dateRange,
      pendingScroll,
      setPendingScroll,
      setDateRange,
    }),
    [
      startDate,
      dayWidth,
      totalWidth,
      days,
      todayIndex,
      todayColumnLeft,
      projectSafetyMargins,
      organizedRows,
      totalHeight,
      globalProjectDateRange,
      globalProjectProgress,
      globalProjectMarkers,
      globalProjectWarnings,
      focusColumnLeft,
      focusDate,
      currentMonth,
      dateRange,
      pendingScroll,
    ]
  );

  const actionsContextValue = useMemo(
    () => ({
      containerRef,
      scrollContainerRef,
      headerScrollRef,
      hasDraggedRef,
      onPointerDown: handlePointerDown,
      onDoubleClick: layersHooks.handleEditLayer,
      onStickMarker: markersHooks.handleStickMarker,
      onRemoveStartMarker: (projectId: string, layerId: string) =>
        markersHooks.handleRemoveMarker(projectId, 'start', layerId),
      onRemoveFinishMarker: (projectId: string, layerId: string) =>
        markersHooks.handleRemoveMarker(projectId, 'finish', layerId),
      navigateToTask,
      navigateToProject,
      tasksHooks,
      projectsHooks,
      markersHooks,
      layersHooks,
      dragHooks: { dragState, hasDraggedRef, handlePointerDown },
      resizeHooks: { sidebarWidth, setSidebarWidth, isResizing, handleResizeStart },
      getTaskColor: (task: Task) => getTaskColor(task, tasks),
      getProjectMarkerLayerIds: (project: Project, type: 'start' | 'finish') =>
        getProjectMarkerLayerIds(project, type),
      getSafetyMarginDates: (date: Date, days: number) => getSafetyMarginDates(date, days),
    }),
    [
      containerRef,
      scrollContainerRef,
      headerScrollRef,
      hasDraggedRef,
      handlePointerDown,
      layersHooks.handleEditLayer,
      markersHooks.handleStickMarker,
      markersHooks.handleRemoveMarker,
      navigateToTask,
      navigateToProject,
      tasksHooks,
      projectsHooks,
      markersHooks,
      layersHooks,
      dragState,
      sidebarWidth,
      isResizing,
      handleResizeStart,
    ]
  );

  const navigationContextValue = useMemo(
    () => ({
      currentMonth,
      zoomLevel,
      zoomTo,
      zoomIn,
      zoomOut,
      dateRange,
      navigateToMonth,
      scrollLeft,
      scrollRight,
      pendingScroll,
      setPendingScroll,
      setDateRange,
    }),
    [
      currentMonth,
      zoomLevel,
      zoomTo,
      zoomIn,
      zoomOut,
      dateRange,
      navigateToMonth,
      scrollLeft,
      scrollRight,
      pendingScroll,
    ]
  );

  const legacyContextValue = useMemo<GanttContextValue>(
    () => ({
      ...dataContextValue,
      ...uiContextValue,
      ...computedContextValue,
      ...actionsContextValue,
      ...navigationContextValue,
    }),
    [
      dataContextValue,
      uiContextValue,
      computedContextValue,
      actionsContextValue,
      navigationContextValue,
    ]
  );

  return (
    <GanttContext.Provider value={legacyContextValue}>
      <GanttDataContext.Provider value={dataContextValue}>
        <GanttUIContext.Provider value={uiContextValue}>
          <GanttComputedContext.Provider value={computedContextValue}>
            <GanttActionsContext.Provider value={actionsContextValue}>
              <GanttNavigationContext.Provider value={navigationContextValue}>
                {navigationToolbarContainer &&
                  createPortal(<NavigationToolbar />, navigationToolbarContainer)}
                <div
                  className={`flex min-h-0 flex-1 flex-col ${dragState || isResizing ? 'select-none cursor-col-resize' : ''}`}
                >
                  {/* Container principal */}
                  <div
                    ref={containerRef}
                    className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm"
                    style={
                      {
                        '--sidebar-width': `${sidebarWidth}px`,
                        '--day-width': `${dayWidth}px`,
                        '--hour-width': `${dayWidth / 24}px`,
                      } as React.CSSProperties
                    }
                  >
                    {/* Timeline Header */}
                    <TimelineHeader />

                    {/* Corps */}
                    <div
                      ref={rowsScrollRef}
                      className="gantt-timeline-scrollbar flex min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
                      role="complementary"
                      aria-label="Liste des projets et tâches"
                      tabIndex={0}
                    >
                      {/* Colonne latérale */}
                      <div
                        className="shrink-0 border-r border-border bg-card"
                        style={{ width: sidebarWidth, minWidth: sidebarWidth, paddingBottom: 16 }}
                      >
                        <div
                          style={{ height: totalHeight + PROJECT_ROW_HEIGHT, position: 'relative' }}
                        >
                          <GlobalProjectRowSidebar />

                          {/* Virtualized rows */}
                          <div
                            style={{
                              height: totalHeight,
                              width: '100%',
                              position: 'relative',
                            }}
                          >
                            {rowVirtualizer.getVirtualItems().map(virtualRow => (
                              <div
                                key={virtualRow.key}
                                style={{
                                  position: 'absolute',
                                  top: 0,
                                  left: 0,
                                  width: '100%',
                                  height: `${virtualRow.size}px`,
                                  transform: `translateY(${virtualRow.start - PROJECT_ROW_HEIGHT}px)`,
                                }}
                              >
                                {(() => {
                                  const row = organizedRows[virtualRow.index];
                                  if (row.type === 'project' && row.project) {
                                    return (
                                      <ProjectRow key={row.project.id} project={row.project} />
                                    );
                                  }
                                  if (row.type === 'task' && row.task) {
                                    return (
                                      <TaskRow
                                        key={row.task.id}
                                        task={row.task}
                                        project={projects.find(
                                          project => project.id === row.task!.projectId
                                        )}
                                      />
                                    );
                                  }
                                  if (row.type === 'subtask' && row.task) {
                                    return (
                                      <SubtaskRow
                                        key={row.task.id}
                                        task={row.task}
                                        project={projects.find(
                                          project => project.id === row.task!.projectId
                                        )}
                                      />
                                    );
                                  }
                                  return null;
                                })()}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Barre de redimensionnement */}
                      <div
                        className="relative z-30 shrink-0 cursor-col-resize group"
                        style={{ width: 8 }}
                        onPointerDown={handleResizeStart}
                      >
                        <div
                          className={`absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 transition-colors ${isResizing ? 'bg-primary' : 'bg-transparent group-hover:bg-primary/40'}`}
                        />
                        <div
                          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col gap-0.5 transition-opacity ${isResizing ? 'opacity-100' : 'opacity-0 group-hover:opacity-60'}`}
                        >
                          <div className="w-1 h-1 rounded-full bg-foreground" />
                          <div className="w-1 h-1 rounded-full bg-foreground" />
                          <div className="w-1 h-1 rounded-full bg-foreground" />
                        </div>
                      </div>

                      {/* Zone scrollable */}
                      <div
                        ref={scrollContainerRef}
                        className="gantt-timeline-scrollbar flex-1"
                        role="region"
                        aria-label="Diagramme de Gantt - timeline"
                        tabIndex={0}
                        onKeyDown={handleKeyDown}
                        style={{
                          overflowX: 'auto',
                          overflowY: 'hidden',
                          minHeight: totalHeight + PROJECT_ROW_HEIGHT + 16,
                        }}
                      >
                        <div
                          className="relative"
                          role="graphics-document"
                          aria-roledescription="gantt chart"
                          aria-label="Barres de tâches et dépendances"
                          style={{
                            width: totalWidth,
                            minWidth: totalWidth,
                            height: totalHeight + PROJECT_ROW_HEIGHT,
                          }}
                        >
                          {/* ✅ PROJET GLOBAL : Ligne "Projet Global" avec barre et drapeaux */}
                          <GlobalProjectRowTimeline />

                          {/* ✅ EN COURS : Colonne focus rouge (après la ligne Projet Global) */}
                          <FocusColumn />

                          {hasTasks ? (
                            <>
                              {organizedRows.map(row => {
                                if (row.type === 'project' && row.project) {
                                  return (
                                    <ProjectTimelineRow
                                      key={row.project.id}
                                      project={row.project}
                                    />
                                  );
                                }
                                if ((row.type === 'task' || row.type === 'subtask') && row.task) {
                                  return (
                                    <div
                                      key={row.task.id}
                                      className={`flex border-b border-border transition-colors duration-150 ${hoveredTaskId === row.task.id ? 'bg-accent/50' : (row.index ?? 0) % 2 === 0 ? 'bg-card' : 'bg-muted/30'}`}
                                      style={{ height: ROW_HEIGHT }}
                                      onMouseEnter={() => setHoveredTaskId(row.task!.id)}
                                      onMouseLeave={() => {
                                        setHoveredTaskId(null);
                                        setHoveredLayerId(null);
                                      }}
                                    >
                                      <GanttBars task={row.task} />
                                    </div>
                                  );
                                }
                                return null;
                              })}

                              <GanttDependencies />
                            </>
                          ) : (
                            <div
                              className="absolute inset-0 flex items-center justify-center p-8"
                              style={{ width: totalWidth, minWidth: totalWidth }}
                            >
                              <EmptyState
                                onAddProject={() => tasksHooks.handleAddTask(projects[0]?.id || '')}
                                onOpenOnboarding={() => console.log('Open onboarding requested')}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <MarkerNotification />

                  {layersHooks.editingLayer &&
                    (() => {
                      const currentTask = tasks.find(
                        t => t.id === layersHooks.editingLayer!.taskId
                      );
                      return (
                        <LayerModal
                          key={`${layersHooks.editingLayer.taskId}-${layersHooks.editingLayer.layer?.id ?? 'new'}`}
                          layer={layersHooks.editingLayer.layer}
                          taskId={layersHooks.editingLayer.taskId}
                          initialStartDate={layersHooks.editingLayer.initialStartDate}
                          initialEndDate={layersHooks.editingLayer.initialEndDate}
                          onSave={layer => {
                            const taskId = layersHooks.editingLayer!.taskId;
                            const isNewLayer = !tasks
                              .find(task => task.id === taskId)
                              ?.layers.some(existing => existing.id === layer.id);
                            const updatedTasks = syncTheoreticalDependenciesToRealLayers(
                              layersHooks.handleSaveLayer(layer, false)
                            );
                            const updatedTask = updatedTasks.find(task => task.id === taskId);
                            let nextTasks = updatedTasks;
                            if (updatedTask?.parentId) {
                              nextTasks = tasksHooks.propagateParentDates(
                                updatedTask.id,
                                updatedTasks
                              );
                            }
                            const nextProjects = isNewLayer
                              ? addMarkersToNewLayer(taskId, layer.id, tasks, projects)
                              : projects;
                            commitDataChange(nextTasks, nextProjects);
                          }}
                          onClose={() => layersHooks.setEditingLayer(null)}
                          onDelete={
                            layersHooks.editingLayer.layer
                              ? () => {
                                  const deletedLayerId = layersHooks.editingLayer!.layer!.id;
                                  const updatedTasks = layersHooks.handleDeleteLayer(false);
                                  let nextTasks = updatedTasks;
                                  if (currentTask?.parentId) {
                                    nextTasks = tasksHooks.propagateParentDates(
                                      currentTask.id,
                                      updatedTasks
                                    );
                                  }
                                  const nextProjects = projects.map(project => {
                                    if (project.id !== currentTask?.projectId) return project;
                                    return removeProjectMarker(
                                      removeProjectMarker(project, 'start', deletedLayerId),
                                      'finish',
                                      deletedLayerId
                                    );
                                  });
                                  commitDataChange(nextTasks, nextProjects);
                                }
                              : undefined
                          }
                          onDuplicate={() => {
                            const source = layersHooks.editingLayer;
                            if (!source?.layer) return;
                            const duplicate = layersHooks.handleDuplicateLayer(false);
                            if (!duplicate) return;
                            const nextProjects = addMarkersToNewLayer(
                              source.taskId,
                              duplicate.layer.id,
                              tasks,
                              projects
                            );
                            commitDataChange(duplicate.tasks, nextProjects);
                          }}
                          onCreateRevision={() => {
                            const source = layersHooks.editingLayer;
                            if (!source?.layer || source.layer.type !== 'theoretique') return;
                            const revision = layersHooks.handleCreateRevision(false);
                            if (!revision) return;
                            const nextProjects = addMarkersToNewLayer(
                              source.taskId,
                              revision.layer.id,
                              tasks,
                              projects
                            );
                            commitDataChange(revision.tasks, nextProjects);
                          }}
                        />
                      );
                    })()}
                </div>
                <SidebarDrawer
                  isOpen={isSidebarOpen}
                  onClose={() => setIsSidebarOpen(false)}
                  sidebarWidth={sidebarWidth}
                />
              </GanttNavigationContext.Provider>
            </GanttActionsContext.Provider>
          </GanttComputedContext.Provider>
        </GanttUIContext.Provider>
      </GanttDataContext.Provider>
    </GanttContext.Provider>
  );
};
