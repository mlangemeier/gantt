import type { Task, TaskLayer } from './gantt/types';
import { getEffectiveDates } from './gantt/utils/dependencyUtils';
import { getBarStyle, getTaskAbsoluteY, getLayerVerticalOffset } from './gantt/utils/layoutUtils';
import { getSubtaskSummary } from './gantt/utils/subtaskUtils';
import { PROJECT_ROW_HEIGHT } from './gantt/constants';
import { useGanttContext } from './gantt/useGanttContext';

interface RevisionRoute {
  id: string;
  sourceX: number;
  targetX: number;
  y: number;
}

export const GanttDependencies = () => {
  const {
    tasks,
    projects,
    organizedRows,
    totalWidth,
    totalHeight,
    startDate,
    dayWidth,
    zoomLevel,
  } = useGanttContext();
  const topOffset = PROJECT_ROW_HEIGHT;

  const routeGroups = new Map<string, DependencyRouteGroup>();
  const revisionRoutes: RevisionRoute[] = [];

  const getLayerDisplayInfo = (task: Task, layer: TaskLayer) => {
    const subtaskSummary = !task.parentId ? getSubtaskSummary(task.id, tasks) : null;
    const summaryLayerId = `summary-${task.id}`;
    const primaryTheoreticalLayerId = task.layers.find(
      candidate => candidate.type === 'theoretique'
    )?.id;
    const summaryTargetLayerId =
      primaryTheoreticalLayerId ??
      task.layers.find(candidate => candidate.id !== summaryLayerId)?.id ??
      task.layers.find(candidate => candidate.id === summaryLayerId)?.id;
    const promotedParentLayerId = subtaskSummary?.hasRealProgress
      ? summaryTargetLayerId
      : undefined;
    const isPromotedParentLayer = layer.id === promotedParentLayerId;
    const visibleLayers = task.layers
      .filter(
        candidate =>
          !(
            promotedParentLayerId &&
            promotedParentLayerId !== summaryLayerId &&
            candidate.id === summaryLayerId
          )
      )
      .map(candidate =>
        candidate.id === promotedParentLayerId && candidate.type !== 'reel'
          ? { ...candidate, type: 'reel' as const }
          : candidate
      );
    const displayTask = { ...task, layers: visibleLayers };

    return {
      dates:
        isPromotedParentLayer && subtaskSummary
          ? { start: subtaskSummary.startDate, end: subtaskSummary.endDate }
          : getEffectiveDates(task.id, layer.id, tasks),
      verticalOffset: getLayerVerticalOffset(displayTask, layer.id),
    };
  };

  tasks.forEach(dependentTask => {
    const dependentProject = projects.find(project => project.id === dependentTask.projectId);
    if (dependentProject?.collapsed) return;
    if (!organizedRows.some(row => row.task?.id === dependentTask.id)) return;

    dependentTask.layers.forEach(dependentLayer => {
      (dependentLayer.dependencies || []).forEach((dependency, dependencyIndex) => {
        let sourceTask: Task | undefined;
        let sourceLayer: TaskLayer | undefined;

        for (const candidate of tasks) {
          const candidateLayer = candidate.layers.find(
            layer => layer.id === dependency.targetLayerId
          );
          if (candidateLayer) {
            sourceTask = candidate;
            sourceLayer = candidateLayer;
            break;
          }
        }

        if (!sourceTask || !sourceLayer) return;
        const sourceProject = projects.find(project => project.id === sourceTask!.projectId);
        if (sourceProject?.collapsed) return;
        if (
          !organizedRows.some(row => row.task?.id === sourceTask!.id) ||
          !organizedRows.some(row => row.task?.id === dependentTask.id)
        )
          return;

        const sourceDisplayInfo = getLayerDisplayInfo(sourceTask, sourceLayer);
        const dependentDisplayInfo = getLayerDisplayInfo(dependentTask, dependentLayer);
        const sourceDates = sourceDisplayInfo.dates;
        const dependentDates = dependentDisplayInfo.dates;
        const sourceBar = getBarStyle(
          sourceDates.start,
          sourceDates.end,
          startDate,
          dayWidth,
          zoomLevel === 'hour' && !!sourceLayer.hourly
        );
        const dependentBar = getBarStyle(
          dependentDates.start,
          dependentDates.end,
          startDate,
          dayWidth,
          zoomLevel === 'hour' && !!dependentLayer.hourly
        );

        let sourceX: number;
        let targetX: number;
        switch (dependency.type) {
          case 'FS':
            sourceX = sourceBar.left + sourceBar.width;
            targetX = dependentBar.left;
            break;
          case 'SS':
            sourceX = sourceBar.left;
            targetX = dependentBar.left;
            break;
          case 'FF':
            sourceX = sourceBar.left + sourceBar.width;
            targetX = dependentBar.left + dependentBar.width;
            break;
          case 'SF':
            sourceX = sourceBar.left;
            targetX = dependentBar.left + dependentBar.width;
            break;
          default:
            return;
        }

        const sourceY =
          getTaskAbsoluteY(sourceTask.id, organizedRows) +
          topOffset +
          sourceDisplayInfo.verticalOffset;
        const targetY =
          getTaskAbsoluteY(dependentTask.id, organizedRows) +
          topOffset +
          dependentDisplayInfo.verticalOffset;
        const groupId = `${dependentTask.id}-${dependentLayer.id}-${targetX}`;
        const route = {
          id: `${groupId}-${sourceLayer.id}-${dependencyIndex}`,
          sourceX,
          sourceY,
        };
        const group = routeGroups.get(groupId);

        if (group) {
          group.routes.push(route);
        } else {
          routeGroups.set(groupId, {
            id: groupId,
            targetX,
            targetY,
            routes: [route],
          });
        }
      });

      if (dependentLayer.type !== 'theoretique' || !dependentLayer.supersedesLayerId) return;
      const previousLayer = dependentTask.layers.find(
        layer => layer.id === dependentLayer.supersedesLayerId && layer.type === 'theoretique'
      );
      if (!previousLayer) return;

      const previousDates = getEffectiveDates(dependentTask.id, previousLayer.id, tasks);
      const revisionDates = getEffectiveDates(dependentTask.id, dependentLayer.id, tasks);
      const previousBar = getBarStyle(
        previousDates.start,
        previousDates.end,
        startDate,
        dayWidth,
        zoomLevel === 'hour' && !!previousLayer.hourly
      );
      const revisionBar = getBarStyle(
        revisionDates.start,
        revisionDates.end,
        startDate,
        dayWidth,
        zoomLevel === 'hour' && !!dependentLayer.hourly
      );
      const previousRight = previousBar.left + previousBar.width;
      const revisionRight = revisionBar.left + revisionBar.width;
      let sourceX: number;
      let targetX: number;

      if (previousRight <= revisionBar.left) {
        sourceX = previousRight;
        targetX = revisionBar.left;
      } else if (revisionRight <= previousBar.left) {
        sourceX = previousBar.left;
        targetX = revisionRight;
      } else {
        sourceX = previousBar.left + previousBar.width / 2;
        targetX = revisionBar.left + revisionBar.width / 2;
      }

      const y =
        getTaskAbsoluteY(dependentTask.id, organizedRows) +
        topOffset +
        getLayerVerticalOffset(dependentTask, dependentLayer.id);
      revisionRoutes.push({
        id: `${dependentTask.id}-${previousLayer.id}-${dependentLayer.id}`,
        sourceX,
        targetX,
        y,
      });
    });
  });

  return (
    <svg
      className="absolute top-0 left-0 pointer-events-none"
      style={{ width: totalWidth, height: totalHeight, zIndex: 25, overflow: 'visible' }}
    >
      <defs>
        <marker
          id="arrowhead-dep"
          markerWidth="9"
          markerHeight="7"
          refX="8"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 9 3.5, 0 7" fill="#3b82f6" />
        </marker>
        <marker
          id="arrowhead-revision"
          markerWidth="9"
          markerHeight="7"
          refX="8"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 9 3.5, 0 7" fill="#f97316" />
        </marker>
      </defs>
      {[...routeGroups.values()].map(group => {
        const maxSourceX = Math.max(...group.routes.map(route => route.sourceX));
        const availableGap = group.targetX - maxSourceX;
        const trunkX =
          availableGap > 0
            ? maxSourceX + Math.min(dayWidth * 0.42, availableGap / 2)
            : group.targetX;
        const sourceYs = group.routes.map(route => route.sourceY);
        const trunkTop = Math.min(group.targetY, ...sourceYs);
        const trunkBottom = Math.max(group.targetY, ...sourceYs);

        return (
          <g key={group.id} fill="none" stroke="#3b82f6" strokeWidth="1">
            {group.routes.map(route => (
              <path key={route.id} d={`M ${route.sourceX} ${route.sourceY} H ${trunkX}`} />
            ))}
            <path d={`M ${trunkX} ${trunkTop} V ${trunkBottom}`} />
            <path
              d={`M ${trunkX} ${group.targetY} H ${group.targetX}`}
              markerEnd="url(#arrowhead-dep)"
            />
          </g>
        );
      })}
      {revisionRoutes.map(route => (
        <path
          key={route.id}
          d={`M ${route.sourceX} ${route.y} H ${route.targetX}`}
          fill="none"
          stroke="#f97316"
          strokeWidth="1"
          markerEnd="url(#arrowhead-revision)"
        />
      ))}
    </svg>
  );
};

interface DependencyRoute {
  id: string;
  sourceX: number;
  sourceY: number;
}

interface DependencyRouteGroup {
  id: string;
  targetX: number;
  targetY: number;
  routes: DependencyRoute[];
}
