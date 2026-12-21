import type { Project, Task } from './gantt/types';
import { getProjectMarkerLayerIds } from './gantt/utils/markerUtils';
import { CheckeredFlag } from './CheckeredFlag';

interface TaskRowIndicatorsProps {
  task: Task;
  project?: Project;
}

export const TaskRowIndicators = ({ task, project }: TaskRowIndicatorsProps) => {
  const taskLayerIds = new Set(task.layers.map(layer => layer.id));
  const hasStartMarker = project
    ? getProjectMarkerLayerIds(project, 'start').some(layerId => taskLayerIds.has(layerId))
    : false;
  const hasFinishMarker = project
    ? getProjectMarkerLayerIds(project, 'finish').some(layerId => taskLayerIds.has(layerId))
    : false;
  const warnings = task.layers.flatMap(layer =>
    [
      layer.warningStartDate
        ? {
            id: `${layer.id}-warning-start`,
            type: 'début',
            date: layer.warningStartDate,
            note: layer.warningNote,
          }
        : null,
      layer.warningEndDate
        ? {
            id: `${layer.id}-warning-end`,
            type: 'fin',
            date: layer.warningEndDate,
            note: layer.warningNote,
          }
        : null,
    ].filter((warning): warning is NonNullable<typeof warning> => warning !== null)
  );
  const warningTitle = warnings
    .map(
      warning =>
        `Warning ${warning.type} — ${warning.date.toLocaleDateString('fr-FR')}${warning.note ? ` — ${warning.note}` : ''}`
    )
    .join('\n');

  if (!hasStartMarker && !hasFinishMarker && warnings.length === 0) return null;

  return (
    <span className="inline-flex shrink-0 items-center gap-1">
      {hasStartMarker && (
        <svg
          width="14"
          height="16"
          viewBox="0 0 24 24"
          fill="#22c55e"
          stroke="#16a34a"
          strokeWidth="1.5"
          role="img"
          aria-label="Début du projet"
        >
          <title>Début du projet</title>
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" stroke="#16a34a" strokeWidth="2" />
        </svg>
      )}
      {hasFinishMarker && (
        <span title="Fin du projet" aria-label="Fin du projet">
          <CheckeredFlag width={14} height={16} />
        </span>
      )}
      {warnings.length > 0 && (
        <svg width="14" height="14" viewBox="0 0 24 24" role="img" aria-label="Warning">
          <title>{warningTitle}</title>
          <path d="M12 2 L23 21 H1 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />
          <line
            x1="12"
            y1="8"
            x2="12"
            y2="14"
            stroke="#713f12"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="17" r="1" fill="#713f12" />
        </svg>
      )}
    </span>
  );
};
