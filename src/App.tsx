import { lazy, Suspense, useState, useRef, useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initialTasks } from './data/mockData';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useUndoRedo } from './hooks/useUndoRedo';
import { ResumeActionButton } from './components/gantt/ResumeActionButton';
import { Tooltip } from './components/Tooltip';
import type { Task, Project } from './components/gantt/types';
import type { ResumeItem } from './components/gantt/utils/resumeUtils';
import { getProjectMarkerLayerIds } from './components/gantt/utils/markerUtils';
import { getEffectiveDates } from './components/gantt/utils/dependencyUtils';
import { importProject, exportProject, type ExportData } from './components/gantt/validation';

const GanttChart = lazy(() =>
  import('./components/gantt/GanttChart').then(module => ({ default: module.GanttChart }))
);
const InfoModal = lazy(() =>
  import('./components/gantt/InfoModal').then(module => ({ default: module.InfoModal }))
);
const PrintActionButton = lazy(() =>
  import('./components/gantt/PrintActionButton').then(module => ({
    default: module.PrintActionButton,
  }))
);
const OnboardingModal = lazy(() =>
  import('./components/OnboardingModal').then(module => ({ default: module.OnboardingModal }))
);
const ShortcutsHelpModal = lazy(() =>
  import('./components/ShortcutsHelpModal').then(module => ({
    default: module.ShortcutsHelpModal,
  }))
);

const initialProjects: Project[] = [{ id: 'project-1', name: 'Conception', collapsed: false }];

const defaultTitle = '';
const defaultNotes = '';

function App() {
  // ✅ NOUVEAU : useUndoRedo remplace useLocalStorage pour tasks/projects
  const {
    tasks,
    projects,
    setTasks,
    setTasksTransient,
    commitTasks,
    setProjects,
    setState,
    undo,
    redo,
    canUndo,
    canRedo,
    historyCount,
    storageQuotaWarning,
    setStorageQuotaWarning,
  } = useUndoRedo(
    'gantt-tasks', // ✅ Clé localStorage tasks
    'gantt-projects', // ✅ Clé localStorage projects
    initialTasks,
    initialProjects,
    50
  );

  // Title et notes restent en localStorage (pas d'UNDO nécessaire)
  const [title, setTitle] = useLocalStorage<string>('gantt-title', defaultTitle);
  const [notes, setNotes] = useLocalStorage<string>('gantt-notes', defaultNotes);
  const [safetyMarginEnabled, setSafetyMarginEnabled] = useLocalStorage<boolean>(
    'gantt-safety-margin-enabled',
    false
  );
  const [temporalSortEnabled, setTemporalSortEnabled] = useLocalStorage<boolean>(
    'gantt-temporal-sort-enabled',
    false
  );
  const [globalExpanded, setGlobalExpanded] = useLocalStorage<boolean>(
    'gantt-global-expanded',
    true
  );
  const [weekendEnabled, setWeekendEnabled] = useLocalStorage<boolean>(
    'gantt-weekend-enabled',
    false
  );
  const [message, setMessage] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useLocalStorage<boolean>(
    'gantt-onboarding-completed',
    false
  );
  const [resumeTarget, setResumeTarget] = useState<(ResumeItem & { requestId: number }) | null>(
    null
  );
  const [navigationToolbarContainer, setNavigationToolbarContainer] =
    useState<HTMLDivElement | null>(null);
  const resumeRequestIdRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMoreMenuOpen) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      // The print dialog is portaled to <body>: clicks inside it must not close the menu,
      // otherwise PrintActionButton (and its dialog) unmounts before "Imprimer" is handled.
      const isInsidePrintDialog =
        target instanceof Element && target.closest('[data-print-dialog]') !== null;
      if (!moreMenuRef.current?.contains(target) && !isInsidePrintDialog) {
        setIsMoreMenuOpen(false);
      }
    };
    const handleMenuKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMoreMenuOpen(false);
        moreButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    window.addEventListener('keydown', handleMenuKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      window.removeEventListener('keydown', handleMenuKeyDown);
    };
  }, [isMoreMenuOpen]);

  // Show onboarding on first run (if never seen before)
  useEffect(() => {
    if (!hasSeenOnboarding) {
      // Small delay to let the UI settle
      const timer = setTimeout(() => setIsOnboardingOpen(true), 500);
      return () => clearTimeout(timer);
    }
  }, [hasSeenOnboarding]);

  const handleSaveTitle = () => {
    if (tempTitle.trim()) setTitle(tempTitle.trim());
    else setTempTitle(title);
    setIsEditingTitle(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSaveTitle();
    else if (e.key === 'Escape') {
      setTempTitle(title);
      setIsEditingTitle(false);
    }
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;
      if (isInput) return;

      // ? key for shortcuts help (Shift + /)
      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault();
        setIsShortcutsOpen(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleSave = () => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const fileName = `${(title || 'projet').replace(/\s+/g, '_')}_${dateStr}_${timeStr}.json`;

    const totalTasks = tasks.filter(t => !t.parentId).length;
    const totalSubtasks = tasks.filter(t => t.parentId).length;
    const totalDependencies = tasks.reduce(
      (acc, task) =>
        acc +
        task.layers.reduce((layerAcc, layer) => layerAcc + (layer.dependencies?.length || 0), 0),
      0
    );
    const totalMarkers = projects.reduce(
      (total, project) =>
        total +
        getProjectMarkerLayerIds(project, 'start').length +
        getProjectMarkerLayerIds(project, 'finish').length,
      0
    );

    const exportData: ExportData = {
      version: '2.0',
      title,
      tasks,
      projects,
      notes,
      safetyMarginEnabled,
      savedAt: now.toISOString(),
      stats: {
        totalTasks,
        totalSubtasks,
        totalDependencies,
        totalMarkers,
      },
    };

    try {
      const dataStr = exportProject(exportData);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);

      const details = [
        `${totalTasks} tâche${totalTasks > 1 ? 's' : ''}`,
        totalSubtasks > 0 ? `${totalSubtasks} sous-tâche${totalSubtasks > 1 ? 's' : ''}` : null,
        totalDependencies > 0
          ? `${totalDependencies} dépendance${totalDependencies > 1 ? 's' : ''}`
          : null,
        totalMarkers > 0 ? `${totalMarkers} marqueur${totalMarkers > 1 ? 's' : ''}` : null,
      ]
        .filter(Boolean)
        .join(', ');

      setMessage(`✅ Projet "${title || 'Sans nom'}" sauvegardé ! (${details})`);
    } catch (e) {
      setMessage(
        `❌ Erreur lors de la sauvegarde : ${e instanceof Error ? e.message : 'Erreur inconnue'}`
      );
    }
    setTimeout(() => setMessage(''), 5000);
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async e => {
      try {
        const text = e.target?.result as string;
        const result = await importProject(text);

        if (!result.success || !result.data) {
          setMessage(`❌ Erreur : ${result.errors?.join(', ') || 'Fichier invalide'}`);
          setTimeout(() => setMessage(''), 5000);
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }

        const data = result.data;
        if (data.title) setTitle(data.title);
        if (data.tasks || data.projects) {
          setState(data.tasks ?? tasks, data.projects ?? projects);
        }
        // Notes sont globales au Gantt (localStorage 'gantt-notes') : on NE les écrase PAS à l'import
        // if (data.notes !== undefined) setNotes(data.notes); // Désactivé : notes persistantes
        if (typeof data.safetyMarginEnabled === 'boolean') {
          setSafetyMarginEnabled(data.safetyMarginEnabled);
        }

        const stats = data.stats ?? {
          totalTasks: 0,
          totalSubtasks: 0,
          totalDependencies: 0,
          totalMarkers: 0,
        };
        const totalTasks =
          stats.totalTasks ?? data.tasks?.filter((t: Task) => !t.parentId).length ?? 0;
        const totalSubtasks =
          stats.totalSubtasks ?? data.tasks?.filter((t: Task) => t.parentId).length ?? 0;
        const totalDependencies = stats.totalDependencies ?? 0;
        const totalMarkers = stats.totalMarkers ?? 0;

        const details = [
          `${totalTasks} tâche${totalTasks > 1 ? 's' : ''}`,
          totalSubtasks > 0 ? `${totalSubtasks} sous-tâche${totalSubtasks > 1 ? 's' : ''}` : null,
          totalDependencies > 0
            ? `${totalDependencies} dépendance${totalDependencies > 1 ? 's' : ''}`
            : null,
          totalMarkers > 0 ? `${totalMarkers} marqueur${totalMarkers > 1 ? 's' : ''}` : null,
        ]
          .filter(Boolean)
          .join(', ');

        let message = `✅ Projet "${data.title || 'inconnu'}" restauré ! (v${data.version} - ${details})`;
        if (result.warnings?.length) {
          message += ` ⚠️ ${result.warnings.join('; ')}`;
        }
        setMessage(message);
      } catch {
        setMessage('❌ Erreur : fichier invalide');
      }
      setTimeout(() => setMessage(''), 5000);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (
      window.confirm(
        '⚠️ Êtes-vous sûr de vouloir tout réinitialiser ?\n\nCette action supprimera toutes les tâches, tous les projets et effacera le nom du projet.\nLes notes (globales au Gantt) sont conservées.\n\nCette action est irréversible.'
      )
    ) {
      setState([], []);
      setTitle('');
      setTempTitle('');
      // setNotes(''); // Notes globales conservées
      setSafetyMarginEnabled(false);
      setMessage('🔄 Gantt réinitialisé ! (notes conservées)');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background px-4 py-3 md:py-4">
      <div className="flex min-h-0 w-full flex-1 flex-col">
        <div className="mb-4">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
            {/* Titre modifiable avec icône i */}
            <div className="flex-1 min-w-[200px] flex items-center gap-3">
              {isEditingTitle ? (
                <input
                  type="text"
                  value={tempTitle}
                  onChange={e => setTempTitle(e.target.value)}
                  onBlur={handleSaveTitle}
                  onKeyDown={handleKeyDown}
                  autoFocus
                  placeholder="Nom du projet..."
                  className="text-2xl font-bold text-foreground tracking-tight bg-card border border-border rounded px-2 py-1 outline-none focus:ring-2 focus:ring-ring w-full max-w-md"
                />
              ) : (
                <div
                  className="min-h-[40px] flex items-center cursor-pointer hover:bg-accent/50 rounded px-2 py-1 transition-colors"
                  onClick={() => {
                    setTempTitle(title);
                    setIsEditingTitle(true);
                  }}
                  title="Cliquez pour nommer votre projet"
                >
                  {title ? (
                    <h1 className="text-2xl font-bold text-foreground tracking-tight">{title}</h1>
                  ) : (
                    <h1 className="text-2xl font-bold text-muted-foreground tracking-tight italic flex items-center gap-2">
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                      Cliquez pour nommer votre projet...
                    </h1>
                  )}
                </div>
              )}
              {/* Bouton i (information) */}
              <button
                onClick={() => setIsInfoOpen(true)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-card border border-border hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label="Informations du projet"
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
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4" />
                  <path d="M12 8h.01" />
                </svg>
              </button>
            </div>

            {/* Actions principales et menu des options secondaires */}
            <div className="flex flex-wrap items-center justify-end gap-1">
              <div ref={setNavigationToolbarContainer} />
              {message && (
                <span
                  className={`text-sm font-medium px-3 py-1.5 rounded-md ${
                    message.includes('sauvegardé') ||
                    message.includes('restauré') ||
                    message.includes('réinitialisé')
                      ? 'text-green-700 bg-green-100'
                      : 'text-red-700 bg-red-100'
                  }`}
                >
                  {message}
                </span>
              )}

              {storageQuotaWarning && (
                <span className="text-sm font-medium px-3 py-1.5 rounded-md text-amber-800 bg-amber-100 border border-amber-300 flex items-center gap-2">
                  {storageQuotaWarning}
                  <button
                    onClick={() => setStorageQuotaWarning?.(null)}
                    className="ml-2 p-2 rounded text-amber-600 hover:bg-amber-200 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                    aria-label="Fermer l'avertissement"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </span>
              )}

              {/* ✅ NOUVEAU : Bouton UNDO */}
              <Tooltip content="Annuler (Ctrl+Z)" position="bottom">
                <button
                  onClick={undo}
                  disabled={!canUndo}
                  className={`p-2.5 rounded-md border transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center ${
                    canUndo
                      ? 'text-foreground bg-card border-border hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                      : 'text-gray-400 bg-gray-100 border-gray-200 cursor-not-allowed opacity-50'
                  }`}
                  aria-label={
                    canUndo
                      ? `Annuler (Ctrl+Z) - ${historyCount} action${historyCount > 1 ? 's' : ''} en mémoire`
                      : 'Aucune action à annuler'
                  }
                  aria-disabled={!canUndo}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 7v6h6" />
                    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                  </svg>
                </button>
              </Tooltip>

              {/* ✅ NOUVEAU : Bouton REDO */}
              <Tooltip content="Refaire (Ctrl+Y)" position="bottom">
                <button
                  onClick={redo}
                  disabled={!canRedo}
                  className={`p-2.5 rounded-md border transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center ${
                    canRedo
                      ? 'text-foreground bg-card border-border hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                      : 'text-gray-400 bg-gray-100 border-gray-200 cursor-not-allowed opacity-50'
                  }`}
                  aria-label={canRedo ? 'Refaire (Ctrl+Y)' : 'Aucune action à refaire'}
                  aria-disabled={!canRedo}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 7v6h-6" />
                    <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
                  </svg>
                </button>
              </Tooltip>

              <ResumeActionButton
                tasks={tasks}
                projects={projects}
                onSelectItem={item =>
                  setResumeTarget({ ...item, requestId: ++resumeRequestIdRef.current })
                }
              />

              <div className="relative" ref={moreMenuRef}>
                <button
                  ref={moreButtonRef}
                  type="button"
                  onClick={() => setIsMoreMenuOpen(open => !open)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-label="Plus d'options"
                  aria-haspopup="true"
                  aria-expanded={isMoreMenuOpen}
                  aria-controls="gantt-more-menu"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <circle cx="5" cy="12" r="2" />
                    <circle cx="12" cy="12" r="2" />
                    <circle cx="19" cy="12" r="2" />
                  </svg>
                  Plus
                </button>
                <div
                  id="gantt-more-menu"
                  className={`absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 rounded-lg border border-border bg-card p-2 text-foreground shadow-xl ${
                    isMoreMenuOpen ? 'block' : 'hidden'
                  }`}
                  aria-label="Options supplémentaires"
                  aria-hidden={!isMoreMenuOpen}
                >
                  <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Outils
                  </div>
                  {isMoreMenuOpen && (
                    <Suspense
                      fallback={
                        <div className="px-3 py-2 text-sm text-muted-foreground" role="status">
                          Chargement de l’impression…
                        </div>
                      }
                    >
                      <PrintActionButton
                        tasks={tasks}
                        projects={projects}
                        defaultTitle={title}
                        safetyMarginEnabled={safetyMarginEnabled}
                        weekendEnabled={weekendEnabled}
                        menuItem
                        onClose={() => setIsMoreMenuOpen(false)}
                      />
                    </Suspense>
                  )}
                  <div className="flex flex-col gap-1">
                    <Tooltip
                      content={
                        safetyMarginEnabled
                          ? 'Désactiver la marge de sécurité'
                          : 'Activer la marge de sécurité'
                      }
                      position="bottom"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSafetyMarginEnabled(enabled => !enabled);
                          setIsMoreMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          safetyMarginEnabled
                            ? 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning-bg))] text-[hsl(var(--warning))] hover:bg-[hsl(var(--warning-bg))]/80'
                            : 'border-transparent text-foreground hover:bg-accent'
                        }`}
                        aria-label={
                          safetyMarginEnabled
                            ? 'Désactiver la marge de sécurité'
                            : 'Activer la marge de sécurité'
                        }
                        aria-pressed={safetyMarginEnabled}
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-xs font-bold">
                          S
                        </span>
                        <span className="flex-1">Marge de sécurité</span>
                        <span className="text-xs text-muted-foreground">
                          {safetyMarginEnabled ? 'Activée' : 'Désactivée'}
                        </span>
                      </button>
                    </Tooltip>

                    {/* Bouton W (Weekend - toggle week-ends) */}
                    <Tooltip
                      content={weekendEnabled ? 'Exclure les week-ends (5 j/semaine)' : 'Inclure les week-ends (7 j/semaine)'}
                      position="bottom"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setWeekendEnabled(enabled => !enabled);
                          setIsMoreMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          weekendEnabled
                            ? 'border-[hsl(var(--success))]/40 bg-[hsl(var(--success-bg))] text-[hsl(var(--success))] hover:bg-[hsl(var(--success-bg))]/80'
                            : 'border-transparent text-foreground hover:bg-accent'
                        }`}
                        aria-label={weekendEnabled ? 'Exclure les week-ends' : 'Inclure les week-ends'}
                        aria-pressed={weekendEnabled}
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-xs font-bold">
                          W
                        </span>
                        <span className="flex-1">Week-ends</span>
                        <span className="text-xs text-muted-foreground">
                          {weekendEnabled ? 'Comptés (7 j)' : 'Exclus (5 j)'}
                        </span>
                      </button>
                    </Tooltip>

                    {/* Bouton Temps (tri chronologique - action unique) */}
                    <Tooltip content="Appliquer le tri chronologique" position="bottom">
                      <button
                        type="button"
                        onClick={() => {
                          if (temporalSortEnabled) {
                            // Déjà trié : on désactive juste l'indicateur visuel, on garde l'ordre
                            setTemporalSortEnabled(false);
                            setIsMoreMenuOpen(false);
                            return;
                          }

                          // Trier les projets par date la plus tôt
                          const projectEarliestDate = (project: Project) => {
                            const projectTasks = tasks.filter(
                              t => t.projectId === project.id && !t.parentId
                            );
                            if (projectTasks.length === 0) return new Date(8640000000000000);
                            const dates = projectTasks.map(task => {
                              const effectiveDates = task.layers.map(layer => {
                                const effective = getEffectiveDates(task.id, layer.id, tasks);
                                return effective.start;
                              });
                              return new Date(Math.min(...effectiveDates.map(d => d.getTime())));
                            });
                            return new Date(Math.min(...dates.map(d => d.getTime())));
                          };

                          const sortedProjects = [...projects].sort(
                            (a, b) =>
                              projectEarliestDate(a).getTime() - projectEarliestDate(b).getTime()
                          );

                          // Construire l'ordre trié complet : projets → tâches racines → sous-tâches
                          const reorderedTasks: Task[] = [];

                          sortedProjects.forEach(project => {
                            // Tâches racines du projet, triées par date
                            const rootTasks = tasks
                              .filter(t => t.projectId === project.id && !t.parentId)
                              .sort((a, b) => {
                                const datesA = a.layers.map(
                                  layer => getEffectiveDates(a.id, layer.id, tasks).start
                                );
                                const datesB = b.layers.map(
                                  layer => getEffectiveDates(b.id, layer.id, tasks).start
                                );
                                return (
                                  new Date(Math.min(...datesA.map(d => d.getTime()))).getTime() -
                                  new Date(Math.min(...datesB.map(d => d.getTime()))).getTime()
                                );
                              });

                            rootTasks.forEach(task => {
                              reorderedTasks.push(task);

                              // Sous-tâches de cette tâche, triées par date
                              const subtasks = tasks
                                .filter(t => t.parentId === task.id)
                                .sort((a, b) => {
                                  const datesA = a.layers.map(
                                    layer => getEffectiveDates(a.id, layer.id, tasks).start
                                  );
                                  const datesB = b.layers.map(
                                    layer => getEffectiveDates(b.id, layer.id, tasks).start
                                  );
                                  return (
                                    new Date(Math.min(...datesA.map(d => d.getTime()))).getTime() -
                                    new Date(Math.min(...datesB.map(d => d.getTime()))).getTime()
                                  );
                                });

                              reorderedTasks.push(...subtasks);
                            });
                          });

                          // Ajouter les tâches orphelines (sans projet) à la fin
                          const orphanTasks = tasks.filter(
                            t => !projects.some(p => p.id === t.projectId)
                          );
                          reorderedTasks.push(...orphanTasks);

                          setState(reorderedTasks, sortedProjects);
                          setTemporalSortEnabled(true);
                          setIsMoreMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          temporalSortEnabled
                            ? 'border-[hsl(var(--info))]/40 bg-[hsl(var(--info-bg))] text-[hsl(var(--info))] hover:bg-[hsl(var(--info-bg))]/80'
                            : 'border-transparent text-foreground hover:bg-accent'
                        }`}
                        title={
                          temporalSortEnabled
                            ? 'Tri chronologique appliqué (clic pour réorganiser)'
                            : 'Appliquer le tri chronologique (projets, tâches, sous-tâches par date)'
                        }
                        aria-label={
                          temporalSortEnabled
                            ? 'Tri chronologique appliqué'
                            : 'Appliquer le tri chronologique'
                        }
                        aria-pressed={temporalSortEnabled}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span className="flex-1">Tri chronologique</span>
                        <span className="text-xs text-muted-foreground">
                          {temporalSortEnabled ? 'Activé' : 'Désactivé'}
                        </span>
                      </button>
                    </Tooltip>
                  </div>
                  <div className="my-2 border-t border-border" />
                  <div className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Projet
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                      aria-hidden="true"
                    >
                      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                      <path d="M3 3v5h5" />
                    </svg>
                    Restaurer un projet
                  </button>
                  <div className="my-2 border-t border-border" />
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      handleReset();
                    }}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive"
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
                      aria-hidden="true"
                    >
                      <path d="M3 6h18" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      <line x1="10" y1="11" x2="10" y2="17" />
                      <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                    Réinitialiser le Gantt
                  </button>
                </div>
              </div>

              {/* Bouton Expand/Collapse global */}
              <button
                type="button"
                onClick={() => setGlobalExpanded(e => !e)}
                className={`flex h-11 w-11 items-center justify-center rounded-full border text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  globalExpanded
                    ? 'border-[hsl(var(--success))] bg-[hsl(var(--success-bg))] text-[hsl(var(--success))] hover:bg-[hsl(var(--success))/20]'
                    : 'border-[hsl(var(--warning))] bg-[hsl(var(--warning-bg))] text-[hsl(var(--warning))] hover:bg-[hsl(var(--warning))/20]'
                }`}
                title={
                  globalExpanded
                    ? 'Tout plier (seuls les titres de projets visibles)'
                    : 'Tout déplier (Gantt complet visible)'
                }
                aria-label={globalExpanded ? 'Tout plier' : 'Tout déplier'}
                aria-pressed={globalExpanded}
              >
                {globalExpanded ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 12h18" />
                    <path d="M18 6 12 12 18 18" />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 12h18" />
                    <path d="M6 18 12 12 6 6" />
                  </svg>
                )}
              </button>

              {/* Séparateur */}
              <div className="w-px h-6 bg-border" />

              {/* Bouton Sauvegarder */}
              <button
                onClick={handleSave}
                className="p-2.5 text-foreground bg-card border border-border rounded-md hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={`Sauvegarder le projet "${title || 'Sans nom'}"`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
              </button>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleRestore}
                accept=".json"
                className="hidden"
              />
            </div>
          </div>
        </div>

        <ErrorBoundary
          fallback={
            <div className="flex min-h-[300px] items-center justify-center p-8">
              <div className="text-center max-w-md">
                <div className="mb-4 text-6xl">⚠️</div>
                <h2 className="mb-2 text-xl font-semibold text-foreground">Erreur dans le Gantt</h2>
                <p className="mb-4 text-muted-foreground">
                  Une erreur inattendue s'est produite. Vos données sont sauvegardées dans le
                  localStorage.
                </p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                >
                  Recharger la page
                </button>
              </div>
            </div>
          }
          onError={error => console.error('Gantt Error:', error)}
        >
          <Suspense
            fallback={
              <div className="flex min-h-[300px] items-center justify-center p-8 text-muted-foreground">
                Chargement du planning…
              </div>
            }
          >
            <GanttChart
              tasks={tasks}
              projects={projects}
              onTasksChange={setTasks}
              onTasksPreview={setTasksTransient}
              onTasksCommit={commitTasks}
              onProjectsChange={setProjects}
              onStateChange={setState}
              onError={error => setMessage(`❌ ${error.message}`)}
              safetyMarginEnabled={safetyMarginEnabled}
              globalExpanded={globalExpanded}
              weekendEnabled={weekendEnabled}
              resumeTarget={resumeTarget}
              navigationToolbarContainer={navigationToolbarContainer}
            />
          </Suspense>
        </ErrorBoundary>

        <Suspense fallback={null}>
          {/* Modal Informations avec notes persistantes */}
          {isInfoOpen && (
            <InfoModal onClose={() => setIsInfoOpen(false)} notes={notes} onSaveNotes={setNotes} />
          )}

          {/* Modal Onboarding */}
          {isOnboardingOpen && (
            <OnboardingModal
              isOpen={isOnboardingOpen}
              onClose={() => setIsOnboardingOpen(false)}
              onComplete={() => setHasSeenOnboarding(true)}
            />
          )}

          {/* Modal Raccourcis */}
          {isShortcutsOpen && (
            <ShortcutsHelpModal
              isOpen={isShortcutsOpen}
              onClose={() => setIsShortcutsOpen(false)}
            />
          )}
        </Suspense>
      </div>
      <footer
        aria-label="Signature"
        className="mt-auto pt-3 text-center text-xs font-medium uppercase tracking-[0.28em] text-muted-foreground/50"
        style={{ textShadow: '0 1px 0 rgba(255, 255, 255, 0.8)' }}
      >
        DESIGN BY MLA - 2026 -
      </footer>
    </div>
  );
}

export default App;
