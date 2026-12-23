import { useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { generatePrintHTML } from './utils/printUtils';
import type { Project, Task } from './types';

export const PrintActionButton = ({
  tasks,
  projects,
  defaultTitle,
  safetyMarginEnabled,
  weekendEnabled,
  menuItem = false,
  onOpen,
  onClose,
}: {
  tasks: Task[];
  projects: Project[];
  defaultTitle?: string;
  safetyMarginEnabled: boolean;
  weekendEnabled: boolean;
  menuItem?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}) => {
  // Read title from localStorage as fallback
  const storedTitle = typeof window !== 'undefined' ? localStorage.getItem('gantt-title') : null;
  const title = defaultTitle ?? storedTitle ?? '';

  const [printOptions, setPrintOptions] = useState<{ paperSize: 'A4' | 'A3'; title: string }>({
    paperSize: 'A4',
    title: title,
  });
  const [showPrintDialog, setShowPrintDialog] = useState(false);

  const handlePrint = useCallback(() => {
    const html = generatePrintHTML(
      tasks,
      projects,
      {
        paperSize: printOptions.paperSize,
        orientation: 'landscape',
        includeProjectNames: true,
        includeProgress: true,
      },
      printOptions.title || 'Diagramme de Gantt',
      safetyMarginEnabled,
      weekendEnabled
    );

    // Open a new window and write HTML directly - classic reliable approach
    const printWindow = window.open('', '_blank', 'width=1200,height=800');
    if (!printWindow) {
      console.warn('Popup blocked - cannot open print window');
      alert('Les popups sont bloqués. Veuillez autoriser les popups pour ce site pour imprimer.');
      return Promise.resolve();
    }

    printWindow.opener = null;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();

    // Return promise that resolves after print is triggered
    return new Promise<void>((resolve) => {
      let printTriggered = false;
      const triggerPrint = () => {
        if (printTriggered) return;
        printTriggered = true;
        clearTimeout(fallbackTimeout);

        try {
          printWindow.print();
        } catch (e) {
          console.warn('Print failed:', e);
        }
        // Give time for print dialog to appear before resolving
        setTimeout(resolve, 500);
      };

      // If document is already loaded, print with small delay
      if (printWindow.document.readyState === 'complete') {
        setTimeout(triggerPrint, 100);
      } else {
        printWindow.onload = () => setTimeout(triggerPrint, 100);
      }

      // Fallback timeout
      const fallbackTimeout = setTimeout(triggerPrint, 2000);
    });
  }, [tasks, projects, printOptions, safetyMarginEnabled, weekendEnabled]);

  const handleOpenDialog = () => {
    setPrintOptions(previous => ({ ...previous, title }));
    setShowPrintDialog(true);
    // Don't call onOpen here - keep the menu open while dialog is shown
  };

  const handleCloseDialog = () => {
    setShowPrintDialog(false);
    onClose?.(); // Call onClose when dialog is closed (by print or cancel)
  };

  return (
    <>
      <button
        onClick={handleOpenDialog}
        className={
          menuItem
            ? 'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            : 'p-2 text-foreground bg-card border border-border rounded-md hover:bg-accent transition-colors'
        }
        title="Imprimer le Gantt (A4/A3 paysage)"
        aria-label="Imprimer le Gantt"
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
          <path d="M6 9V2h12v7" />
          <rect x="6" y="14" width="12" height="8" rx="1" />
          <path d="M10 14v8M14 14v8" />
        </svg>
        {menuItem && <span>Imprimer le Gantt</span>}
      </button>

      {showPrintDialog &&
        createPortal(
          <div
            data-print-dialog=""
            role="dialog"
            aria-modal="true"
            aria-label="Imprimer le Gantt"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
            onClick={handleCloseDialog}
          >
            <div
              className="bg-card rounded-lg p-6 w-full max-w-md shadow-xl"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold mb-4">Imprimer le Gantt</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Titre du document</label>
                  <input
                    type="text"
                    value={printOptions.title}
                    onChange={e => setPrintOptions(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Diagramme de Gantt"
                    className="w-full px-3 py-2 border border-border rounded-md bg-card text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Format de papier</label>
                  <div className="flex gap-3">
                    {(['A4', 'A3'] as const).map(size => (
                      <button
                        key={size}
                        onClick={() => setPrintOptions(prev => ({ ...prev, paperSize: size }))}
                        className={`flex-1 py-2 px-3 rounded-md border-2 text-sm font-medium transition-colors ${
                          printOptions.paperSize === size
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        {size} Paysage
                        <br />
                        <span className="text-xs font-normal opacity-70">
                          {size === 'A4' ? '297 × 210 mm' : '420 × 297 mm'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={handleCloseDialog}
                  className="px-4 py-2 text-sm font-medium bg-card border border-border rounded-md hover:bg-accent transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={() => void handlePrint().then(handleCloseDialog)}
                  className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                >
                  Imprimer
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

