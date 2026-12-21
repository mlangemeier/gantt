import { useGanttContext } from './gantt/useGanttContext';

export const MarkerNotification = () => {
  const { placingMarker, markersHooks } = useGanttContext();

  if (!placingMarker) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-yellow-100 border-2 border-yellow-400 rounded-lg px-6 py-3 shadow-lg z-50 flex items-center gap-4">
      <span className="text-sm font-medium text-yellow-900">
        🚩 Cliquez sur une tâche pour placer le marqueur{' '}
        <strong>{placingMarker.type === 'start' ? 'DÉBUT' : 'FIN'}</strong>
        {placingMarker.projectId ? ' du projet sélectionné' : ' sur le projet de cette tâche'}
      </span>
      <button
        onClick={markersHooks.handleCancelPlacingMarker}
        className="px-3 py-1 bg-yellow-500 text-white rounded-md text-sm font-medium hover:bg-yellow-600 transition-colors"
      >
        Annuler
      </button>
    </div>
  );
};
