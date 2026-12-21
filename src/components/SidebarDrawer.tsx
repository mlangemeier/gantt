import { useEffect, useRef } from 'react';
import { useGanttUI } from './gantt/GanttContexts';
import { GlobalProjectRowSidebar } from './gantt/GlobalProjectRow';
import { ProjectRow } from './ProjectRow';
import { TaskRow } from './TaskRow';
import { SubtaskRow } from './SubtaskRow';
import { EmptyState } from './EmptyState';
import { useGanttData } from './gantt/GanttContexts';
import { useGanttComputed } from './gantt/GanttContexts';
import { getOrganizedRows } from './gantt/utils/layoutUtils';
import { PROJECT_ROW_HEIGHT, ROW_HEIGHT } from './gantt/constants';

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sidebarWidth: number;
}

export const SidebarDrawer = ({ isOpen, onClose, sidebarWidth }: SidebarDrawerProps) => {
  const { projects, tasks } = useGanttData();
  const { organizedRows } = useGanttComputed();
  const { setSidebarWidth } = useGanttUI();
  const drawerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Focus trap
  useEffect(() => {
    if (isOpen && contentRef.current) {
      contentRef.current.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const totalHeight = organizedRows.reduce((acc, row) => {
    return acc + (row.type === 'project' ? PROJECT_ROW_HEIGHT : ROW_HEIGHT);
  }, 0);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className="fixed inset-y-0 left-0 z-50 flex flex-col bg-card border-r border-border shadow-xl transition-transform duration-300 ease-out"
        style={{ width: sidebarWidth, maxWidth: '85vw', transform: 'translateX(0)' }}
        role="dialog"
        aria-modal="true"
        aria-label="Projets et tâches"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-card sticky top-0 z-10">
          <h2 className="text-lg font-semibold text-foreground">Projets et tâches</h2>
          <button
            onClick={onClose}
            className="p-2.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Fermer le tiroir"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div
          ref={contentRef}
          tabIndex={-1}
          className="flex-1 overflow-y-auto p-2"
          style={{ height: totalHeight + PROJECT_ROW_HEIGHT + 16 }}
        >
          {/* ✅ PROJET GLOBAL : Ligne "Projet Global" */}
          <GlobalProjectRowSidebar />
          {organizedRows.map(row => {
            if (row.type === 'project' && row.project) {
              return (
                <ProjectRow
                  key={row.project.id}
                  project={row.project}
                />
              );
            }
            if (row.type === 'task' && row.task) {
              return (
                <TaskRow
                  key={row.task.id}
                  task={row.task}
                  project={projects.find(project => project.id === row.task!.projectId)}
                />
              );
            }
            if (row.type === 'subtask' && row.task) {
              return (
                <SubtaskRow
                  key={row.task.id}
                  task={row.task}
                  project={projects.find(project => project.id === row.task!.projectId)}
                />
              );
            }
            return null;
          })}
          {!organizedRows.some(row => row.type === 'task' || row.type === 'subtask') && (
            <EmptyState
              onAddProject={() => {}}
              onOpenOnboarding={() => {}}
            />
          )}
        </div>

        {/* Resize handle - only on desktop, but we keep it for tablet */}
        <div
          className="relative z-30 shrink-0 cursor-col-resize group"
          style={{ width: 8 }}
          onPointerDown={e => {
            e.stopPropagation();
            // Simple resize for drawer
            const startX = e.clientX;
            const startWidth = sidebarWidth;
            const handleMove = (moveEvent: PointerEvent) => {
              const deltaX = moveEvent.clientX - startX;
              const newWidth = Math.max(180, Math.min(500, startWidth + deltaX));
              setSidebarWidth(newWidth);
            };
            const handleUp = () => {
              window.removeEventListener('pointermove', handleMove);
              window.removeEventListener('pointerup', handleUp);
            };
            window.addEventListener('pointermove', handleMove);
            window.addEventListener('pointerup', handleUp);
          }}
        >
          <div
            className={`absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 transition-colors bg-transparent group-hover:bg-primary/40`}
          />
        </div>
      </div>
    </>
  );
};