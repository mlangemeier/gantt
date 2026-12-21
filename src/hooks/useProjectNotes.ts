import { useState, useEffect } from 'react';

const STORAGE_KEY = 'gantt_project_notes';

export const useProjectNotes = () => {
  const [notes, setNotes] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ?? '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, notes);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des notes:', error);
    }
  }, [notes]);

  const saveNotes = (newNotes: string) => {
    setNotes(newNotes);
  };

  return { notes, saveNotes };
};
