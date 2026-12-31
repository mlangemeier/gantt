import type { Project } from './types';
import { PROJECT_ROW_HEIGHT, PROJECT_BAR_HEIGHT } from './constants';
import { getProjectDateRange, getProjectProgress, isProjectHourly } from './utils/layoutUtils';
import { getBarStyle } from './utils/layoutUtils';
import { getSafetyMarginDates } from './utils/safetyMarginUtils';
import { getProjectSafetyMarginDays } from './utils/safetyMarginUtils';
import { getProjectMarkerLayerIds } from './utils/markerUtils';
import { getEffectiveDates } from './utils/dependencyUtils';
import { useGanttContext } from './useGanttContext';

interface ProjectTimelineRowProps {
  project: Project;
}

/** Bandes samedi/dimanche grisées (même logique que GanttBars / tâches). */
function WeekendBands({
  days,
  dayWidth,
  weekendEnabled,
  todayIndex,
  todayColumnLeft,
}: {
  days: Date[];
  dayWidth: number;
  weekendEnabled: boolean;
  todayIndex: number;
  todayColumnLeft: number;
}) {
  return (
    <>
      {!weekendEnabled &&
        days.map((day, i) => {
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;
          if (!isWeekend) return null;
          return (
            <div
              key={`we-${i}`}
              className="absolute top-0 bottom-0 bg-muted/30 pointer-events-none"
              style={{ left: i * dayWidth, width: dayWidth }}
              aria-hidden
            />
          );
        })}
      {todayIndex >= 0 && (
        <div
          className="absolute top-0 bottom-0 bg-violet-100/50 border-l-2 border-violet-400 z-10 pointer-events-none"
          style={{ left: todayColumnLeft, width: dayWidth }}
          aria-hidden
        />
      )}
    </>
  );
}

export const ProjectTimelineRow = ({ project }: ProjectTimelineRowProps) => {
  const {
    tasks,
    startDate,
    dayWidth,
    totalWidth,
    zoomLevel,
    safetyMarginEnabled,
    days,
    weekendEnabled,
    todayIndex,
    todayColumnLeft,
  } = useGanttContext();

  const projectDateRange = getProjectDateRange(project.id, tasks);
  const rowStyle: React.CSSProperties = {
    height: PROJECT_ROW_HEIGHT,
    width: totalWidth,
    position: 'relative',
  };

  if (!projectDateRange) {
    return (
      <div key={project.id} className="border-b border-border bg-muted/10" style={rowStyle}>
        <WeekendBands
          days={days}
          dayWidth={dayWidth}
          weekendEnabled={weekendEnabled}
          todayIndex={todayIndex}
          todayColumnLeft={todayColumnLeft}
        />
      </div>
    );
  }

  const projectProgress = getProjectProgress(project.id, tasks);
  const { left, width } = getBarStyle(
    projectDateRange.start,
    projectDateRange.end,
    startDate,
    dayWidth,
    zoomLevel === 'hour' && isProjectHourly(project.id, tasks)
  );
  const barTop = (PROJECT_ROW_HEIGHT - PROJECT_BAR_HEIGHT) / 2;

  const safetyMarginDays = safetyMarginEnabled
    ? getProjectSafetyMarginDays(project, tasks, safetyMarginEnabled)
    : 0;
  let marginDates: Date[] = [];
  if (safetyMarginDays > 0) {
    const finishLayerIds = getProjectMarkerLayerIds(project, 'finish');
    let latestFinishDate: Date | null = null;
    for (const layerId of finishLayerIds) {
      const task = tasks.find(
        item => item.projectId === project.id && item.layers.some(layer => layer.id === layerId)
      );
      const layer = task?.layers.find(item => item.id === layerId);
      if (task && layer) {
        const effectiveDates = getEffectiveDates(task.id, layer.id, tasks);
        if (!latestFinishDate || effectiveDates.end > latestFinishDate) {
          latestFinishDate = effectiveDates.end;
        }
      }
    }
    if (latestFinishDate) {
      marginDates = getSafetyMarginDates(latestFinishDate, safetyMarginDays);
    }
  }

  return (
    <div key={project.id} className="relative border-b border-border bg-muted/10" style={rowStyle}>
      <WeekendBands
        days={days}
        dayWidth={dayWidth}
        weekendEnabled={weekendEnabled}
        todayIndex={todayIndex}
        todayColumnLeft={todayColumnLeft}
      />

      <div
        className="absolute"
        style={{
          left,
          top: barTop,
          width,
          height: PROJECT_BAR_HEIGHT,
          backgroundColor: '#475569',
          borderRadius: '6px',
          border: '2px solid white',
          boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
          opacity: 0.85,
          overflow: 'hidden',
          zIndex: 5,
        }}
        title={`Projet : ${projectDateRange.start.toLocaleDateString('fr-FR')} → ${projectDateRange.end.toLocaleDateString('fr-FR')}${projectProgress !== null ? ` — ${Math.round(projectProgress)}% accompli` : ''}`}
      >
        {projectProgress !== null && (
          <>
            <div
              className="absolute inset-y-0 left-0 bg-white/35"
              style={{ width: `${projectProgress}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold leading-none text-white drop-shadow">
              {Math.round(projectProgress)}%
            </div>
          </>
        )}
      </div>

      {marginDates.length > 0 && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: getBarStyle(
              marginDates[0],
              marginDates[marginDates.length - 1],
              startDate,
              dayWidth
            ).left,
            top: barTop,
            width: getBarStyle(
              marginDates[0],
              marginDates[marginDates.length - 1],
              startDate,
              dayWidth
            ).width,
            height: PROJECT_BAR_HEIGHT,
            backgroundColor: '#f9a8d4',
            border: '2px solid #ec4899',
            borderRadius: '6px',
            boxShadow: '0 2px 4px rgba(236,72,153,0.2)',
            zIndex: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '10px',
            fontWeight: 700,
            color: '#6b7280',
            whiteSpace: 'nowrap',
            padding: '0 4px',
          }}
          title={`Marge de sécurité — ${safetyMarginDays} jour${safetyMarginDays > 1 ? 's' : ''}`}
        >
          +{safetyMarginDays}j
        </div>
      )}
    </div>
  );
};
