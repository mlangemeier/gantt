import { PROJECT_ROW_HEIGHT } from './constants';
import { useGanttContext } from './useGanttContext';

export const FocusColumn = () => {
  const { focusDate, focusColumnLeft, dayWidth, totalHeight } = useGanttContext();

  if (!focusDate || focusColumnLeft < 0) return null;

  return (
    <div
      className="absolute bg-red-100/40 border-l-2 border-red-400 z-10 pointer-events-none"
      style={{
        left: focusColumnLeft,
        top: PROJECT_ROW_HEIGHT,
        width: dayWidth,
        height: totalHeight,
      }}
    />
  );
};
