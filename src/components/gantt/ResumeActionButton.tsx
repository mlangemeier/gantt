import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Project, Task } from './types';
import { buildResumeSections, type ResumeItem } from './utils/resumeUtils';

const columns = [
  {
    key: 'done',
    title: 'Done',
    color: 'text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950',
  },
  {
    key: 'inProgress',
    title: 'In progress',
    color: 'text-amber-700 bg-amber-100 dark:text-amber-300 dark:bg-amber-950',
  },
  {
    key: 'toDo',
    title: 'To do',
    color: 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800',
  },
] as const;

interface ResumeActionButtonProps {
  tasks: Task[];
  projects: Project[];
  onSelectItem: (item: ResumeItem) => void;
}

export const ResumeActionButton = ({ tasks, projects, onSelectItem }: ResumeActionButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const sections = useMemo(() => buildResumeSections(tasks, projects), [tasks, projects]);
  const totalItems = sections.done.length + sections.inProgress.length + sections.toDo.length;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-2 text-foreground bg-card border border-border rounded-md hover:bg-accent transition-colors"
        title="Résumé des tâches"
        aria-label="Résumé des tâches"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M8 6h13M8 12h13M8 18h13" />
          <path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2" />
        </svg>
      </button>

      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setIsOpen(false)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="resume-dialog-title"
              className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-2xl"
              onClick={event => event.stopPropagation()}
            >
              <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                <div>
                  <h2 id="resume-dialog-title" className="text-xl font-semibold">
                    Résumé
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {totalItems} élément{totalItems === 1 ? '' : 's'} à suivre
                  </p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label="Fermer le résumé"
                  autoFocus
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="m18 6-12 12M6 6l12 12" />
                  </svg>
                </button>
              </header>

              <div className="grid min-h-0 gap-4 overflow-y-auto p-4 md:grid-cols-3">
                {columns.map(column => {
                  const items = sections[column.key];
                  return (
                    <section
                      key={column.key}
                      aria-labelledby={`resume-${column.key}-title`}
                      className="flex min-h-[260px] flex-col overflow-hidden rounded-lg border border-border bg-background md:max-h-[68vh]"
                    >
                      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                        <h3 id={`resume-${column.key}-title`} className="font-semibold">
                          {column.title}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${column.color}`}
                        >
                          {items.length}
                        </span>
                      </header>

                      <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
                        {items.length === 0 ? (
                          <li className="px-2 py-4 text-center text-sm text-muted-foreground">
                            Aucune tâche
                          </li>
                        ) : (
                          items.map(item => (
                            <ResumeListItem
                              key={item.layerId ? `${item.id}-${item.layerId}` : item.id}
                              item={item}
                              onClick={() => {
                                setIsOpen(false);
                                onSelectItem(item);
                              }}
                            />
                          ))
                        )}
                      </ul>

                      <footer className="border-t border-border px-4 py-3 text-sm font-medium">
                        Total : {items.length} élément{items.length === 1 ? '' : 's'}
                      </footer>
                    </section>
                  );
                })}
              </div>
            </section>
          </div>,
          document.body
        )}
    </>
  );
};

const ResumeListItem = ({ item, onClick }: { item: ResumeItem; onClick: () => void }) => (
  <li className="rounded-md border border-border bg-card px-3 py-2.5">
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-start justify-between gap-3 text-left hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Ouvrir ${item.label} — ${formatProgress(item.progress)}${item.progressSource ? ` (${item.progressSource})` : ''}`}
    >
      <span className="min-w-0 break-words text-sm font-medium" title={item.label}>
        {item.label}
      </span>
      <span className="shrink-0 text-sm font-semibold tabular-nums">
        {formatProgress(item.progress)}
        {item.progressSource && (
          <span className="ml-1 text-xs font-normal text-muted-foreground">
            ({item.progressSource})
          </span>
        )}
      </span>
    </button>
  </li>
);

const formatProgress = (progress: number): string =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(progress)}%`;
