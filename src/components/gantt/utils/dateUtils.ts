import type { Task, TaskLayer, LayerType } from '../types';

/**
 * Convertit une valeur (string ou Date) en objet Date valide.
 * Gère les cas où la date est une chaîne ISO ou déjà un objet Date.
 */
export function toDate(value: unknown): Date {
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? new Date() : value;
  }
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  if (typeof value === 'number') {
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  return new Date();
}

/**
 * Normalise un calque importé (string → Date, valeurs par défaut).
 */
export function normalizeLayer(l: unknown): TaskLayer {
  const layer = l as Record<string, unknown>;
  return {
    id: typeof layer.id === 'string' ? layer.id : `layer-${Date.now()}`,
    type: (typeof layer.type === 'string' ? layer.type : 'theoretique') as LayerType,
    startDate: toDate(layer.startDate),
    endDate: toDate(layer.endDate),
    hourly: layer.hourly === true ? true : undefined,
    progress: typeof layer.progress === 'number' ? layer.progress : 0,
    color: typeof layer.color === 'string' ? layer.color : undefined,
    notes: typeof layer.notes === 'string' ? layer.notes : '',
    dependencies: Array.isArray(layer.dependencies) ? layer.dependencies : [],
    customLabel: typeof layer.customLabel === 'string' ? layer.customLabel : undefined,
    warningStartDate: layer.warningStartDate ? toDate(layer.warningStartDate) : undefined,
    warningEndDate: layer.warningEndDate ? toDate(layer.warningEndDate) : undefined,
    warningNote: typeof layer.warningNote === 'string' ? layer.warningNote : undefined,
    supersedesLayerId:
      typeof layer.supersedesLayerId === 'string' ? layer.supersedesLayerId : undefined,
  };
}

/**
 * Normalise une tâche importée (string → Date, valeurs par défaut).
 * ✅ CORRECTION : Préserve les champs parentId, subtaskCollapsed et color
 */
export function normalizeTask(t: unknown): Task {
  const task = t as Record<string, unknown>;
  return {
    id: typeof task.id === 'string' ? task.id : `task-${Date.now()}`,
    name: typeof task.name === 'string' ? task.name : 'Nouvelle tâche',
    projectId: typeof task.projectId === 'string' ? task.projectId : undefined,
    layers: Array.isArray(task.layers)
      ? task.layers.map(normalizeLayer)
      : [
          {
            id: `layer-${Date.now()}`,
            type: 'theoretique',
            startDate: new Date(),
            endDate: new Date(),
          },
        ],
    // ✅ CHAMPS CRITIQUES À PRÉSERVER (sous-tâches)
    parentId: typeof task.parentId === 'string' ? task.parentId : undefined,
    subtaskCollapsed: typeof task.subtaskCollapsed === 'boolean' ? task.subtaskCollapsed : false,
    color: typeof task.color === 'string' ? task.color : undefined,
  };
}

/**
 * Normalise un tableau de tâches importées.
 * Utilisé lors du chargement d'un fichier JSON pour garantir
 * la cohérence des données.
 */
export function normalizeTasks(tasks: unknown[]): Task[] {
  if (!Array.isArray(tasks)) return [];
  return tasks.map(normalizeTask);
}

/**
 * Formate une date en chaîne lisible (dd/MM/yyyy).
 */
export function formatDateShort(date: Date): string {
  const d = toDate(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formate une date en chaîne ISO (yyyy-MM-dd).
 */
export function formatDateISO(date: Date): string {
  const d = toDate(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${year}-${month}-${day}`;
}

/**
 * Compare deux dates (ignore l'heure).
 */
export function isSameDay(a: Date, b: Date): boolean {
  const da = toDate(a);
  const db = toDate(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

/**
 * Calcule le nombre de jours entre deux dates (différence, non inclusif).
 * Ex: lundi à vendredi = 4 jours.
 */
export function daysBetween(start: Date, end: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  const s = toDate(start).setHours(0, 0, 0, 0);
  const e = toDate(end).setHours(0, 0, 0, 0);
  return Math.round((e - s) / msPerDay);
}

/**
 * Ajoute un nombre de jours à une date.
 */
export function addDaysToDate(date: Date, days: number): Date {
  const d = toDate(date);
  const result = new Date(d);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Vérifie si une date est dans le week-end.
 */
export function isWeekend(date: Date): boolean {
  const d = toDate(date);
  const day = d.getDay();
  return day === 0 || day === 6;
}

/**
 * Vérifie si une date est aujourd'hui.
 */
export function isToday(date: Date): boolean {
  return isSameDay(date, new Date());
}

/**
 * Calcule le nombre de jours ouvrés entre deux dates (inclusif).
 * Si weekendEnabled est true, compte tous les jours calendaires.
 * Si weekendEnabled est false, exclut les samedis et dimanches.
 */
export function workingDaysBetween(start: Date, end: Date, weekendEnabled: boolean): number {
  if (weekendEnabled) {
    return daysBetween(start, end) + 1; // Inclusif : lundi à dimanche = 7 jours
  }
  const s = toDate(start);
  const e = toDate(end);
  s.setHours(0, 0, 0, 0);
  e.setHours(0, 0, 0, 0);

  let count = 0;
  const current = new Date(s);
  while (current <= e) {
    if (!isWeekend(current)) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}
