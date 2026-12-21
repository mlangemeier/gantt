import { createContext, type ReactNode } from 'react';
import type { GanttContextValue } from './GanttContextTypes';

const GanttContext = createContext<GanttContextValue | null>(null);

interface GanttProviderProps {
  children: ReactNode;
  value: GanttContextValue;
}

export const GanttProvider = ({ children, value }: GanttProviderProps) => (
  <GanttContext.Provider value={value}>{children}</GanttContext.Provider>
);
