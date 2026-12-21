import { useState, useEffect, useRef } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

const STEPS = [
  {
    id: 'welcome',
    title: 'Bienvenue dans Gantt React !',
    description: 'Cet assistant rapide vous guidera à travers les fonctionnalités principales en 3 étapes.',
    illustration: (
      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
        <path d="M8 14h8" />
        <path d="M8 18h5" />
      </svg>
    ),
  },
  {
    id: 'project',
    title: 'Créez votre projet',
    description: 'Cliquez sur "Cliquez pour nommer votre projet..." pour donner un nom à votre projet. Vous pouvez aussi ajouter des notes via le bouton "i".',
    illustration: (
      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary">
        <path d="M15 3h6v6" />
        <path d="M17 21v-6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="16" y2="17" />
        <line x1="10" y1="9" x2="10" y2="9.01" />
      </svg>
    ),
    highlightSelector: '[title="Cliquez pour nommer votre projet"]',
  },
  {
    id: 'tasks',
    title: 'Ajoutez tâches et sous-tâches',
    description: (
      <>
        <p className="mb-2">Utilisez le bouton <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono border border-gray-300">+</kbd> sur un projet pour ajouter une tâche.</p>
        <p className="mb-2">Sur une tâche, cliquez sur <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono border border-gray-300">S</kbd> <span className="text-xs text-gray-500">(Marge de sécurité)</span> pour ajouter une sous-tâche.</p>
        <p>Double-cliquez sur une barre pour l\'éditer.</p>
      </>
    ),
    illustration: (
      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="12" y1="4" x2="12" y2="22" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <path d="M7 8h10" />
        <path d="M7 16h6" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
    highlightSelector: 'button[title="Ajouter une tâche à ce projet"]',
    fallbackHint: 'Aucun projet encore ? Créez-en un à l\'étape précédente, puis le bouton "+" apparaîtra sur la ligne du projet.',
  },
  {
    id: 'interactions',
    title: 'Naviguez et personnalisez',
    description: (
      <>
        <p className="mb-2">• Glissez les barres pour déplacer les dates</p>
        <p className="mb-2">• Tirez les poignées (côtés) pour redimensionner</p>
        <p className="mb-2">• Clic droit sur une barre → "Marqueur" pour définir début/fin de projet</p>
        <p className="mb-2">• Bouton <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono border border-gray-300">S</kbd> <span className="text-xs text-gray-500">Marge de sécurité</span></p>
        <p className="mb-2">• Bouton <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono border border-gray-300">🕐</kbd> <span className="text-xs text-gray-500">Tri chronologique</span></p>
        <p className="mb-2">• Bouton <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono border border-gray-300">↔️</kbd> <span className="text-xs text-gray-500">Plier / Déplier</span></p>
        <p>• <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono border border-gray-300">Ctrl+Z</kbd> / <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono border border-gray-300">Ctrl+Y</kbd> pour annuler/refaire</p>
      </>
    ),
    illustration: (
      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <path d="M7 12h10" strokeWidth="3" stroke="#22c55e" />
        <path d="M12 8v8" strokeWidth="3" stroke="#f97316" />
        <circle cx="9" cy="12" r="1.5" fill="#3b82f6" />
        <circle cx="15" cy="12" r="1.5" fill="#ef4444" />
      </svg>
    ),
  },
];

export const OnboardingModal = ({ isOpen, onClose, onComplete }: OnboardingModalProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useLocalStorage<boolean>('gantt-onboarding-completed', false);
  const [showFallbackHint, setShowFallbackHint] = useState(false);
  const [dismissPermanently, setDismissPermanently] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
      setShowFallbackHint(false);
      // Store previously focused element for focus restoration
      prevFocusRef.current = document.activeElement as HTMLElement;
      // Focus trap: focus first focusable element in modal
      setTimeout(() => {
        const focusable = modalRef.current?.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        focusable?.focus();
      }, 0);
    } else if (prevFocusRef.current) {
      // Restore focus to previously focused element
      prevFocusRef.current.focus();
      prevFocusRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const step = STEPS[currentStep];
  const isLastStep = currentStep === STEPS.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      if (dismissPermanently) setHasSeenOnboarding(true);
      onComplete();
      onClose();
    } else {
      setCurrentStep(prev => prev + 1);
      setShowFallbackHint(false);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      setShowFallbackHint(false);
    }
  };

  const handleSkip = () => {
    setHasSeenOnboarding(true);
    onClose();
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      // Don't intercept if typing in input
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          handleSkip();
          break;
        case 'ArrowRight':
        case 'Enter':
          if (!isLastStep) {
            e.preventDefault();
            handleNext();
          }
          break;
        case 'ArrowLeft':
          if (currentStep > 0) {
            e.preventDefault();
            handlePrev();
          }
          break;
        case 'Tab':
          // Focus trap within modal
          const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          );
          if (focusable && focusable.length > 0) {
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStep, isLastStep, handleNext, handlePrev, handleSkip]);

  // Highlight target element with fallback hint for race conditions
  useEffect(() => {
    if (!step.highlightSelector) {
      setShowFallbackHint(false);
      return;
    }

    let fallbackTimer: ReturnType<typeof setTimeout>;
    let retryCount = 0;
    const maxRetries = 10; // 5 seconds max

    const tryHighlight = () => {
      const target = document.querySelector(step.highlightSelector!);
      if (target) {
        target.classList.add('onboarding-highlight');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setShowFallbackHint(false);
        return true;
      }
      return false;
    };

    // Initial attempt
    if (!tryHighlight()) {
      // Retry every 500ms
      const retryInterval = setInterval(() => {
        retryCount++;
        if (tryHighlight() || retryCount >= maxRetries) {
          clearInterval(retryInterval);
          if (retryCount >= maxRetries && step.fallbackHint) {
            setShowFallbackHint(true);
          }
        }
      }, 500);

      // Fallback timer as backup
      fallbackTimer = setTimeout(() => {
        if (step.fallbackHint) setShowFallbackHint(true);
      }, 3000);

      return () => {
        clearInterval(retryInterval);
        clearTimeout(fallbackTimer);
        const target = document.querySelector(step.highlightSelector!);
        if (target) target.classList.remove('onboarding-highlight');
      };
    }

    return () => {
      const target = document.querySelector(step.highlightSelector!);
      if (target) target.classList.remove('onboarding-highlight');
    };
  }, [currentStep, step.highlightSelector, step.fallbackHint]);

  // Backdrop click should NOT dismiss - only close button/skip/keys
  const handleBackdropClick = () => {
    // Intentionally no-op - prevent accidental dismissal
    // User must use explicit actions: Suivant, Précédent, Ignorer, Esc
  };

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-end md:items-center md:justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      aria-describedby="onboarding-description"
    >
      <div
        ref={modalRef}
        className="relative w-full max-w-md bg-white shadow-xl overflow-hidden md:rounded-xl rounded-t-2xl md:rounded-t-xl animate-slide-up-from-bottom"
        onClick={e => e.stopPropagation()}
      >
        {/* Bottom-sheet handle (mobile only) */}
        <div className="bottom-sheet-handle md:hidden" aria-hidden="true" />
        {/* Progress indicator */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-1" role="progressbar" aria-valuenow={currentStep + 1} aria-valuemin={1} aria-valuemax={STEPS.length}>
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`w-8 h-2 rounded transition-colors ${
                  i <= currentStep ? 'bg-primary' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
          {/* Desktop: Skip button | Mobile: handled in footer */}
          <button
            onClick={handleSkip}
            className="hidden md:block text-gray-500 hover:text-gray-700 text-sm font-medium px-2 py-1"
            aria-label="Ignorer le guide"
          >
            Ignorer
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-primary">
              {step.illustration}
            </div>
            <h2 id="onboarding-title" className="text-2xl font-bold text-gray-900 mb-2">
              {step.title}
            </h2>
            <div id="onboarding-description" className="text-gray-600 leading-relaxed text-left w-full max-w-xs">
              {step.description}
            </div>
            {/* Fallback hint when highlight target not found */}
            {showFallbackHint && step.fallbackHint && (
              <div className="mt-4 p-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg text-left" role="status" aria-live="polite">
                <span className="font-medium">Astuce :</span> {' '}
                {step.fallbackHint}
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <button
              onClick={handlePrev}
              disabled={currentStep === 0}
              className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Étape précédente"
            >
              Précédent
            </button>
            <button
              onClick={handleNext}
              className="px-6 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {isLastStep ? 'Commencer' : 'Suivant'}
            </button>
          </div>
        </div>

        {/* Mobile footer with dismiss checkbox and skip */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 md:hidden">
          <label className="flex items-center gap-2 text-sm text-gray-700 mb-3 cursor-pointer">
            <input
              type="checkbox"
              checked={dismissPermanently}
              onChange={e => setDismissPermanently(e.target.checked)}
              className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary focus:ring-2"
              aria-label="Ne plus afficher ce guide"
            />
            <span>Ne plus afficher</span>
          </label>
          <button
            onClick={handleSkip}
            className="w-full py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Ignorer le guide
          </button>
        </div>

        {/* Desktop footer with dismiss checkbox */}
        <div className="hidden md:block px-6 py-3 bg-gray-50 border-t border-gray-100">
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={dismissPermanently}
              onChange={e => setDismissPermanently(e.target.checked)}
              className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary focus:ring-2"
              aria-label="Ne plus afficher ce guide"
            />
            <span>Ne plus afficher ce guide</span>
          </label>
        </div>
      </div>
    </div>
  );
};