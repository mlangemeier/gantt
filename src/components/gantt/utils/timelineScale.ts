import { endOfWeek, getISOWeek, startOfMonth, startOfWeek } from 'date-fns';

export type TimelineZoomLevel = 'hour' | 'day' | 'week' | 'month';

export const TIMELINE_ZOOM_LEVELS: TimelineZoomLevel[] = ['hour', 'day', 'week', 'month'];
export const WEEK_COLUMN_WIDTH = 64;
export const HOUR_COLUMN_WIDTH = 48;

export interface TimelineDateGroup {
  start: Date;
  days: Date[];
}

export const getTimelineDayWidth = (
  zoomLevel: TimelineZoomLevel,
  baseDayWidth: number,
  dayCount: number,
  viewportWidth: number
): number => {
  if (zoomLevel === 'hour') return HOUR_COLUMN_WIDTH * 24;
  if (zoomLevel === 'day') return baseDayWidth;
  if (zoomLevel === 'week') return WEEK_COLUMN_WIDTH / 7;

  const monthDayWidth = baseDayWidth / 30.4375;
  if (dayCount <= 0 || viewportWidth <= 0) return monthDayWidth;
  return Math.min(monthDayWidth, viewportWidth / dayCount);
};

export const getTimelineZoomAnchorDayOffset = (
  scrollLeft: number,
  viewportWidth: number,
  dayWidth: number,
  dayCount: number
): number => {
  if (dayCount <= 0 || dayWidth <= 0) return 0;
  const contentWidth = dayWidth * dayCount;
  if (viewportWidth >= contentWidth) return Math.floor(dayCount / 2);
  return Math.floor((scrollLeft + viewportWidth / 2) / dayWidth);
};

export const alignTimelineRangeToWeeks = (range: { start: Date; end: Date }) => ({
  start: startOfWeek(range.start, { weekStartsOn: 1 }),
  end: endOfWeek(range.end, { weekStartsOn: 1 }),
});

export const getTimelineDateGroups = (
  days: Date[],
  zoomLevel: TimelineZoomLevel
): TimelineDateGroup[] => {
  const groups = new Map<number, TimelineDateGroup>();

  days.forEach(day => {
    const groupStart =
      zoomLevel === 'week'
        ? startOfWeek(day, { weekStartsOn: 1 })
        : zoomLevel === 'month'
          ? startOfMonth(day)
          : day;
    const key = groupStart.getTime();
    const group = groups.get(key);

    if (group) {
      group.days.push(day);
    } else {
      groups.set(key, { start: groupStart, days: [day] });
    }
  });

  return [...groups.values()];
};

export const getTimelineDateGroupLabel = (
  start: Date,
  zoomLevel: TimelineZoomLevel
): string => {
  if (zoomLevel === 'hour') return start.toLocaleDateString('fr-FR', { weekday: 'short' });
  if (zoomLevel === 'week') return `S${getISOWeek(start)}`;
  if (zoomLevel === 'month') {
    return start.toLocaleDateString('fr-FR', { month: 'short' });
  }
  return start.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 2);
};
