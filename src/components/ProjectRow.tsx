import type { Project } from './gantt/types';
import { useGanttContext } from './gantt/useGanttContext';
import { getProjectProgress } from './gantt/utils/layoutUtils';
import { getProjectMarkerDates } from './gantt/utils/markerUtils';
import { ProgressCircle } from './ProgressCircle';

interface ProjectRowProps {
  project: Project;
}

export const ProjectRow = ({ project }: ProjectRowProps) => {
  const {
    projects,
    tasks,
    projectsHooks,
    markersHooks,
    tasksHooks,
    projectSafetyMargins,
    safetyMarginEnabled,
    navigateToProject,
  } = useGanttContext();

  const PROJECT_ROW_HEIGHT = 36;
  const isEditing = projectsHooks.editingProjectId === project.id;
  const tempProjectName = projectsHooks.tempProjectName;
  const placingMarker = markersHooks.placingMarker;
  const visibleProjectOptions = markersHooks.visibleProjectOptions;
  const isOptionsVisible = visibleProjectOptions.has(project.id);
  const safetyMarginDays = safetyMarginEnabled ? (projectSafetyMargins.get(project.id) ?? 0) : 0;
  const projectTaskCount = tasks.filter(
    task => task.projectId === project.id && !task.parentId
  ).length;
  const projectProgress = getProjectProgress(project.id, tasks);

  // Get project marker dates and calculate days between start and finish
  const projectMarkerDates = getProjectMarkerDates(project, tasks);
  const projectDays = projectMarkerDates.days;

  // Find project index for move up/down
  const projectIndex = projects.findIndex(p => p.id === project.id);
  const isFirstProject = projectIndex === 0;
  const isLastProject = projectIndex === projects.length - 1;

  const handleCollapseClick = () => {
    projectsHooks.toggleProjectCollapse(project.id);
  };

  return (
    <div
      className="flex items-center border-b border-border bg-muted/20"
      style={{ height: PROJECT_ROW_HEIGHT }}
    >
      <button
        onClick={handleCollapseClick}
        className="p-2.5 flex items-center justify-center min-h-[22px] min-w-[22px] hover:bg-accent rounded transition-colors"
        title={project.collapsed ? 'Deplier' : 'Plier'}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{
            transform: project.collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s',
          }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {isEditing ? (
          <>
            <input
              type="text"
              value={tempProjectName}
              onChange={e => projectsHooks.setTempProjectName(e.target.value)}
              onBlur={() => projectsHooks.handleProjectNameSave(project.id)}
              onKeyDown={e => projectsHooks.handleProjectNameKeyDown(e, project.id)}
              className="flex-1 px-2 bg-card border border-border rounded text-sm font-bold outline-none focus:ring-2 focus:ring-ring"
              style={{ height: '80%' }}
            />
            <ProgressCircle
              progress={projectProgress}
              size={28}
              label={`Progression du projet ${project.name}`}
            />
          </>
      ) : (
        <span
          className="flex min-w-0 flex-1 items-center px-2 text-sm font-bold text-foreground cursor-pointer hover:bg-accent/30 rounded transition-colors"
          onClick={() => navigateToProject(project.id)}
          onDoubleClick={() => projectsHooks.handleProjectNameClick(project)}
          title={`${projectTaskCount} tache${projectTaskCount > 1 ? 's' : ''}. Cliquez pour afficher la barre, double-cliquez pour modifier le nom.`}
        >
          <span className="truncate">{project.name.toUpperCase()}</span>
          <span className="ml-1 shrink-0 text-xs font-semibold text-muted-foreground">
            ({projectTaskCount})
          </span>
          {projectDays !== null && (
            <span className="ml-1 px-1.5 py-0.5 text-[10px] font-medium rounded bg-primary/10 text-primary">
              {projectDays} jour{projectDays > 1 ? 's' : ''}
            </span>
          )}
          <span className="ml-1 inline-flex" onClick={event => event.stopPropagation()}>
            <ProgressCircle
              progress={projectProgress}
              size={28}
              label={`Progression du projet ${project.name}`}
            />
          </span>
        </span>
      )}
      {/* Indicateur de marge de securite */}
      {safetyMarginEnabled && safetyMarginDays > 0 && (
        <span
          className="mr-1 px-2 py-0.5 text-[10px] font-medium rounded"
          style={{
            color: '#6b7280',
            backgroundColor: 'hsl(var(--warning-bg))',
            border: '1px solid hsl(var(--warning))',
          }}
          title={`Marge de securite : ${safetyMarginDays} jour${safetyMarginDays > 1 ? 's' : ''} ouvre${safetyMarginDays > 1 ? 's' : ''}`}
        >
          +{safetyMarginDays}j
        </span>
      )}
      <div className="flex items-center gap-1 pr-2 shrink-0">
        {/* Bouton Chevron pour masquer/afficher les options */}
        <button
          onClick={() => markersHooks.toggleProjectOptions(project.id)}
          className="p-0.5 rounded-lg border-2 border-black bg-white transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[22px] min-w-[22px] flex items-center justify-center"
          aria-label={!isOptionsVisible ? 'Afficher les options' : 'Masquer les options'}
          aria-expanded={isOptionsVisible}
        >
          {!isOptionsVisible ? (
            // Fleche vers la GAUCHE (◁) pour AFFICHER les options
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
          ) : (
            // Fleche vers la DROITE (▷) pour MASQUER les options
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
          )}
        </button>

        {/* Options masquables */}
        {isOptionsVisible && (
          <>
            {/* Monter - masqué si premier projet */}
            {!isFirstProject && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  projectsHooks.handleMoveProjectUp(project.id);
                }}
                className="p-1.5 text-muted-foreground hover:text-primary hover:bg-accent rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[20px] min-w-[20px] flex items-center justify-center"
                title="Monter"
                aria-label="Monter le projet"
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
            {/* Descendre - masqué si dernier projet */}
            {!isLastProject && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  projectsHooks.handleMoveProjectDown(project.id);
                }}
                className="p-1.5 text-muted-foreground hover:text-primary hover:bg-accent rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[20px] min-w-[20px] flex items-center justify-center"
                title="Descendre"
                aria-label="Descendre le projet"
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
            <button
              onClick={() => tasksHooks.handleAddTask(project.id)}
              className="p-1.5 text-muted-foreground hover:text-primary hover:bg-accent rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[20px] min-w-[20px] flex items-center justify-center"
              title="Ajouter une tache a ce projet"
                aria-label="Ajouter une tache a ce projet"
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
              >
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
            </button>
            <button
              onClick={() => projectsHooks.handleDeleteProject(project.id)}
              className="p-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors group min-h-[22px] min-w-[22px] flex items-center justify-center"
              title="Supprimer ce projet"
                aria-label="Supprimer ce projet"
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