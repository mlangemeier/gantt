import { useGanttContext } from './gantt/useGanttContext';

interface EmptyStateProps {
  onAddProject: () => void;
  onOpenOnboarding?: () => void;
}

export const EmptyState = ({ onAddProject, onOpenOnboarding }: EmptyStateProps) => {
  const { projects } = useGanttContext();
  const hasProjects = projects.length > 0;

  return (
    <div
      className="flex flex-col items-center justify-center h-full p-8 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <path d="M8 14h8" />
          <path d="M8 18h5" />
        </svg>
      </div>

      <h2 className="text-2xl font-bold text-gray-900 mb-2">
        {hasProjects ? 'Aucune tâche pour le moment' : 'Bienvenue dans Gantt React'}
      </h2>

      <p className="text-gray-600 max-w-md mb-6 leading-relaxed">
        {hasProjects
          ? 'Commencez par ajouter une tâche à votre projet en cliquant sur le bouton "+" à côté du nom du projet.'
          : 'Créez votre premier projet pour commencer à planifier vos tâches et visualiser votre diagramme de Gantt.'}
      </p>

      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
        <button
          onClick={onAddProject}
          className="flex-1 px-6 py-3 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {hasProjects ? 'Ajouter une tâche' : 'Créer un projet'}
        </button>

        {onOpenOnboarding && (
          <button
            onClick={onOpenOnboarding}
            className="flex-1 px-6 py-3 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
          >
            Voir le guide
          </button>
        )}
      </div>

      {!hasProjects && (
        <p className="mt-6 text-sm text-gray-500">
          Ou <button onClick={onOpenOnboarding} className="text-primary hover:underline font-medium">lancez la visite guidée</button> pour découvrir toutes les fonctionnalités.
        </p>
      )}
    </div>
  );
};