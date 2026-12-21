import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import type { Project, Task } from '../types';

interface UseGanttProjectsProps {
  projects: Project[];
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
  onProjectsChange: (projects: Project[]) => void;
}

export interface UseGanttProjectsReturn {
  editingProjectId: string | null;
  setEditingProjectId: (id: string | null) => void;
  tempProjectName: string;
  setTempProjectName: (name: string) => void;
  hiddenProjectOptions: Set<string>;
  handleProjectNameClick: (project: Project) => void;
  handleProjectNameSave: (projectId: string) => void;
  handleProjectNameKeyDown: (e: React.KeyboardEvent, projectId: string) => void;
  toggleProjectCollapse: (projectId: string) => void;
  setAllProjectsCollapsed: (collapsed: boolean) => void;
  toggleProjectOptions: (projectId: string) => void;
  handleAddProject: () => void;
  handleDeleteProject: (projectId: string) => void;
  handleMoveProjectUp: (projectId: string) => void;
  handleMoveProjectDown: (projectId: string) => void;
}

export const useGanttProjects = ({
  projects,
  tasks,
  onTasksChange,
  onProjectsChange,
}: UseGanttProjectsProps) => {
  // States pour l'édition du nom du projet
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [tempProjectName, setTempProjectName] = useState('');

  // State pour masquer/afficher les options des projets
  const [hiddenProjectOptions, setHiddenProjectOptions] = useState<Set<string>>(new Set());

  // Ref to always access latest projects (avoids stale closure in callbacks)
  const projectsRef = useRef(projects);
  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  // Ref for latest tasks
  const tasksRef = useRef(tasks);
  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const toggleProjectOptions = useCallback((projectId: string) => {
    setHiddenProjectOptions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  }, []);

  const handleProjectNameClick = useCallback((project: Project) => {
    setEditingProjectId(project.id);
    setTempProjectName(project.name);
  }, []);

  const handleProjectNameSave = useCallback((projectId: string) => {
    onProjectsChange(projectsRef.current.map(p => (p.id === projectId ? { ...p, name: tempProjectName } : p)));
    setEditingProjectId(null);
  }, [onProjectsChange, tempProjectName]);

  const handleProjectNameKeyDown = useCallback((e: React.KeyboardEvent, projectId: string) => {
    if (e.key === 'Enter') handleProjectNameSave(projectId);
    else if (e.key === 'Escape') setEditingProjectId(null);
  }, [handleProjectNameSave]);

  const toggleProjectCollapse = useCallback((projectId: string) => {
    onProjectsChange(
      projectsRef.current.map(p => (p.id === projectId ? { ...p, collapsed: !p.collapsed } : p))
    );
  }, [onProjectsChange]);

  const setAllProjectsCollapsed = useCallback((collapsed: boolean) => {
    onProjectsChange(projectsRef.current.map(p => (p.collapsed !== collapsed ? { ...p, collapsed } : p)));
  }, [onProjectsChange]);

  const handleAddProject = useCallback(() => {
    const newProject: Project = {
      id: `project-${Date.now()}`,
      name: 'Nouveau projet',
      collapsed: false,
    };
    onProjectsChange([...projectsRef.current, newProject]);
  }, [onProjectsChange]);

  const handleDeleteProject = useCallback((projectId: string) => {
    if (window.confirm('Supprimer ce projet et toutes ses tâches ?')) {
      onTasksChange(tasksRef.current.filter(task => task.projectId !== projectId));
      onProjectsChange(projectsRef.current.filter(p => p.id !== projectId));
    }
  }, [onProjectsChange, onTasksChange]);

  const handleMoveProjectUp = useCallback((projectId: string) => {
    const index = projectsRef.current.findIndex(p => p.id === projectId);
    if (index <= 0) return;
    const newProjects = [...projectsRef.current];
    [newProjects[index], newProjects[index - 1]] = [newProjects[index - 1], newProjects[index]];
    onProjectsChange(newProjects);
  }, [onProjectsChange]);

  const handleMoveProjectDown = useCallback((projectId: string) => {
    const index = projectsRef.current.findIndex(p => p.id === projectId);
    if (index === -1 || index >= projectsRef.current.length - 1) return;
    const newProjects = [...projectsRef.current];
    [newProjects[index], newProjects[index + 1]] = [newProjects[index + 1], newProjects[index]];
    onProjectsChange(newProjects);
  }, [onProjectsChange]);

  return useMemo(
    () => ({
      editingProjectId,
      setEditingProjectId,
      tempProjectName,
      setTempProjectName,
      hiddenProjectOptions,
      handleProjectNameClick,
      handleProjectNameSave,
      handleProjectNameKeyDown,
      toggleProjectCollapse,
      setAllProjectsCollapsed,
      toggleProjectOptions,
      handleAddProject,
      handleDeleteProject,
      handleMoveProjectUp,
      handleMoveProjectDown,
    }),
    [
      editingProjectId,
      setEditingProjectId,
      tempProjectName,
      setTempProjectName,
      hiddenProjectOptions,
      handleProjectNameClick,
      handleProjectNameSave,
      handleProjectNameKeyDown,
      toggleProjectCollapse,
      setAllProjectsCollapsed,
      toggleProjectOptions,
      handleAddProject,
      handleDeleteProject,
      handleMoveProjectUp,
      handleMoveProjectDown,
    ]
  );
};
