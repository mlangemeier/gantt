import { useEffect, useMemo, useRef, useState } from 'react';
import { isWeekend, isToday, isSameDay } from 'date-fns';
import { HEADER_HEIGHT } from './constants';
import { MarkerToolbar } from './MarkerToolbar';
import { useGanttComputed } from './GanttContexts';
import { useGanttUI } from './GanttContexts';
import { useGanttNavigation } from './GanttContexts';
import { getTimelineDateGroupLabel, getTimelineDateGroups } from './utils/timelineScale';

export const TimelineHeader = () => {
  const { days, dayWidth, totalWidth, focusDate } = useGanttComputed();
  const { headerScrollRef, scrollContainerRef, isResizing, handleResizeStart, weekendEnabled } = useGanttUI();
  const { zoomLevel } = useGanttNavigation();
  const dateGroups = useMemo(() => getTimelineDateGroups(days, zoomLevel), [days, zoomLevel]);

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    const headerContainer = headerScrollRef.current;
    if (!scrollContainer || !headerContainer) return;
    const handleScroll = () => {
      headerContainer.scrollLeft = scrollContainer.scrollLeft;
    };
    scrollContainer.addEventListener('scroll', handleScroll);
    return () => scrollContainer.removeEventListener('scroll', handleScroll);
  }, [headerScrollRef, scrollContainerRef]);

  return (
    <div
      className="flex sticky top-0 z-20 bg-gantt-header border-b border-border"
      style={{ height: HEADER_HEIGHT }}
    >
      <div
        className="shrink-0 flex items-center justify-between px-4 font-semibold text-sm text-muted-foreground border-r border-border bg-gantt-header z-10"
        style={{ width: 'var(--sidebar-width)', minWidth: 'var(--sidebar-width)' }}
      >
        <span>Projet</span>
        <div className="flex items-center gap-2">
          <MarkerToolbar />
        </div>
      </div>
      <div
        className="relative z-30 shrink-0 cursor-col-resize group"
        style={{ width: 8 }}
        onPointerDown={handleResizeStart}
      >
        <div
          className={`absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 transition-colors ${isResizing ? 'bg-primary' : 'bg-transparent group-hover:bg-primary/40'}`}
        />
      </div>
      <div ref={headerScrollRef} className="flex-1 overflow-hidden">
        <div className="flex" style={{ width: totalWidth }}>
          {dateGroups.map((group, i) => {
            const groupWidth = group.days.length * dayWidth;
            const isDaily = zoomLevel === 'day';
            const isWknd = group.days.every(day => isWeekend(day));
            const isTdy = group.days.some(day => isToday(day));
            const isFocus = !!focusDate && group.days.some(day => isSameDay(day, focusDate));
            const label =
              zoomLevel === 'month' && groupWidth < 24
                ? String(group.start.getMonth() + 1).padStart(2, '0')
                : getTimelineDateGroupLabel(group.start, zoomLevel);
            const dateLabel = isDaily
              ? group.start.getDate().toString()
              : zoomLevel === 'week'
                ? group.days[0]?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
                : group.start.getMonth() === 0
                  ? group.start.getFullYear().toString()
                  : '';
            const title =
              zoomLevel === 'hour'
                ? group.start.toLocaleDateString('fr-FR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : zoomLevel === 'day'
                  ? group.start.toLocaleDateString('fr-FR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : zoomLevel === 'week'
                    ? `Semaine ${group.start.toLocaleDateString('fr-FR', { year: 'numeric' })} — ${group.days[0]?.toLocaleDateString('fr-FR')} à ${group.days[group.days.length - 1]?.toLocaleDateString('fr-FR')}`
                    : group.start.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
            return (
              <div
                key={`${group.start.getTime()}-${i}`}
                title={title}
                aria-label={title}
                className={`shrink-0 flex flex-col items-center justify-end overflow-hidden pb-1 text-[10px] font-medium border-r border-border ${isWknd && !weekendEnabled ? 'bg-muted/50 text-muted-foreground/60' : 'text-muted-foreground'} ${isTdy ? '!bg-violet-100 !text-violet-700 !font-bold' : ''} ${isFocus ? '!bg-red-50 !text-red-700 !font-bold' : ''}`}
                style={{ width: groupWidth }}
              >
                {zoomLevel === 'hour' ? (
                  <>
                    <span className="truncate uppercase">
                      {group.start.toLocaleDateString('fr-FR', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                    <div className="flex w-full">
                      {Array.from({ length: 24 }, (_, hour) => (
                        <span
                          key={hour}
                          className="flex shrink-0 items-center justify-center border-l border-border/70 text-[9px] leading-none"
                          style={{ width: dayWidth / 24 }}
                          title={`${String(hour).padStart(2, '0')}:00`}
                        >
                          {String(hour).padStart(2, '0')}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <span className="truncate uppercase">{label}</span>
                    {!(zoomLevel === 'month' && groupWidth < 28) && (
                      <span
                        className={`text-xs font-bold ${isTdy ? 'text-violet-700' : ''} ${isFocus ? 'text-red-700' : ''}`}
                      >
                        {dateLabel}
                      </span>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const NavigationToolbar = () => {
  const [isScaleMenuOpen, setIsScaleMenuOpen] = useState(false);
  const scaleTriggerRef = useRef<HTMLButtonElement>(null);
  const { currentMonth, zoomLevel, zoomTo, navigateToMonth } = useGanttNavigation();
  const { isSidebarOpen, setIsSidebarOpen } = useGanttUI();
  const zoomOptions = [
    ['hour', 'Heure'],
    ['day', 'Jour'],
    ['week', 'Semaine'],
    ['month', 'Mois'],
  ] as const;
  const selectedZoomLabel = zoomOptions.find(([level]) => level === zoomLevel)?.[1] ?? '';
  const monthLabel = currentMonth.toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      navigateToMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    } else if (e.key === 'ArrowRight' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      navigateToMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      navigateToMonth(new Date());
    } else if (e.key === 'Escape') {
      if (isScaleMenuOpen) {
        setIsScaleMenuOpen(false);
        scaleTriggerRef.current?.focus();
      }
      if (isSidebarOpen) setIsSidebarOpen(false);
    }
  };

  return (
    <div className="flex shrink-0 items-center" onKeyDown={handleKeyDown} tabIndex={0}>
      <div className="flex items-center gap-1">
        {/* Hamburger menu for mobile */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="lg:hidden w-8 h-8 flex items-center justify-center rounded-md bg-card border border-border hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={isSidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={isSidebarOpen}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {isSidebarOpen ? (
              <path d="M18 6 6 18M6 6l12 12" />
            ) : (
              <>
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </>
            )}
          </svg>
        </button>
        <div
          className="flex items-center gap-1 rounded-xl bg-muted p-1"
          role="group"
          aria-label="Navigation par mois"
        >
          <button
            type="button"
            onClick={() =>
              navigateToMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="Mois précédent"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => navigateToMonth(new Date())}
            className="min-w-[7rem] rounded-lg px-2 py-2 text-center text-sm font-semibold text-foreground transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label={`Mois affiché : ${monthLabel}. Aller au mois en cours`}
            title="Aller au mois en cours"
          >
            {monthLabel}
          </button>
          <button
            type="button"
            onClick={() =>
              navigateToMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="Mois suivant"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        <div
          className="flex items-center gap-1 rounded-xl bg-muted p-1"
          role="group"
          aria-label="Échelle du planning"
        >
          <button
            ref={scaleTriggerRef}
            type="button"
            onClick={() => setIsScaleMenuOpen(open => !open)}
            className="flex items-center gap-1 rounded-lg bg-card px-3 py-2 text-sm font-semibold text-primary shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-expanded={isScaleMenuOpen}
            aria-controls="timeline-scale-options"
            aria-label={`Échelle actuelle : ${selectedZoomLabel}. ${isScaleMenuOpen ? 'Masquer' : 'Afficher'} les options`}
          >
            {selectedZoomLabel}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={`transition-transform duration-300 ease-out ${
                isScaleMenuOpen ? 'rotate-180' : ''
              }`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <div
            id="timeline-scale-options"
            className={`flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap transition-[max-width,opacity,transform] duration-300 ease-out ${
              isScaleMenuOpen
                ? 'max-w-[18rem] translate-x-0 opacity-100'
                : 'pointer-events-none max-w-0 -translate-x-1 opacity-0'
            }`}
            aria-hidden={!isScaleMenuOpen}
          >
            {zoomOptions
              .filter(([level]) => level !== zoomLevel)
              .map(([level, label]) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => {
                    zoomTo(level);
                    setIsScaleMenuOpen(false);
                    scaleTriggerRef.current?.focus();
                  }}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  tabIndex={isScaleMenuOpen ? 0 : -1}
                >
                  {label}
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
