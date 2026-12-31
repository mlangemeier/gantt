import { Fragment } from 'react';
import { PROJECT_ROW_HEIGHT, PROJECT_BAR_HEIGHT } from './constants';
import { getBarStyle } from './utils/layoutUtils';
import { getSafetyMarginDates } from './utils/safetyMarginUtils';
import { CheckeredFlag } from '../CheckeredFlag';
import { useGanttContext } from './useGanttContext';
import { ProgressCircle } from '../ProgressCircle';
import { workingDaysBetween } from './utils/dateUtils';

export const GlobalProjectRowSidebar = () => {
  const { globalProjectProgress, globalProjectDateRange, globalProjectMarkers, weekendEnabled } =
    useGanttContext();

  const globalDays = globalProjectDateRange
    ? workingDaysBetween(globalProjectDateRange.start, globalProjectDateRange.end, weekendEnabled)
    : 0;
  const earliestStartMarker = globalProjectMarkers
    .filter(marker => marker.type === 'start')
    .reduce<Date | null>(
      (earliest, marker) => (!earliest || marker.date < earliest ? marker.date : earliest),
      null
    );
  const latestFinishMarker = globalProjectMarkers
    .filter(marker => marker.type === 'finish')
    .reduce<Date | null>(
      (latest, marker) => (!latest || marker.date > latest ? marker.date : latest),
      null
    );
  const markerDays =
    earliestStartMarker && latestFinishMarker && latestFinishMarker >= earliestStartMarker
      ? workingDaysBetween(earliestStartMarker, latestFinishMarker, weekendEnabled)
      : null;

  return (
    <div
      className="flex items-center gap-2 border-b border-border bg-muted/30 px-4 text-sm font-semibold text-muted-foreground"
      style={{ height: PROJECT_ROW_HEIGHT }}
    >
      <span>Projet Global</span>
      {globalProjectDateRange && (
        <span className="text-xs font-normal px-2 py-0.5 rounded bg-primary/10 text-primary">
          {globalDays} jour{globalDays > 1 ? 's' : ''}
        </span>
      )}
      {markerDays !== null && (
        <span
          className="text-xs font-normal px-2 py-0.5 rounded bg-green-100 text-green-700"
          title="Durée entre le drapeau vert et le drapeau à damier"
          aria-label={`${markerDays} jour${markerDays > 1 ? 's' : ''} entre le drapeau vert et le drapeau à damier`}
        >
          Drapeaux : {markerDays} j
        </span>
      )}
      <ProgressCircle progress={globalProjectProgress} size={28} label="Progression globale" />
    </div>
  );
};

export const GlobalProjectRowTimeline = () => {
  const {
    globalProjectDateRange,
    globalProjectProgress,
    globalProjectMarkers,
    globalProjectWarnings,
    startDate,
    dayWidth,
    totalWidth,
    markersHooks,
    tasks,
    zoomLevel,
    days,
    weekendEnabled,
    todayIndex,
    todayColumnLeft,
  } = useGanttContext();

  const barTop = (PROJECT_ROW_HEIGHT - PROJECT_BAR_HEIGHT) / 2;
  const hourlyGlobalProject =
    tasks.length > 0 && tasks.every(task => task.layers.every(layer => layer.hourly));
  const globalProjectBar = globalProjectDateRange
    ? getBarStyle(
        globalProjectDateRange.start,
        globalProjectDateRange.end,
        startDate,
        dayWidth,
        zoomLevel === 'hour' && hourlyGlobalProject
      )
    : null;

  return (
    <div
      className="relative border-b border-border bg-muted/30"
      style={{
        height: PROJECT_ROW_HEIGHT,
        width: totalWidth,
      }}
      title={
        globalProjectDateRange
          ? `Période globale : ${globalProjectDateRange.start.toLocaleDateString('fr-FR')} → ${globalProjectDateRange.end.toLocaleDateString('fr-FR')}${globalProjectProgress !== null ? ` — ${Math.round(globalProjectProgress)}% accompli` : ''}`
          : 'Aucun projet avec des dates'
      }
    >
      {/* Week-ends grisés (option W exclue) — aligné tâches / sous-tâches */}
      {!weekendEnabled &&
        days.map((day, i) => {
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;
          if (!isWeekend) return null;
          return (
            <div
              key={`gwe-${i}`}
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
      {globalProjectDateRange && globalProjectBar && (
        <>
          <div
            className="absolute"
            style={{
              left: globalProjectBar.left,
              top: barTop,
              width: globalProjectBar.width,
              height: PROJECT_BAR_HEIGHT,
              backgroundColor: 'hsl(var(--primary))',
              borderRadius: '6px',
              border: '2px solid white',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
              opacity: 0.9,
              overflow: 'hidden',
              zIndex: 5,
            }}
          >
            {globalProjectProgress !== null && (
              <>
                <div
                  className="absolute inset-y-0 left-0 bg-white/35"
                  style={{ width: `${globalProjectProgress}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold leading-none text-white drop-shadow">
                  {Math.round(globalProjectProgress)}%
                </div>
              </>
            )}
          </div>
          {globalProjectMarkers.map(marker => {
            const marginDates = getSafetyMarginDates(marker.originalDate, marker.safetyMarginDays);
            const markerPosition = getBarStyle(marker.date, marker.date, startDate, dayWidth);
            const markerLeft = markerPosition.left + markerPosition.width / 2;
            const markerLabel = marker.type === 'start' ? 'Début' : 'Fin';
            const isStart = marker.type === 'start';
            const markerFill = isStart
              ? 'hsl(var(--color-success))'
              : 'hsl(var(--color-destructive))';
            const markerStroke = isStart
              ? 'hsl(var(--color-success-hover))'
              : 'hsl(var(--color-destructive-hover))';
            const markerPole = isStart
              ? 'hsl(var(--color-success-hover))'
              : 'hsl(var(--color-destructive-hover))';
            return (
              <Fragment key={marker.id}>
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
                      backgroundColor: 'hsl(var(--color-safety-margin-bg))',
                      border: '2px solid hsl(var(--color-safety-margin-border))',
                      borderRadius: '6px',
                      boxShadow: '0 2px 4px hsl(var(--color-safety-margin) / 0.2)',
                      zIndex: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '10px',
                      fontWeight: 700,
                      color: 'hsl(var(--muted-foreground))',
                      whiteSpace: 'nowrap',
                      padding: '0 4px',
                    }}
                    title={`Marge de sécurité — ${marker.safetyMarginDays} jour${marker.safetyMarginDays > 1 ? 's' : ''}`}
                  >
                    +{marker.safetyMarginDays}j
                  </div>
                )}
                <svg
                  className="absolute pointer-events-auto"
                  width="16"
                  height="20"
                  viewBox="0 0 16 20"
                  role="img"
                  aria-label={`${markerLabel} de ${marker.projectName}`}
                  onDoubleClick={event => {
                    event.stopPropagation();
                    markersHooks.handleRemoveMarker(marker.projectId, marker.type, marker.layerId);
                  }}
                  style={{
                    left: markerLeft,
                    top: 0,
                    transform: 'translateX(-50%)',
                    zIndex: 10,
                    overflow: 'visible',
                    cursor: 'pointer',
                  }}
                >
                  <title>{`${markerLabel} — ${marker.projectName} — ${marker.date.toLocaleDateString('fr-FR')} (double-cliquez pour retirer)`}</title>
                  {marker.type === 'finish' ? (
                    <CheckeredFlag
                      width={16}
                      height={20}
                      poleColor={markerPole}
                      flagStrokeColor={markerStroke}
                      checkeredColor={markerFill}
                    />
                  ) : (
                    <>
                      <line x1="3" y1="1" x2="3" y2="19" stroke={markerStroke} strokeWidth="2" />
                      <path d="M4 2 H14 L11 6 L14 10 H4 Z" fill={markerFill} />
                    </>
                  )}
                </svg>
              </Fragment>
            );
          })}
          {globalProjectWarnings.map(warning => {
            const warningPosition = getBarStyle(warning.date, warning.date, startDate, dayWidth);
            const warningLeft = warningPosition.left + warningPosition.width / 2 - 9;
            const sameDateWarnings = globalProjectWarnings.filter(
              item => item.date.getTime() === warning.date.getTime()
            );
            const offset =
              sameDateWarnings.length > 1
                ? (sameDateWarnings.findIndex(item => item.id === warning.id) -
                    (sameDateWarnings.length - 1) / 2) *
                  12
                : 0;
            return (
              <svg
                key={warning.id}
                className="absolute pointer-events-auto"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                role="img"
                aria-label={`Warning ${warning.type} pour ${warning.taskName} le ${warning.date.toLocaleDateString('fr-FR')}`}
                style={{
                  left: warningLeft + offset,
                  top: 0,
                  zIndex: 12,
                }}
              >
                <title>
                  {`Warning ${warning.type} — ${warning.taskName} — ${warning.date.toLocaleDateString('fr-FR')}${warning.note ? ` — ${warning.note}` : ''}`}
                </title>
                <path
                  d="M12 2 L23 21 H1 Z"
                  fill="hsl(var(--color-warning))"
                  stroke="hsl(var(--color-warning-border))"
                  strokeWidth="1.5"
                />
                <line
                  x1="12"
                  y1="8"
                  x2="12"
                  y2="14"
                  stroke="hsl(var(--warning-foreground))"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="17" r="1" fill="hsl(var(--warning-foreground))" />
              </svg>
            );
          })}
        </>
      )}
    </div>
  );
};
