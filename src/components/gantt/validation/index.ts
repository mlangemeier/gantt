import type { Task, Project, TaskLayer } from '../types';
import {
  validateAndMigrateImport,
  validateGanttExport,
  type GanttExport,
  type NormalizedGanttExport,
  STORAGE_KEYS,
  estimateStorageSize,
  checkStorageQuota,
} from './schemas';

export interface ImportResult {
  success: boolean;
  data?: NormalizedGanttExport;
  errors?: string[];
  warnings?: string[];
}

export interface ExportData {
  version: string;
  title: string;
  tasks: Task[];
  projects: Project[];
  notes: string;
  safetyMarginEnabled: boolean;
  savedAt: string;
  stats: {
    totalTasks: number;
    totalSubtasks: number;
    totalDependencies: number;
    totalMarkers: number;
  };
}

/**
 * Convert app Task (with Date objects) to export Task (with ISO strings)
 */
const taskToExport = (task: Task): GanttExport['tasks'][0] => ({
  id: task.id,
  name: task.name,
  projectId: task.projectId,
  layers: task.layers.map(layerToExport),
  color: task.color,
  parentId: task.parentId,
  subtaskCollapsed: task.subtaskCollapsed ?? false,
});

const layerToExport = (layer: TaskLayer): GanttExport['tasks'][0]['layers'][0] => ({
  id: layer.id,
  type: layer.type,
  startDate: layer.startDate.toISOString(),
  endDate: layer.endDate.toISOString(),
  hourly: layer.hourly,
  progress: layer.progress ?? 0,
  color: layer.color,
  notes: layer.notes ?? '',
  dependencies: (layer.dependencies ?? []).filter(dependency => dependency.targetLayerId.length > 0),
  customLabel: layer.customLabel,
  warningStartDate: layer.warningStartDate?.toISOString(),
  warningEndDate: layer.warningEndDate?.toISOString(),
  warningNote: layer.warningNote,
  resources: layer.resources ?? [],
  supersedesLayerId: layer.supersedesLayerId,
});

const projectToExport = (project: Project): GanttExport['projects'][0] => ({
  id: project.id,
  name: project.name,
  collapsed: project.collapsed,
  startLayerId: project.startLayerId,
  finishLayerId: project.finishLayerId,
  startLayerIds: project.startLayerIds ?? [],
  finishLayerIds: project.finishLayerIds ?? [],
});

/**
 * Validate and import a Gantt project from JSON
 */
export const importProject = async (jsonString: string): Promise<ImportResult> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch (e) {
    return {
      success: false,
      errors: ['JSON invalide : ' + (e instanceof Error ? e.message : 'Erreur de parsing')],
    };
  }

  const result = validateAndMigrateImport(parsed);
  if (!result.success) {
    return {
      success: false,
      errors: result.errors,
    };
  }

  const warnings: string[] = [];
  if (result.data.version !== '2.0') {
    warnings.push(`Version migrée de ${result.data.version || 'inconnue'} vers 2.0`);
  }

  // Check for data integrity
  const taskIds = new Set<string>();
  const duplicateTasks = result.data.tasks.filter(t => {
    if (taskIds.has(t.id)) return true;
    taskIds.add(t.id);
    return false;
  });
  if (duplicateTasks.length > 0) {
    warnings.push(`${duplicateTasks.length} tâche(s) avec ID dupliqué détectée(s)`);
  }

  const projectIds = new Set(result.data.projects.map(p => p.id));
  const orphanTasks = result.data.tasks.filter(t => t.projectId && !projectIds.has(t.projectId));
  if (orphanTasks.length > 0) {
    warnings.push(`${orphanTasks.length} tâche(s) orpheline(s) (projet manquant)`);
  }

  // Validate dependencies reference existing layers
  const allLayerIds = new Set(result.data.tasks.flatMap(t => t.layers.map(l => l.id)));
  let invalidDeps = 0;
  result.data.tasks.forEach(task => {
    task.layers.forEach(layer => {
      layer.dependencies?.forEach(dep => {
        if (!allLayerIds.has(dep.targetLayerId)) {
          invalidDeps++;
        }
      });
    });
  });
  if (invalidDeps > 0) {
    warnings.push(`${invalidDeps} dépendance(s) invalide(s) (calque cible introuvable)`);
  }

  return {
    success: true,
    data: result.data,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
};

/**
 * Export current project to JSON string
 */
export const exportProject = (data: ExportData): string => {
  const exportData: GanttExport = {
    version: '2.0',
    title: data.title,
    tasks: data.tasks.map(taskToExport),
    projects: data.projects.map(projectToExport),
    notes: data.notes,
    safetyMarginEnabled: data.safetyMarginEnabled,
    savedAt: data.savedAt,
    stats: data.stats,
  };

  const validation = validateGanttExport(exportData);
  if (!validation.success) {
    throw new Error(
      "Données d'export invalides : " +
        validation.errors.issues
          .map(issue => `${issue.path.join('.')}: ${issue.message}`)
          .join(', ')
    );
  }

  return JSON.stringify(exportData, null, 2);
};

/**
 * Save to localStorage with quota checking
 */
export const saveToLocalStorage = async (
  key: string,
  value: unknown
): Promise<{ success: boolean; error?: string }> => {
  try {
    const jsonString = JSON.stringify(value);
    const estimatedSize = new Blob([jsonString]).size;

    // Check quota before writing
    const hasQuota = await checkStorageQuota(estimatedSize);
    if (!hasQuota) {
      return { success: false, error: 'Espace de stockage insuffisant' };
    }

    localStorage.setItem(key, jsonString);
    return { success: true };
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      return { success: false, error: 'Quota de stockage dépassé' };
    }
    return { success: false, error: e instanceof Error ? e.message : 'Erreur inconnue' };
  }
};

/**
 * Load from localStorage with validation
 */
export const loadFromLocalStorage = <T>(
  key: string,
  validator: (data: unknown) => { success: true; data: T } | { success: false; errors: string[] }
): { success: boolean; data?: T; error?: string } => {
  try {
    const item = localStorage.getItem(key);
    if (!item) return { success: true, data: undefined };

    const parsed = JSON.parse(item);
    const result = validator(parsed);
    if (!result.success) {
      return { success: false, error: result.errors.join(', ') };
    }
    return { success: true, data: result.data };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Erreur de lecture' };
  }
};

/**
 * Clear all Gantt localStorage keys
 */
export const clearAllStorage = (): void => {
  Object.values(STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key);
  });
};

/**
 * Get storage usage info
 */
export const getStorageInfo = async (
  tasks: Task[],
  projects: Project[]
): Promise<{
  used: number;
  estimated: number;
  quota?: number;
  available?: number;
}> => {
  // Convert to export format for size estimation
  const exportTasks = tasks.map(taskToExport);
  const exportProjects = projects.map(projectToExport);
  const estimated = estimateStorageSize(exportTasks, exportProjects);

  if (!navigator.storage || !navigator.storage.estimate) {
    return { used: estimated, estimated };
  }

  try {
    const estimate = await navigator.storage.estimate();
    return {
      used: estimate.usage ?? estimated,
      estimated,
      quota: estimate.quota,
      available:
        estimate.quota && estimate.usage !== undefined
          ? estimate.quota - estimate.usage
          : undefined,
    };
  } catch {
    return { used: estimated, estimated };
  }
};
