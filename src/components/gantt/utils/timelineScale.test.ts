import { describe, expect, it } from 'vitest';
import {
  getTimelineDateGroupLabel,
  getTimelineDateGroups,
  getTimelineDayWidth,
  getTimelineZoomAnchorDayOffset,
  alignTimelineRangeToWeeks,
  WEEK_COLUMN_WIDTH,
} from './timelineScale';

describe('timelineScale', () => {
  it('keeps the default daily scale and reduces width for week and month scales', () => {
    expect(getTimelineDayWidth('hour', 38, 365, 1200)).toBe(24 * 48);
    expect(getTimelineDayWidth('day', 38, 365, 1200)).toBe(38);
    expect(getTimelineDayWidth('week', 38, 365, 1200)).toBeCloseTo(WEEK_COLUMN_WIDTH / 7);
    expect(getTimelineDayWidth('month', 38, 365, 1200)).toBeCloseTo(38 / 30.4375);
  });

  it('fits a long monthly schedule into the available timeline width', () => {
    expect(getTimelineDayWidth('month', 38, 3650, 1200) * 3650).toBe(1200);
  });

  it('anchors zoom to the calendar content when it is narrower than the viewport', () => {
    expect(getTimelineZoomAnchorDayOffset(0, 1200, 1.25, 40)).toBe(20);
  });

  it('keeps the visible center as the zoom anchor when the timeline overflows', () => {
    expect(getTimelineZoomAnchorDayOffset(400, 600, 10, 200)).toBe(70);
  });

  it('groups dates by calendar week and month', () => {
    const dates = [
      new Date(2026, 11, 31),
      new Date(2027, 0, 1),
      new Date(2027, 0, 4),
    ];

    expect(getTimelineDateGroups(dates, 'week')).toHaveLength(2);
    expect(getTimelineDateGroups(dates, 'month')).toHaveLength(2);
    expect(getTimelineDateGroups(dates, 'day')).toHaveLength(3);
    expect(getTimelineDateGroups(dates, 'hour')).toHaveLength(3);
    expect(getTimelineDateGroupLabel(new Date(2027, 0, 1), 'week')).toMatch(/^S\d+$/);
  });

  it('aligns weekly ranges to complete Monday-through-Sunday columns', () => {
    const range = alignTimelineRangeToWeeks({
      start: new Date(2026, 9, 21),
      end: new Date(2026, 10, 4),
    });

    expect(range.start.getDay()).toBe(1);
    expect(range.end.getDay()).toBe(0);
    expect(getTimelineDateGroups(
      Array.from({ length: 7 }, (_, index) => new Date(2026, 9, 19 + index)),
      'week'
    )[0].days).toHaveLength(7);
  });
});
