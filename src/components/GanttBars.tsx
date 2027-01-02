import { Fragment } from 'react';
import { differenceInCalendarDays, differenceInDays, isSameDay } from 'date-fns';
import type { Task } from './gantt/types';
import { LAYER_CONFIG } from './gantt/layerConfig';
import { ROW_HEIGHT, BAR_HEIGHT } from './gantt/constants';
import { getEffectiveDates } from './gantt/utils/dependencyUtils';
import { getBarStyle } from './gantt/utils/layoutUtils';
import { getSubtaskSummary } from './gantt/utils/subtaskUtils';
import { CheckeredFlag } from './CheckeredFlag';
import { useGanttContext } from './gantt/useGanttContext';

interface GanttBarsProps {
  task: Task;
}

export const GanttBars = ({ task }: GanttBarsProps) => {
  const {
    tasks,
    projects,
    days,
    dayWidth,
    startDate,
    todayIndex,
    todayColumnLeft,
    totalWidth,
    hoveredLayerId,
    placingMarker,
    setHoveredLayerId,
    onPointerDown,
    onDoubleClick,
    onStickMarker,
    onRemoveStartMarker,
    onRemoveFinishMarker,
    getSafetyMarginDates: contextGetSafetyMarginDates,
    getProjectMarkerLayerIds: contextGetProjectMarkerLayerIds,
    getTaskColor: contextGetTaskColor,
    globalProjectMarkers,
    hoveredTaskId,
    zoomLevel,
    weekendEnabled,
  } = useGanttContext();
  const effectiveTaskColor = contextGetTaskColor(task);
  const currentProject = projects.find(p => p.id === task.projectId);
  const subtaskSummary = !task.parentId ? getSubtaskSummary(task.id, tasks) : null;
  const primaryTheoreticalLayerId = task.layers.find(layer => layer.type === 'theoretique')?.id;
  const summaryLayerId = `summary-${task.id}`;
  const summaryTargetLayerId =
    primaryTheoreticalLayerId ??
    task.layers.find(layer => layer.id !== summaryLayerId)?.id ??
    task.layers.find(layer => layer.id === summaryLayerId)?.id;
  const promotedParentLayerId = subtaskSummary?.hasRealProgress ? summaryTargetLayerId : undefined;
  const visibleLayers = task.layers.filter(
    layer =>
      !(
        promotedParentLayerId &&
        promotedParentLayerId !== summaryLayerId &&
        layer.id === summaryLayerId
      )
  );
  const renderedLayers = visibleLayers.flatMap(layer => {
    const displayType = layer.id === promotedParentLayerId ? 'reel' : layer.type;
    return [
      { layer, displayType, isNotUsefulRealBar: false },
      ...(layer.type === 'theoretique' && layer.notUseful
        ? [{ layer, displayType: 'reel' as const, isNotUsefulRealBar: true }]
        : []),
    ];
  });
  const shouldRenderDerivedSummary = !!subtaskSummary?.hasRealProgress && !promotedParentLayerId;

  return (
    <div
      className={`relative flex-1 ${zoomLevel === 'hour' ? 'gantt-hour-grid-row' : ''}`}
      style={{ minWidth: totalWidth }}
    >
      {/* Weekends backgrounds - only when weekendEnabled is FALSE (default: weekends hidden/grayed) */}
      {!weekendEnabled &&
        days.map((day: Date, i: number) => {
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;
          if (!isWeekend) return null;
          return (
            <div
              key={i}
              className="absolute top-0 bottom-0 bg-muted/30"
              style={{ left: i * dayWidth, width: dayWidth }}
            />
          );
        })}

      {/* Today column highlight */}
      {todayIndex >= 0 && (
        <div
          className="absolute top-0 bottom-0 bg-violet-100/50 border-l-2 border-violet-400 z-10 pointer-events-none"
          style={{ left: todayColumnLeft, width: dayWidth }}
        />
      )}

      {/* Task layers (bars) */}
      {renderedLayers
        .slice()
        .sort((a, b) => {
          const durationA = a.layer.endDate.getTime() - a.layer.startDate.getTime();
          const durationB = b.layer.endDate.getTime() - b.layer.startDate.getTime();
          return durationB - durationA;
        })
        .map(({ layer, displayType, isNotUsefulRealBar }, lIdx, sortedLayers) => {
          const isPromotedParentLayer = layer.id === promotedParentLayerId;
          const displayLayerType = displayType;
          const effectiveDates = isPromotedParentLayer
            ? {
                start: subtaskSummary?.startDate ?? layer.startDate,
                end: subtaskSummary?.endDate ?? layer.endDate,
              }
            : getEffectiveDates(task.id, layer.id, tasks);
          const { left, width } = getBarStyle(
            effectiveDates.start,
            effectiveDates.end,
            startDate,
            dayWidth,
            zoomLevel === 'hour' && !!layer.hourly
          );
          const isNotUseful = !!layer.notUseful;
          const hasCounterpartType = sortedLayers.some(
            (otherLayer, otherIndex) =>
              otherIndex !== lIdx && otherLayer.displayType !== displayLayerType
          );
          const layerBarHeight = hasCounterpartType ? (ROW_HEIGHT - 4) / 2 : BAR_HEIGHT;
          const barTop = hasCounterpartType
            ? displayLayerType === 'theoretique'
              ? 1
              : layerBarHeight + 3
            : (ROW_HEIGHT - BAR_HEIGHT) / 2;
          const config = LAYER_CONFIG[displayLayerType] || LAYER_CONFIG.theoretique;

          // ✅ CORRECTION : Utiliser effectiveTaskColor comme fallback
          const baseColor = effectiveTaskColor;
          const isTheoreticalLayer = displayLayerType === 'theoretique';
          // Non utile : le calque théorique reste gris, le calque réel devient rouge (N.A.)
          const barColor = isTheoreticalLayer
            ? 'hsl(var(--theoretical-bar-bg))'
            : isNotUseful
              ? '#ef4444'
              : baseColor;
          const theoreticalBorderColor = 'hsl(var(--theoretical-bar-border))';

          const progress = isNotUseful
            ? 0
            : isPromotedParentLayer
              ? (subtaskSummary?.progress ?? layer.progress ?? 0)
              : layer.progress || 0;
          const supersedingLayer = task.layers.find(
            candidate =>
              candidate.type === 'theoretique' && candidate.supersedesLayerId === layer.id
          );
          const replacedLayer = layer.supersedesLayerId
            ? task.layers.find(
                candidate =>
                  candidate.id === layer.supersedesLayerId && candidate.type === 'theoretique'
              )
            : undefined;
          const isSupersededForecast =
            !isPromotedParentLayer && layer.type === 'theoretique' && !!supersedingLayer;
          const isRevisedForecast =
            !isPromotedParentLayer && layer.type === 'theoretique' && !!replacedLayer;
          const revisionLabel = isSupersededForecast
            ? 'Remplacée'
            : isRevisedForecast
              ? 'Révisée'
              : undefined;
          const revisionDescription = isSupersededForecast
            ? `Prévision remplacée par celle du ${supersedingLayer.startDate.toLocaleDateString('fr-FR')}`
            : isRevisedForecast
              ? `Révision de la prévision du ${replacedLayer.startDate.toLocaleDateString('fr-FR')}`
              : '';
          const resourceLabel =
            isNotUseful && !isTheoreticalLayer && !isNotUsefulRealBar
              ? 'N.A.'
              : layer.resources?.filter(resource => resource.trim()).join(', ');
          const hasRevisionStatus = !!revisionLabel;
          const showProgressLabel =
            (progress > 0 || isNotUsefulRealBar) &&
            width > 15 &&
            (!hasRevisionStatus || width >= 140);
          const showResourceLabel =
            !!resourceLabel &&
            (isNotUsefulRealBar ||
              (width > 30 &&
                (!showProgressLabel || width >= 64) &&
                (!hasRevisionStatus || width >= 140)));
          const showRevisionLabel = hasRevisionStatus && width > 45;
          const hasMultipleBarLabels =
            [showRevisionLabel, showResourceLabel, showProgressLabel].filter(Boolean).length > 1;
          const isLayerHovered = hoveredLayerId === layer.id;
          const displayLabel = config.label;
          const duration = layer.hourly
            ? Math.max(
                1,
                Math.round((layer.endDate.getTime() - layer.startDate.getTime()) / 3_600_000)
              )
            : differenceInDays(layer.endDate, layer.startDate) + 1;
          const durationLabel = layer.hourly
            ? `${duration} heure${duration > 1 ? 's' : ''}`
            : `${duration} jour${duration > 1 ? 's' : ''}`;

          // Vérifier si ce calque est un marqueur Start/Finish
          const isStartMarker = currentProject
            ? contextGetProjectMarkerLayerIds(currentProject, 'start').includes(layer.id)
            : false;
          const isFinishMarker = currentProject
            ? contextGetProjectMarkerLayerIds(currentProject, 'finish').includes(layer.id)
            : false;
          // Marge si ce calque est le drapeau FIN (safetyMarginDays > 0 côté contexte)
          const marginDays = isFinishMarker
            ? (globalProjectMarkers.find(
                marker =>
                  marker.type === 'finish' &&
                  marker.projectId === task.projectId &&
                  marker.layerId === layer.id &&
                  marker.safetyMarginDays > 0
              )?.safetyMarginDays ?? 0)
            : 0;
          const marginDates =
            marginDays > 0 ? contextGetSafetyMarginDates(effectiveDates.end, marginDays) : [];
          const marginWidthPx =
            marginDates.length > 0
              ? Math.max(
                  dayWidth,
                  (differenceInCalendarDays(marginDates[marginDates.length - 1], marginDates[0]) +
                    1) *
                    dayWidth
                )
              : 0;
          // La barre de tâche se termine après sa date de fin ; décale la marge
          // pour qu'elle commence sur le premier jour ouvré calculé.
          const marginStartOffset =
            marginDates.length > 0
              ? Math.max(0, differenceInCalendarDays(marginDates[0], effectiveDates.end) - 1) *
                dayWidth
              : 0;
          const finishMarginOffset =
            marginDates.length > 0
              ? differenceInCalendarDays(marginDates[marginDates.length - 1], effectiveDates.end) *
                dayWidth
              : 0;
          const warningMarkers = task.layers.flatMap(sourceLayer => {
            const markers = [
              sourceLayer.warningStartDate
                ? {
                    type: 'début' as const,
                    date: sourceLayer.warningStartDate,
                    targetLayerId: sourceLayer.id,
                  }
                : null,
              sourceLayer.warningEndDate
                ? {
                    type: 'fin' as const,
                    date: sourceLayer.warningEndDate,
                    targetLayerId:
                      task.layers.find(
                        candidate =>
                          candidate.type === 'theoretique' &&
                          isSameDay(candidate.startDate, sourceLayer.warningEndDate!)
                      )?.id ?? sourceLayer.id,
                  }
                : null,
            ];
            return markers
              .filter(
                (marker): marker is { type: 'début' | 'fin'; date: Date; targetLayerId: string } =>
                  marker !== null && marker.targetLayerId === layer.id
              )
              .map(marker => ({
                ...marker,
                note: sourceLayer.warningNote,
                sourceLayerId: sourceLayer.id,
              }));
          });

          // Keyboard navigation for bars
          const handleBarKeyDown = (e: React.KeyboardEvent) => {
            const bars = Array.from(document.querySelectorAll('[data-gantt-bar]'));
            const currentIndex = bars.findIndex(bar => bar === e.currentTarget);
            if (currentIndex === -1) return;

            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              const nextIndex =
                e.key === 'ArrowRight'
                  ? Math.min(bars.length - 1, currentIndex + 1)
                  : Math.max(0, currentIndex - 1);
              (bars[nextIndex] as HTMLElement)?.focus();
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onDoubleClick(task.id, layer);
            } else if (e.key === 'Escape') {
              (e.currentTarget as HTMLElement).blur();
            }
          };

          return (
            <Fragment key={layer.id}>
              <div
                className="absolute transition-all duration-200"
                style={{
                  left,
                  top: barTop,
                  width: width + marginWidthPx,
                  height: layerBarHeight,
                  overflow: 'visible',
                  zIndex: (lIdx + 1) * 10,
                  opacity: isSupersededForecast
                    ? isLayerHovered || hoveredTaskId === task.id
                      ? 0.8
                      : 0.58
                    : isTheoreticalLayer || hoveredTaskId === task.id
                      ? 1
                      : 0.9,
                  cursor: placingMarker ? 'crosshair' : 'grab',
                  filter: isLayerHovered
                    ? 'brightness(1.1) drop-shadow(0 3px 6px rgba(0,0,0,0.25))'
                    : 'drop-shadow(0 2px 3px rgba(0,0,0,0.15))',
                  transform: isLayerHovered ? 'scaleY(1.05)' : 'scaleY(1)',
                }}
                data-gantt-bar
                tabIndex={0}
                role="button"
                aria-label={`${displayLabel}, ${durationLabel}, ${progress}% complété${resourceLabel ? `, ressources : ${resourceLabel}` : ''}${revisionDescription ? `, ${revisionDescription}` : ''}. Entrée pour modifier, flèches pour naviguer.`}
                onMouseEnter={() => setHoveredLayerId(layer.id)}
                onMouseLeave={() => setHoveredLayerId(null)}
                onDoubleClick={e => {
                  e.stopPropagation();
                  onDoubleClick(task.id, layer);
                }}
                onClick={e => {
                  if (placingMarker) {
                    e.stopPropagation();
                    onStickMarker(task.id, layer.id);
                  }
                }}
                onKeyDown={handleBarKeyDown}
                onPointerDown={e =>
                  onPointerDown(
                    e,
                    task.id,
                    layer.id,
                    layer.type,
                    'move',
                    layer.startDate,
                    layer.endDate
                  )
                }
                title={`${displayLabel} — ${durationLabel} — ${Math.round(progress)}% accompli${resourceLabel ? ` — Ressources : ${resourceLabel}` : ''}${revisionDescription ? ` — ${revisionDescription}` : ''}${layer.hourly ? ` (${layer.startDate.toLocaleTimeString('fr-FR', { hour: '2-digit' })}–${layer.endDate.toLocaleTimeString('fr-FR', { hour: '2-digit' })})` : ''} — (double-clic pour modifier)`}
              >
                {/* Barre principale */}
                <div
                  style={{
                    width: width,
                    height: '100%',
                    position: 'relative',
                    backgroundColor: barColor,
                    borderRadius: '6px',
                    overflow: 'hidden',
                    border: isSupersededForecast
                      ? '2px dashed #64748b'
                      : `2px solid ${isRevisedForecast ? '#d97706' : isTheoreticalLayer ? theoreticalBorderColor : 'white'}`,
                    boxShadow: isRevisedForecast
                      ? '0 0 0 2px rgba(217,119,6,0.25), 0 2px 4px rgba(0,0,0,0.15)'
                      : '0 2px 4px rgba(0,0,0,0.15)',
                  }}
                >
                  {progress > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${progress}%`,
                        backgroundColor: 'rgba(255,255,255,0.35)',
                        borderRadius: '4px 0 0 4px',
                        borderRight: '1px solid rgba(255,255,255,0.5)',
                      }}
                    />
                  )}
                  {(showRevisionLabel || showProgressLabel || showResourceLabel) && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: hasMultipleBarLabels ? 'space-between' : 'center',
                        gap: '4px',
                        padding: '0 5px',
                        fontSize: hasCounterpartType ? '8px' : width >= 100 ? '10px' : '9px',
                        lineHeight: 1.2,
                        fontWeight: 700,
                        color: isSupersededForecast ? '#475569' : 'white',
                        textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                        pointerEvents: 'none',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {showRevisionLabel && (
                        <span
                          className="shrink-0"
                          style={{
                            color: isSupersededForecast ? '#475569' : '#92400e',
                            textShadow: '0 1px 2px rgba(255,255,255,0.8)',
                          }}
                        >
                          {revisionLabel}
                        </span>
                      )}
                      {showResourceLabel && (
                        <span className="min-w-0 truncate">{resourceLabel}</span>
                      )}
                      {showProgressLabel && (
                        <span className="shrink-0">{Math.round(progress)}%</span>
                      )}
                    </div>
                  )}
                </div>

                {marginWidthPx > 0 && (
                  <div
                    key={`${layer.id}-safety-margin`}
                    className="pointer-events-none absolute flex items-center justify-center"
                    style={{
                      left: width + marginStartOffset,
                      top: 0,
                      width: marginWidthPx,
                      height: layerBarHeight,
                      backgroundColor: '#f9a8d4',
                      border: '2px solid #db2777',
                      borderRadius: '6px',
                      boxShadow: '0 2px 4px rgba(190, 24, 93, 0.35)',
                      zIndex: 30,
                      fontSize: '9px',
                      fontWeight: 700,
                      color: '#9d174d',
                      boxSizing: 'border-box',
                    }}
                    title={`Marge de sécurité — ${marginDays} jour${marginDays > 1 ? 's' : ''}`}
                    data-safety-margin="true"
                  >
                    +{marginDays}j
                  </div>
                )}

                {warningMarkers.map(marker => {
                  const markerLeft = marker.type === 'début' ? width - 9 : -9;
                  return (
                    <svg
                      key={`${marker.sourceLayerId}-warning-${marker.type}`}
                      className="absolute pointer-events-auto"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      role="img"
                      aria-label={`Warning ${marker.type} ${marker.date.toLocaleDateString('fr-FR')}`}
                      style={{
                        left: markerLeft,
                        top: barTop - 9,
                        zIndex: 70,
                      }}
                    >
                      <title>
                        {`Warning ${marker.type} — ${marker.date.toLocaleDateString('fr-FR')}${marker.note ? ` — ${marker.note}` : ''}`}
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

                {/* Marqueur Start (drapeau vert) - collé à gauche */}
                {isStartMarker && (
                  <button
                    type="button"
                    onDoubleClick={event => {
                      event.stopPropagation();
                      if (currentProject) onRemoveStartMarker?.(currentProject.id, layer.id);
                    }}
                    style={{
                      position: 'absolute',
                      left: -18,
                      top: -2,
                      zIndex: 60,
                      padding: 0,
                      border: 0,
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                    title={`Double-cliquez pour retirer le début du projet "${currentProject?.name}"`}
                    aria-label="Retirer le marqueur de début du projet"
                  >
                    <svg
                      width="18"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="hsl(var(--color-success))"
                      stroke="hsl(var(--color-success-hover))"
                      strokeWidth="1.5"
                    >
                      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                      <line
                        x1="4"
                        y1="22"
                        x2="4"
                        y2="15"
                        stroke="hsl(var(--color-success-hover))"
                        strokeWidth="2"
                      />
                    </svg>
                  </button>
                )}

                {/* Marqueur Finish (drapeau rouge) - collé à droite */}
                {isFinishMarker && (
                  <button
                    type="button"
                    onDoubleClick={event => {
                      event.stopPropagation();
                      if (currentProject) onRemoveFinishMarker?.(currentProject.id, layer.id);
                    }}
                    style={{
                      position: 'absolute',
                      left: width + finishMarginOffset,
                      top: -2,
                      zIndex: 60,
                      padding: 0,
                      border: 0,
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                    title={`Double-cliquez pour retirer la fin du projet "${currentProject?.name}"`}
                    aria-label="Retirer le marqueur de fin du projet"
                  >
                    <CheckeredFlag
                      poleColor="hsl(var(--color-destructive))"
                      flagStrokeColor="hsl(var(--color-destructive-hover))"
                      checkeredColor="hsl(var(--color-destructive))"
                    />
                  </button>
                )}

                {/* Poignée de redimensionnement gauche */}
                <div
                  style={{
                    position: 'absolute',
                    left: -4,
                    top: -4,
                    width: 8,
                    height: BAR_HEIGHT + 8,
                    cursor: placingMarker ? 'crosshair' : 'ew-resize',
                    zIndex: 10,
                  }}
                  onPointerDown={e =>
                    onPointerDown(
                      e,
                      task.id,
                      layer.id,
                      layer.type,
                      'start',
                      layer.startDate,
                      layer.endDate
                    )
                  }
                />

                {/* Poignée de redimensionnement droite */}
                <div
                  style={{
                    position: 'absolute',
                    right: -4,
                    top: -4,
                    width: 8,
                    height: BAR_HEIGHT + 8,
                    cursor: placingMarker ? 'crosshair' : 'ew-resize',
                    zIndex: 10,
                  }}
                  onPointerDown={e =>
                    onPointerDown(
                      e,
                      task.id,
                      layer.id,
                      layer.type,
                      'end',
                      layer.startDate,
                      layer.endDate
                    )
                  }
                />
              </div>
            </Fragment>
          );
        })}
      {shouldRenderDerivedSummary && subtaskSummary && (
        <div
          className="absolute pointer-events-none"
          style={{
            left: getBarStyle(
              subtaskSummary.startDate,
              subtaskSummary.endDate,
              startDate,
              dayWidth,
              zoomLevel === 'hour' && subtaskSummary.hourly
            ).left,
            top: (ROW_HEIGHT - BAR_HEIGHT) / 2,
            width: getBarStyle(
              subtaskSummary.startDate,
              subtaskSummary.endDate,
              startDate,
              dayWidth,
              zoomLevel === 'hour' && subtaskSummary.hourly
            ).width,
            height: BAR_HEIGHT,
            zIndex: 20,
            filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.18))',
          }}
          role="img"
          aria-label={`Synthèse des sous-tâches : ${Math.round(subtaskSummary.progress)}%`}
          title={`Synthèse des sous-tâches — ${subtaskSummary.startDate.toLocaleDateString('fr-FR')} → ${subtaskSummary.endDate.toLocaleDateString('fr-FR')}`}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              backgroundColor: effectiveTaskColor,
              border: '2px solid white',
              borderRadius: '6px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: '0 auto 0 0',
                width: `${subtaskSummary.progress}%`,
                backgroundColor: 'rgba(255,255,255,0.35)',
                borderRight: '1px solid rgba(255,255,255,0.5)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '10px',
                fontWeight: 600,
                lineHeight: 1,
                textShadow: '0 1px 2px rgba(0,0,0,0.5)',
              }}
            >
              {Math.round(subtaskSummary.progress)}%
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
