import { useState, useEffect } from 'react';

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS_CATEGORIES = [
  {
    title: 'Navigation Gantt',
    shortcuts: [
      { keys: ['←', '→'], description: 'Défiler timeline (3 jours)' },
      { keys: ['↑', '↓'], description: 'Naviguer entre tâches' },
      { keys: ['Home'], description: 'Aller au début de la timeline' },
      { keys: ['End'], description: 'Aller à la fin de la timeline' },
      { keys: ['Ctrl', '←'], description: 'Mois précédent' },
      { keys: ['Ctrl', '→'], description: 'Mois suivant' },
      { keys: ['Home'], description: 'Mois en cours (dans toolbar)' },
    ],
  },
  {
    title: 'Édition',
    shortcuts: [
      { keys: ['Enter'], description: 'Éditer barre sélectionnée / Valider' },
      { keys: ['Espace'], description: 'Éditer barre sélectionnée' },
      { keys: ['Échap'], description: 'Fermer modal / Annuler / Blur' },
      { keys: ['Double-clic'], description: 'Éditer couche / Marqueur' },
    ],
  },
  {
    title: 'Actions globales',
    shortcuts: [
      { keys: ['Ctrl', 'Z'], description: 'Annuler (Undo)' },
      { keys: ['Ctrl', 'Y'], description: 'Refaire (Redo)' },
      { keys: ['Ctrl', 'Shift', 'Z'], description: 'Refaire (Redo alternatif)' },
    ],
  },
  {
    title: 'Barres de tâches',
    shortcuts: [
      { keys: ['Tab'], description: 'Focus sur barre suivante' },
      { keys: ['Shift', 'Tab'], description: 'Focus sur barre précédente' },
      { keys: ['←', '→'], description: 'Naviguer entre barres (focus)' },
      { keys: ['Entrée', 'Espace'], description: 'Ouvrir édition (focus)' },
    ],
  },
  {
    title: 'Interactions souris',
    shortcuts: [
      { keys: ['Glisser'], description: 'Déplacer barre (move)' },
      { keys: ['Poignée gauche'], description: 'Redimensionner début' },
      { keys: ['Poignée droite'], description: 'Redimensionner fin' },
      { keys: ['Clic droit'], description: 'Marqueur début/fin projet' },
      { keys: ['Clic sur barre'], description: 'Placer marqueur (mode actif)' },
    ],
  },
];

const formatKeys = (keys: string[]): string => {
  return keys.map(k => {
    if (k === ' ') return 'Espace';
    if (k === '←') return '←';
    if (k === '→') return '→';
    if (k === '↑') return '↑';
    if (k === '↓') return '↓';
    return k.toUpperCase();
  }).join(' + ');
};

export const ShortcutsHelpModal = ({ isOpen, onClose }: ShortcutsHelpModalProps) => {
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-xl shadow-xl overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50 sticky top-0 z-10">
          <h2 id="shortcuts-title" className="text-xl font-bold text-gray-900">
            Raccourcis clavier
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            aria-label="Fermer"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-white sticky top-[60px] z-10 overflow-x-auto" role="tablist">
          {SHORTCUTS_CATEGORIES.map((category, index) => (
            <button
              key={index}
              onClick={() => setActiveTab(index)}
              role="tab"
              aria-selected={activeTab === index}
              aria-controls={`panel-${index}`}
              id={`tab-${index}`}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === index
                  ? 'text-primary border-primary bg-primary/5'
                  : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              {category.title}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
            <div className="space-y-4">
              {SHORTCUTS_CATEGORIES[activeTab].shortcuts.map((shortcut, i) => (
                <div key={i} className="flex items-center gap-4 py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <kbd className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 border border-gray-200 rounded text-sm font-mono text-gray-700 min-w-[120px] justify-center">
                    {formatKeys(shortcut.keys)}
                  </kbd>
                  <span className="text-gray-700 text-sm">{shortcut.description}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          <p className="text-xs text-gray-500 text-center">
            Astuce : Utilisez <kbd className="px-1.5 py-0.5 bg-gray-200 rounded text-xs font-mono">?</kbd> pour rouvrir cette aide
          </p>
        </div>
      </div>
    </div>
  );
};