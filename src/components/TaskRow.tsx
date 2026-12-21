import { useRef, useEffect } from 'react';
import type { Project, Task } from './gantt/types';
import { TaskRowIndicators } from './TaskRowIndicators';
import { useGanttContext } from './gantt/useGanttContext';
import { getTaskColor } from './gantt/utils/layoutUtils';
import { TaskProgressCircles } from './TaskProgressCircles';

interface TaskRowProps {
  task: Task;
  project?: Project;
}

export const TaskRow = ({
  task,
  project,
}: TaskRowProps) => {
  const {
    tasks,
    tasksHooks,
    markersHooks,
    layersHooks,
    setHoveredTaskId,
    setHoveredLayerId,
    hoveredLayerId,
    navigateToTask,
  } = useGanttContext();

  const ROW_HEIGHT = 40;
  const inputRef = useRef<HTMLInputElement>(null);
  const isEditing = tasksHooks.editingTaskId === task.id;
  const tempTaskName = tasksHooks.tempTaskName;
  const taskColor = getTaskColor(task, tasks);
  const hasProject = !!task.projectId;
  const placingMarker = markersHooks.placingMarker;
  const visibleTaskOptions = markersHooks.visibleTaskOptions;
  const subtaskCount = tasks.filter(candidate => candidate.parentId === task.id).length;
  const hasSubtasks = subtaskCount > 0;
  const isHourlyTask = task.layers.some(layer => layer.hourly);
  const subtaskCollapsed = task.subtaskCollapsed;
  const isOptionsVisible = visibleTaskOptions.has(task.id);

  // Find project tasks for isFirstInProject/isLastInProject
  const projectTasks = tasks
    .filter(t => t.projectId === task.projectId && !t.parentId)
    .map(t => t.id);
  const currentIndex = projectTasks.indexOf(task.id);
  const _isFirstInProject = currentIndex === 0;
  const _isLastInProject = currentIndex === projectTasks.length - 1;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  return (
    <div
      className={`flex items-center border-b border-border transition-colors `}
      style={{ height: ROW_HEIGHT }}
      onMouseEnter={() => setHoveredTaskId(task.id)}
      onMouseLeave={() => {
        setHoveredTaskId(null);
        setHoveredLayerId(null);
      }}
      onClick={e => {
        if (placingMarker && task.layers.length > 0) {
          e.stopPropagation();
          const targetLayerId =
            (hoveredLayerId && task.layers.find(l => l.id === hoveredLayerId)?.id) ||
            task.layers[0].id;
          markersHooks.handleStickMarker(task.id, targetLayerId);
        }
      }}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={tempTaskName}
          onChange={e => tasksHooks.setTempTaskName(e.target.value)}
          onBlur={() => tasksHooks.handleTaskNameSave(task.id)}
          onKeyDown={e => tasksHooks.handleTaskNameKeyDown(e, task.id)}
          className="flex-1 px-2 bg-card border border-border rounded text-sm font-medium outline-none focus:ring-2 focus:ring-ring"
          onClick={e => e.stopPropagation()}
          style={{ height: '80%', color: taskColor, marginLeft: hasProject ? '1.5rem' : '0.5rem' }}
        />
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-1 px-2" style={{ height: '100%' }}>
          <span
            className="inline-flex min-w-0 flex-1 items-center text-sm font-medium cursor-pointer hover:bg-accent/30 rounded px-2 py-1 transition-colors"
            onClick={() => {
              if (!placingMarker) navigateToTask(task.id);
            }}
            onDoubleClick={() => {
              if (!placingMarker) tasksHooks.handleTaskNameClick(task);
            }}
            title={`${task.name} — ${subtaskCount} sous-tâche${subtaskCount > 1 ? 's' : ''}. Cliquez pour afficher la barre, double-cliquez pour modifier le nom.`}
            style={{ color: taskColor, marginLeft: hasProject ? '1.5rem' : '0.5rem' }}
          >
            <span className="truncate">{task.name}</span>
            {isHourlyTask && (
              <span
                className="ml-1 shrink-0 text-xs font-bold text-red-600"
                title="Planifiée à l’heure"
                aria-label="Planification horaire"
              >
                h
              </span>
            )}
            <span className="ml-1 shrink-0 text-xs font-semibold text-muted-foreground">
              ({subtaskCount})
            </span>
            <TaskProgressCircles task={task} tasks={tasks} />
          </span>
          <TaskRowIndicators task={task} project={project} />
        </div>
      )}
      <div className="flex items-center gap-1 pr-2 shrink-0">
        {/* Chevron pour sous-tâches */}
        {hasSubtasks && (
          <button
            onClick={e => {
              e.stopPropagation();
              tasksHooks.toggleSubtaskCollapse(task.id);
            }}
            className="p-2.5 rounded-md transition-colors text-muted-foreground hover:text-primary hover:bg-accent min-h-[22px] min-w-[22px] flex items-center justify-center"
            title={subtaskCollapsed ? 'Afficher les sous-tâches' : 'Masquer les sous-tâches'}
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
              style={{
                transform: subtaskCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
              }}
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        )}

        {/* Chevron pour afficher/masquer les options */}
        <button
          onClick={e => {
            e.stopPropagation();
            markersHooks.toggleTaskOptions(task.id);
          }}
          className="p-0.5 rounded-lg border-2 border-black bg-white transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[22px] min-w-[22px] flex items-center justify-center"
          aria-label={isOptionsVisible ? 'Masquer les options' : 'Afficher les options'}
          aria-expanded={isOptionsVisible}
        >
          {isOptionsVisible ? (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#374151"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 18l6-6-6-6" />
            </svg>
          ) : (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#374151"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          )}
        </button>

        {isOptionsVisible && (
          <>
            {/* Monter - masqué si première tâche du projet */}
            {!_isFirstInProject && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  tasksHooks.handleMoveTaskUp(task.id);
                }}
                className="p-1.5 text-muted-foreground hover:text-primary hover:bg-accent rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[20px] min-w-[20px] flex items-center justify-center"
                title="Monter"
                aria-label="Monter la tâche"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M18 15l-6-6-6 6" />
                </svg>
              </button>
            )}
            {/* Descendre - masqué si dernière tâche du projet */}
            {!_isLastInProject && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  tasksHooks.handleMoveTaskDown(task.id);
                }}
                className="p-1.5 text-muted-foreground hover:text-primary hover:bg-accent rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[20px] min-w-[20px] flex items-center justify-center"
                title="Descendre"
                aria-label="Descendre la tâche"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
            )}
            {/* Ajouter une sous-tâche */}
            {
              <button
                onClick={e => {
                  e.stopPropagation();
                  tasksHooks.handleAddSubtask(task.id);
                }}
                className="p-1.5 text-muted-foreground hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors flex items-center gap-1 min-h-[20px] min-w-[20px]"
                title="Ajouter une sous-tâche"
                aria-label="Ajouter une sous-tâche"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span className="text-xs font-bold">S</span>
              </button>
            }
            {/* Ajouter un calque */}
            {
              <button
                onClick={e => {
                  e.stopPropagation();
                  layersHooks.handleAddLayer(task.id);
                }}
                className="p-1.5 text-muted-foreground hover:text-primary hover:bg-accent rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[20px] min-w-[20px] flex items-center justify-center"
                title="Ajouter un calque"
                aria-label="Ajouter un calque"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            }
            {/* Supprimer */}
            {
              <button
                onClick={e => {
                  e.stopPropagation();
                  tasksHooks.handleDeleteTask(task.id);
                }}
                className="p-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors min-h-[22px] min-w-[22px] flex items-center justify-center"
                title="Supprimer"
                aria-label="Supprimer la tâche"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 012-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                </svg>
              </button>
            }
          </>
        )}
      </div>
    </div>
  );
};
