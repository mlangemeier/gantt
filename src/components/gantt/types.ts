export type LayerType = 'theoretique' | 'reel';

export type DependencyType = 'FS' | 'SS' | 'FF' | 'SF';

export interface Dependency {
  targetLayerId: string;
  type: DependencyType;
  offset: number;
}

export interface TaskLayer {
  id: string;
  type: LayerType;
  startDate: Date;
  endDate: Date;
  hourly?: boolean;
  progress?: number;
  color?: string;
  notes?: string;
  dependencies?: Dependency[];
  customLabel?: string;
  warningStartDate?: Date;
  warningEndDate?: Date;
  warningNote?: string;
  resources?: string[]; // ✅ NOUVEAU : Liste des ressources (Nom Prénom) assignées au calque
  supersedesLayerId?: string;
  /** Calque planifié mais non effectué (non utile) → barre N.A. rouge 0 % sous le théorique */
  notUseful?: boolean;
}

export interface Task {
  id: string;
  name: string;
  projectId?: string;
  layers: TaskLayer[];
  color?: string;
  // ✅ NOUVEAU : Sous-tâches
  parentId?: string; // ID de la tâche parent (undefined = tâche racine)
  subtaskCollapsed?: boolean; // État plié/déplié des sous-tâches
}

export interface Project {
  id: string;
  name: string;
  collapsed: boolean;
  startLayerId?: string; // ✅ ID du calque marquant le début du projet
  finishLayerId?: string; // ✅ ID du calque marquant la fin du projet
  startLayerIds?: string[];
  finishLayerIds?: string[];
}

export interface DragState {
  taskId: string;
  layerId: string;
  layerType: LayerType;
  mode: 'move' | 'start' | 'end';
  originX: number;
  origStart: Date;
  origEnd: Date;
}
