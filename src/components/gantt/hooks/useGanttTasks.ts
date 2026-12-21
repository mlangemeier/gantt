import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Task } from '../types';
import { getSubtaskSummary } from '../utils/subtaskUtils';

interface UseGanttTasksProps {
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
}

export interface UseGanttTasksReturn {
  editingTaskId: string | null;
  setEditingTaskId: (id: string | null) => void;
  tempTaskName: string;
  setTempTaskName: (name: string) => void;
  handleTaskNameClick: (task: Task) => void;
  handleTaskNameSave: (taskId: string) => void;
  handleTaskNameKeyDown: (event: KeyboardEvent, taskId: string) => void;
  handleAddTask: (projectId: string) => void;
  handleAddSubtask: (parentTaskId: string) => void;
  toggleSubtaskCollapse: (taskId: string) => void;
  handleDeleteTask: (taskId: string) => void;
  handleDeleteSubtask: (subtaskId: string) => void;
  handleMoveTaskUp: (taskId: string) => void;
  handleMoveTaskDown: (taskId: string) => void;
  handleMoveSubtaskUp: (subtaskId: string) => void;
  handleMoveSubtaskDown: (subtaskId: string) => void;
  propagateParentDates: (subtaskId: string, allTasks: Task[]) => Task[];
}

export const useGanttTasks = ({ tasks, onTasksChange }: UseGanttTasksProps) => {
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [tempTaskName, setTempTaskName] = useState('');

  const handleTaskNameClick = (task: Task) => {
    setEditingTaskId(task.id);
    setTempTaskName(task.name);
  };

  const handleTaskNameSave = (taskId: string) => {
    const name = tempTaskName.trim();
    if (name) {
      onTasksChange(tasks.map(task => (task.id === taskId ? { ...task, name } : task)));
    }
    setEditingTaskId(null);
  };

  const handleTaskNameKeyDown = (event: KeyboardEvent, taskId: string) => {
    if (event.key === 'Enter') handleTaskNameSave(taskId);
    else if (event.key === 'Escape') setEditingTaskId(null);
  };

  const handleAddTask = (projectId: string) => {
    const newTask: Task = {
      id: `task-${Date.now()}`,
      name: 'Nouvelle tâche',
      projectId,
      layers: [],
    };
    onTasksChange([...tasks, newTask]);
  };

  const handleAddSubtask = (parentTaskId: string) => {
    const parentTask = tasks.find(task => task.id === parentTaskId);
    if (!parentTask) return;

    const newSubtask: Task = {
      id: `subtask-${Date.now()}`,
      name: 'Nouvelle sous-tâche',
      projectId: parentTask.projectId,
      parentId: parentTask.id,
      layers: [],
    };
    onTasksChange([...tasks, newSubtask]);
  };

  const toggleSubtaskCollapse = (taskId: string) => {
    onTasksChange(
      tasks.map(task =>
        task.id === taskId ? { ...task, subtaskCollapsed: !task.subtaskCollapsed } : task
      )
    );
  };

  const handleDeleteTask = (taskId: string) => {
    onTasksChange(tasks.filter(task => task.id !== taskId && task.parentId !== taskId));
  };

  const handleDeleteSubtask = (subtaskId: string) => {
    onTasksChange(tasks.filter(task => task.id !== subtaskId));
  };

  const handleMoveTaskUp = (taskId: string) => {
    const task = tasks.find(item => item.id === taskId);
    if (!task) return;

    const siblings = tasks.filter(item => !item.parentId && item.projectId === task.projectId);
    const currentIndex = siblings.findIndex(item => item.id === taskId);
    if (currentIndex <= 0) return;

    const previousIndex = tasks.findIndex(item => item.id === siblings[currentIndex - 1].id);
    const currentTaskIndex = tasks.findIndex(item => item.id === taskId);
    const nextTasks = [...tasks];
    [nextTasks[previousIndex], nextTasks[currentTaskIndex]] = [
      nextTasks[currentTaskIndex],
      nextTasks[previousIndex],
    ];
    onTasksChange(nextTasks);
  };

  const handleMoveTaskDown = (taskId: string) => {
    const task = tasks.find(item => item.id === taskId);
    if (!task) return;

    const siblings = tasks.filter(item => !item.parentId && item.projectId === task.projectId);
    const currentIndex = siblings.findIndex(item => item.id === taskId);
    if (currentIndex < 0 || currentIndex >= siblings.length - 1) return;

    const nextIndex = tasks.findIndex(item => item.id === siblings[currentIndex + 1].id);
    const currentTaskIndex = tasks.findIndex(item => item.id === taskId);
    const nextTasks = [...tasks];
    [nextTasks[currentTaskIndex], nextTasks[nextIndex]] = [
      nextTasks[nextIndex],
      nextTasks[currentTaskIndex],
    ];
    onTasksChange(nextTasks);
  };

  const handleMoveSubtaskUp = (subtaskId: string) => {
    const subtask = tasks.find(task => task.id === subtaskId);
    if (!subtask?.parentId) return;

    const siblings = tasks.filter(task => task.parentId === subtask.parentId);
    const currentIndex = siblings.findIndex(task => task.id === subtaskId);
    if (currentIndex <= 0) return;

    const previousIndex = tasks.findIndex(task => task.id === siblings[currentIndex - 1].id);
    const currentTaskIndex = tasks.findIndex(task => task.id === subtaskId);
    const nextTasks = [...tasks];
    [nextTasks[previousIndex], nextTasks[currentTaskIndex]] = [
      nextTasks[currentTaskIndex],
      nextTasks[previousIndex],
    ];
    onTasksChange(nextTasks);
  };

  const handleMoveSubtaskDown = (subtaskId: string) => {
    const subtask = tasks.find(task => task.id === subtaskId);
    if (!subtask?.parentId) return;

    const siblings = tasks.filter(task => task.parentId === subtask.parentId);
    const currentIndex = siblings.findIndex(task => task.id === subtaskId);
    if (currentIndex < 0 || currentIndex >= siblings.length - 1) return;

    const nextIndex = tasks.findIndex(task => task.id === siblings[currentIndex + 1].id);
    const currentTaskIndex = tasks.findIndex(task => task.id === subtaskId);
    const nextTasks = [...tasks];
    [nextTasks[currentTaskIndex], nextTasks[nextIndex]] = [
      nextTasks[nextIndex],
      nextTasks[currentTaskIndex],
    ];
    onTasksChange(nextTasks);
  };

  const propagateParentDates = (subtaskId: string, allTasks: Task[]): Task[] => {
    const subtask = allTasks.find(task => task.id === subtaskId);
    if (!subtask?.parentId) return allTasks;

    const parentTask = allTasks.find(task => task.id === subtask.parentId);
    if (!parentTask) return allTasks;

    const summary = getSubtaskSummary(parentTask.id, allTasks);
    if (!summary) return allTasks;

    return allTasks.map(task => {
      if (task.id !== parentTask.id) return task;

      const summaryLayerId = `summary-${task.id}`;
      const summaryLayer = {
        id: summaryLayerId,
        type: summary.hasRealProgress ? ('reel' as const) : ('theoretique' as const),
        startDate: summary.startDate,
        endDate: summary.endDate,
        hourly: summary.hourly,
        progress: summary.progress,
        dependencies: [],
        color: task.color,
      };
      const summaryIndex = task.layers.findIndex(layer => layer.id === summaryLayerId);
      const layers =
        summaryIndex >= 0
          ? task.layers.map((layer, index) => (index === summaryIndex ? summaryLayer : layer))
          : [...task.layers, summaryLayer];

      return { ...task, layers };
    });
  };

  return {
    editingTaskId,
    setEditingTaskId,
    tempTaskName,
    setTempTaskName,
    handleTaskNameClick,
    handleTaskNameSave,
    handleTaskNameKeyDown,
    handleAddTask,
    handleAddSubtask,
    toggleSubtaskCollapse,
    handleDeleteTask,
    handleDeleteSubtask,
    handleMoveTaskUp,
    handleMoveTaskDown,
    handleMoveSubtaskUp,
    handleMoveSubtaskDown,
    propagateParentDates,
  };
};
