import { useContext } from 'react';
import { GanttContext } from './GanttContextTypes';
import type { GanttContextValue } from './GanttContextTypes';

export const useGanttContext = (): GanttContextValue => {
  const context = useContext(GanttContext);
  if (!context) {
    throw new Error('useGanttContext must be used within a GanttProvider');
  }
  return context;
};