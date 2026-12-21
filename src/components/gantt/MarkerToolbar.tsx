import { CheckeredFlag } from '../CheckeredFlag';
import { FocusPastille } from './FocusPastille';
import { useGanttContext } from './useGanttContext';

export const MarkerToolbar = () => {
  const {
    placingMarker,
    markersHooks,
    projectsHooks,
  } = useGanttContext();

  const isPlacingGlobalStart = placingMarker?.type === 'start' && !placingMarker.projectId;
  const isPlacingGlobalFinish = placingMarker?.type === 'finish' && !placingMarker.projectId;

  return (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={() =>
          isPlacingGlobalStart ? markersHooks.handleCancelPlacingMarker() : markersHooks.handleStartPlacingGlobalMarker('start')
        }
        className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${
          isPlacingGlobalStart ? 'bg-green-100 ring-2 ring-green-500' : 'hover:bg-green-50'
        }`}
        title={
          isPlacingGlobalStart
            ? 'Annuler le placement du drapeau Début'
            : 'Cliquer, puis sélectionner une barre pour placer le drapeau Début'
        }
        aria-label="Placer un drapeau Début"
        aria-pressed={isPlacingGlobalStart}
      >
        <svg
          width="18"
          height="22"
          viewBox="0 0 24 24"
          fill="#22c55e"
          stroke="#16a34a"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" stroke="#16a34a" strokeWidth="2" />
        </svg>
      </button>
      <button
        type="button"
        onClick={() =>
          isPlacingGlobalFinish ? markersHooks.handleCancelPlacingMarker() : markersHooks.handleStartPlacingGlobalMarker('finish')
        }
        className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${
          isPlacingGlobalFinish ? 'bg-red-100 ring-2 ring-red-500' : 'hover:bg-red-50'
        }`}
        title={
          isPlacingGlobalFinish
            ? 'Annuler le placement du drapeau Fin'
            : 'Cliquer, puis sélectionner une barre pour placer le drapeau Fin'
        }
        aria-label="Placer un drapeau Fin"
        aria-pressed={isPlacingGlobalFinish}
      >
        <CheckeredFlag />
      </button>
      <FocusPastille />
      <button
        onClick={projectsHooks.handleAddProject}
        className="w-7 h-7 flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-lg font-bold leading-none pb-0.5"
        title="Ajouter un projet"
      >
        +
      </button>
    </div>
  );
};
