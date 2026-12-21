import { useRef, useEffect, useState } from 'react';
import type { Project, Task } from './gantt/types';
import { TaskRowIndicators } from './TaskRowIndicators';
import { useGanttContext } from './gantt/useGanttContext';
import { getTaskColor } from './gantt/utils/layoutUtils';
import { TaskProgressCircles } from './TaskProgressCircles';

interface SubtaskRowProps {
  task: Task;
  project?: Project;
}

export const SubtaskRow = ({
  task,
  project,
}: SubtaskRowProps) => {
  const {
    tasks,
    tasksHooks,
    markersHooks,
    layersHooks,
    setHoveredTaskId,
    setHoveredLayerId,
    hoveredTaskId,
    hoveredLayerId,
    navigateToTask,
  } = useGanttContext();

  const ROW_HEIGHT = 40;
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOptionsVisible, setIsOptionsVisible] = useState(false);
  const isEditing = tasksHooks.editingTaskId === task.id;
  const tempTaskName = tasksHooks.tempTaskName;
  const taskColor = getTaskColor(task, tasks);
  const isHourlyTask = task.layers.some(layer => layer.hourly);
  const placingMarker = markersHooks.placingMarker;
  const isHovered = hoveredTaskId === task.id;

  // Find parent subtasks for isFirstInParent/isLastInParent
  const parentSubtasks = tasks
    .filter(t => t.parentId === task.parentId)
    .map(t => t.id);
  const currentSubtaskIndex = parentSubtasks.indexOf(task.id);
  const isFirstInParent = currentSubtaskIndex === 0;
  const isLastInParent = currentSubtaskIndex === parentSubtasks.length - 1;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  return (
    <div
      className={`flex items-center border-b border-border transition-colors ${
        placingMarker ? 'cursor-crosshair hover:bg-yellow-50' : ''
      } ${isHovered ? 'bg-accent/50' : 'bg-muted/20'}`}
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
          style={{ height: '80%', color: taskColor, marginLeft: '3rem' }}
        />
      ) : (
        <div
          className="flex min-w-0 flex-1 items-center gap-1 px-2"
          style={{ height: '100%', paddingLeft: '3rem' }}
        >
          <span
            className="inline-flex min-w-0 flex-1 items-center gap-1 text-sm font-medium cursor-pointer hover:bg-accent/30 rounded px-2 py-1 transition-colors"
            onClick={() => {
              if (!placingMarker) navigateToTask(task.id);
            }}
            onDoubleClick={() => {
              if (!placingMarker) tasksHooks.handleTaskNameClick(task);
            }}
            title="Cliquez pour afficher la barre — double-cliquez pour modifier le nom"
            style={{ color: taskColor }}
          >
            <span className="truncate">└─ {task.name}</span>
            {isHourlyTask && (
              <span
                className="shrink-0 text-xs font-bold text-red-600"
                title="Planifiée à l’heure"
                aria-label="Planification horaire"
              >
                h
              </span>
            )}
            <TaskProgressCircles task={task} tasks={tasks} />
          </span>
          <TaskRowIndicators task={task} project={project} />
        </div>
      )}
      <div className="flex items-center gap-1 pr-2 shrink-0">
        {/* Chevron pour afficher/masquer les options */}
        <button
          onClick={e => {
            e.stopPropagation();
            setIsOptionsVisible(!isOptionsVisible);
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

        {/* Options (affichées/masquées par le chevron) */}
        {isOptionsVisible && (
          <>
            {/* ✅ Bouton Monter (masqué si première sous-tâche) */}
            {!isFirstInParent && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  tasksHooks.handleMoveSubtaskUp(task.id);
                }}
                className="p-1.5 text-muted-foreground hover:text-primary hover:bg-accent rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[20px] min-w-[20px] flex items-center justify-center"
                title="Monter"
                aria-label="Monter la sous-tâche"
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
            {/* ✅ Bouton Descendre (masqué si dernière sous-tâche) */}
            {!isLastInParent && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  tasksHooks.handleMoveSubtaskDown(task.id);
                }}
                className="p-1.5 text-muted-foreground hover:text-primary hover:bg-accent rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[20px] min-w-[20px] flex items-center justify-center"
                title="Descendre"
                aria-label="Descendre la sous-tâche"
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
            {/* Bouton Ajouter un calque */}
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
            {/* Bouton Supprimer */}
            <button
              onClick={e => {
                e.stopPropagation();
                tasksHooks.handleDeleteSubtask(task.id);
              }}
              className="p-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors group min-h-[22px] min-w-[22px] flex items-center justify-center"
              title="Supprimer cette sous-tâche"
                aria-label="Supprimer cette sous-tâche"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-colors group-hover:stroke-destructive"
              >
                <path d="M3 6h18" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
};