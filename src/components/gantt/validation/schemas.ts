import { z } from 'zod';
import type { Task as AppTask, Project as AppProject, TaskLayer as AppTaskLayer } from '../types';

// ============================================
// Base Types
// ============================================

export const LayerTypeSchema = z.enum(['theoretique', 'reel']);
export type LayerType = z.infer<typeof LayerTypeSchema>;

export const DependencyTypeSchema = z.enum(['FS', 'SS', 'FF', 'SF']);
export type DependencyType = z.infer<typeof DependencyTypeSchema>;

export const DependencySchema = z.object({
  targetLayerId: z.string().min(1),
  type: DependencyTypeSchema,
  offset: z.number().int().default(0),
});
export type Dependency = z.infer<typeof DependencySchema>;

export const TaskLayerSchema = z.object({
  id: z.string().min(1),
  type: LayerTypeSchema,
  startDate: z.string().datetime({ offset: true }), // ISO string with timezone
  endDate: z.string().datetime({ offset: true }),
  hourly: z.boolean().optional(),
  progress: z.number().min(0).max(100).default(0),
  color: z.string().optional(),
  notes: z.string().default(''),
  dependencies: z.array(DependencySchema).default([]),
  customLabel: z.string().optional(),
  warningStartDate: z.string().datetime({ offset: true }).optional(),
  warningEndDate: z.string().datetime({ offset: true }).optional(),
  warningNote: z.string().optional(),
  resources: z.array(z.string()).default([]), // ✅ NOUVEAU : Ressources assignées
  supersedesLayerId: z.string().min(1).optional(),
});
export type TaskLayer = z.infer<typeof TaskLayerSchema>;

export const TaskSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200),
  projectId: z.string().optional(),
  layers: z.array(TaskLayerSchema).min(0),
  color: z.string().optional(),
  parentId: z.string().optional(),
  subtaskCollapsed: z.boolean().default(false),
});
export type Task = z.infer<typeof TaskSchema>;

export const ProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200),
  collapsed: z.boolean().default(false),
  // Legacy fields (for migration)
  startLayerId: z.string().optional(),
  finishLayerId: z.string().optional(),
  // New array fields
  startLayerIds: z.array(z.string()).default([]),
  finishLayerIds: z.array(z.string()).default([]),
});
export type Project = z.infer<typeof ProjectSchema>;

// ============================================
// Import/Export Types
// ============================================

export const GanttExportSchema = z.object({
  version: z.string().default('2.0'),
  title: z.string().default(''),
  tasks: z.array(TaskSchema),
  projects: z.array(ProjectSchema),
  notes: z.string().default(''),
  safetyMarginEnabled: z.boolean().default(false),
  savedAt: z.string().datetime({ offset: true }),
  stats: z
    .object({
      totalTasks: z.number().int().nonnegative(),
      totalSubtasks: z.number().int().nonnegative(),
      totalDependencies: z.number().int().nonnegative(),
      totalMarkers: z.number().int().nonnegative(),
    })
    .optional(),
});
export type GanttExport = z.infer<typeof GanttExportSchema>;

// Legacy v1 schema (for migration)
export const LegacyTaskLayerSchema = z.object({
  id: z.string().min(1),
  type: LayerTypeSchema,
  startDate: z.union([z.string(), z.number(), z.date()]),
  endDate: z.union([z.string(), z.number(), z.date()]),
  hourly: z.boolean().optional(),
  progress: z.number().min(0).max(100).optional(),
  color: z.string().optional(),
  notes: z.string().optional(),
  dependencies: z.array(DependencySchema).optional(),
  customLabel: z.string().optional(),
  warningStartDate: z.union([z.string(), z.number(), z.date()]).optional(),
  warningEndDate: z.union([z.string(), z.number(), z.date()]).optional(),
  warningNote: z.string().optional(),
  resources: z.array(z.string()).optional(), // ✅ NOUVEAU : Ressources assignées
  supersedesLayerId: z.string().min(1).optional(),
});

export const LegacyTaskSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200),
  projectId: z.string().optional(),
  layers: z.array(LegacyTaskLayerSchema).min(0),
  color: z.string().optional(),
  parentId: z.string().optional(),
  subtaskCollapsed: z.boolean().optional(),
});

export const LegacyProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200),
  collapsed: z.boolean().default(false),
  startLayerId: z.string().optional(),
  finishLayerId: z.string().optional(),
  startLayerIds: z.array(z.string()).optional(),
  finishLayerIds: z.array(z.string()).optional(),
});

export const LegacyGanttExportSchema = z.object({
  version: z.string().optional(),
  title: z.string().optional(),
  tasks: z.array(LegacyTaskSchema),
  projects: z.array(LegacyProjectSchema),
  notes: z.string().optional(),
  safetyMarginEnabled: z.boolean().optional(),
  savedAt: z.string().optional(),
  stats: z
    .object({
      totalTasks: z.number().int().nonnegative(),
      totalSubtasks: z.number().int().nonnegative(),
      totalDependencies: z.number().int().nonnegative(),
      totalMarkers: z.number().int().nonnegative(),
    })
    .optional(),
});
export type LegacyGanttExport = z.infer<typeof LegacyGanttExportSchema>;

// ============================================
// Validation Helpers
// ============================================

export const parseISODate = (value: unknown): Date => {
  if (value instanceof Date) return value;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (isNaN(parsed.getTime())) throw new Error(`Invalid date string: ${value}`);
    return parsed;
  }
  if (typeof value === 'number') {
    const parsed = new Date(value);
    if (isNaN(parsed.getTime())) throw new Error(`Invalid timestamp: ${value}`);
    return parsed;
  }
  throw new Error(`Cannot parse date from: ${typeof value}`);
};

export const normalizeLayer = (layer: z.infer<typeof LegacyTaskLayerSchema>): AppTaskLayer => {
  return {
    id: layer.id,
    type: layer.type,
    startDate: parseISODate(layer.startDate),
    endDate: parseISODate(layer.endDate),
    hourly: (layer as any).hourly ?? false,
    progress: layer.progress ?? 0,
    color: layer.color,
    notes: layer.notes ?? '',
    dependencies: layer.dependencies ?? [],
    customLabel: layer.customLabel,
    warningStartDate: layer.warningStartDate ? parseISODate(layer.warningStartDate) : undefined,
    warningEndDate: layer.warningEndDate ? parseISODate(layer.warningEndDate) : undefined,
    warningNote: layer.warningNote,
    resources: layer.resources ?? [],
    supersedesLayerId: layer.supersedesLayerId,
  } as AppTaskLayer;
};

export const normalizeTask = (task: z.infer<typeof LegacyTaskSchema>): AppTask => {
  return {
    id: task.id,
    name: task.name,
    projectId: task.projectId,
    layers: task.layers.map(normalizeLayer),
    color: task.color,
    parentId: task.parentId,
    subtaskCollapsed: task.subtaskCollapsed ?? false,
  } as AppTask;
};

export const normalizeProject = (project: z.infer<typeof LegacyProjectSchema>): Project => ({
  id: project.id,
  name: project.name,
  collapsed: project.collapsed,
  // Migrate legacy single IDs to arrays
  startLayerId: project.startLayerId,
  finishLayerId: project.finishLayerId,
  startLayerIds: [
    ...new Set(
      [project.startLayerId, ...(project.startLayerIds ?? [])].filter((id): id is string => !!id)
    ),
  ],
  finishLayerIds: [
    ...new Set(
      [project.finishLayerId, ...(project.finishLayerIds ?? [])].filter((id): id is string => !!id)
    ),
  ],
});

// App-normalized types - use the app's Task and Project types directly

export interface NormalizedGanttExport {
  version: string;
  title: string;
  tasks: AppTask[];
  projects: AppProject[];
  notes: string;
  safetyMarginEnabled: boolean;
  savedAt: string;
  stats?: {
    totalTasks: number;
    totalSubtasks: number;
    totalDependencies: number;
    totalMarkers: number;
  };
}

export const migrateLegacyExport = (legacy: LegacyGanttExport): NormalizedGanttExport => ({
  version: '2.0',
  title: legacy.title ?? '',
  tasks: legacy.tasks.map((t): AppTask => normalizeTask(t)),
  projects: legacy.projects.map((p): AppProject => normalizeProject(p)),
  notes: legacy.notes ?? '',
  safetyMarginEnabled: legacy.safetyMarginEnabled ?? false,
  savedAt: legacy.savedAt ? parseISODate(legacy.savedAt).toISOString() : new Date().toISOString(),
  stats: legacy.stats,
});

// ============================================
// Validation Functions
// ============================================

// Convert export format (ISO strings) to app format (Date objects)
const exportToNormalized = (exportData: GanttExport): NormalizedGanttExport => {
  const normalizedTasks: AppTask[] = exportData.tasks.map((task): AppTask => ({
    ...task,
    layers: task.layers.map((layer): AppTaskLayer => ({
      ...layer,
      startDate: new Date(layer.startDate),
      endDate: new Date(layer.endDate),
      warningStartDate: layer.warningStartDate ? new Date(layer.warningStartDate) : undefined,
      warningEndDate: layer.warningEndDate ? new Date(layer.warningEndDate) : undefined,
    })),
  }));
  return {
    version: exportData.version,
    title: exportData.title,
    tasks: normalizedTasks,
    projects: exportData.projects,
    notes: exportData.notes,
    safetyMarginEnabled: exportData.safetyMarginEnabled,
    savedAt: exportData.savedAt,
    stats: exportData.stats,
  };
};

export const validateGanttExport = (
  data: unknown
): { success: true; data: GanttExport } | { success: false; errors: z.ZodError } => {
  const result = GanttExportSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, errors: result.error };
};

export const validateAndMigrateImport = (
  data: unknown
): { success: true; data: NormalizedGanttExport } | { success: false; errors: string[] } => {
  // Try current schema first
  const currentResult = GanttExportSchema.safeParse(data);
  if (currentResult.success) {
    return { success: true, data: exportToNormalized(currentResult.data) };
  }

  // Try legacy schema
  const legacyResult = LegacyGanttExportSchema.safeParse(data);
  if (legacyResult.success) {
    const migrated = migrateLegacyExport(legacyResult.data);
    return { success: true, data: migrated };
  }

  // Both failed - collect all errors
  const errors: string[] = [];
  currentResult.error.issues.forEach(e => {
    errors.push(`${e.path.join('.')}: ${e.message}`);
  });
  legacyResult.error.issues.forEach(e => {
    errors.push(`(legacy) ${e.path.join('.')}: ${e.message}`);
  });

  return { success: false, errors };
};

// ============================================
// Storage Quota Helpers
// ============================================

export const STORAGE_KEYS = {
  TASKS: 'gantt-tasks',
  PROJECTS: 'gantt-projects',
  TITLE: 'gantt-title',
  NOTES: 'gantt-notes',
  SAFETY_MARGIN: 'gantt-safety-margin-enabled',
} as const;

export const estimateStorageSize = (tasks: Task[], projects: Project[]): number => {
  const tasksJson = JSON.stringify(tasks);
  const projectsJson = JSON.stringify(projects);
  return new Blob([tasksJson, projectsJson]).size;
};

export const checkStorageQuota = async (estimatedSize: number): Promise<boolean> => {
  if (!navigator.storage || !navigator.storage.estimate) {
    return true; // Cannot check, assume OK
  }
  try {
    const estimate = await navigator.storage.estimate();
    if (estimate.quota && estimate.usage !== undefined) {
      const available = estimate.quota - estimate.usage;
      return available > estimatedSize * 2; // 2x safety margin
    }
  } catch {
    // Ignore errors, assume OK
  }
  return true;
};
