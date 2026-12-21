import {
  eachDayOfInterval,
  addDays,
  differenceInDays,
  format,
  isToday,
  startOfDay,
  startOfMonth,
  endOfMonth,
} from 'date-fns';
import { fr } from 'date-fns/locale';
import type { LayerType } from '../types';
import { TASK_COLORS, DAY_WIDTH } from '../constants';
import { LAYER_CONFIG } from '../layerConfig';

export interface GanttRange {
  days: Date[];
  startDate: Date;
  todayIndex: number;
}

export interface BarPosition {
  left: number;
  width: number;
}

export interface TaskColor {
  h: number;
  s: number;
  l: number;
}

/**
 * Calcule la plage de jours à afficher selon le mois courant
 */
export function calculateGanttRange(currentMonth: Date): GanttRange {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const start = addDays(startOfDay(monthStart), -2);
  const end = addDays(startOfDay(monthEnd), 3);
  const days = eachDayOfInterval({ start, end });
  const todayIndex = days.findIndex(d => isToday(d));
  return { days, startDate: start, todayIndex };
}

/**
 * Calcule la position (left) et la largeur (width) d'une barre
 */
export function getBarPosition(start: Date, end: Date, rangeStart: Date): BarPosition {
  const left = differenceInDays(start, rangeStart) * DAY_WIDTH;
  const width = (differenceInDays(end, start) + 1) * DAY_WIDTH;
  return { left, width };
}

/**
 * Retourne la couleur HSL d'une tâche selon son index
 */
export function getTaskColor(taskIndex: number): TaskColor {
  return TASK_COLORS[taskIndex % TASK_COLORS.length];
}

/**
 * Retourne la couleur HSL sous forme de string
 */
export function getTaskColorString(taskIndex: number): string {
  const color = getTaskColor(taskIndex);
  return `${color.h} ${color.s}% ${color.l}%`;
}

/**
 * Retourne la couleur de stroke pour une tâche
 */
export function getTaskStrokeColor(taskIndex: number, opacity: number = 0.9): string {
  const color = getTaskColor(taskIndex);
  return `hsl(${color.h} ${color.s}% ${color.l}% / ${opacity})`;
}

/**
 * Retourne la couleur de fill pour un calque donné
 */
export function getLayerFillColor(layerType: LayerType, taskIndex: number): string {
  const config = LAYER_CONFIG[layerType] || LAYER_CONFIG.theoretique;
  const color = getTaskColor(taskIndex);
  return `hsl(${color.h} ${color.s}% ${color.l}% / ${config.opacity})`;
}

/**
 * Formate une date pour l'affichage (dd/MM)
 */
export function formatDateShort(date: Date): string {
  return format(date, 'dd/MM');
}

/**
 * Formate un jour pour le header (VE, SA, etc.)
 */
export function formatDayHeader(date: Date): string {
  return format(date, 'EEE', { locale: fr }).slice(0, 2).toUpperCase();
}

/**
 * Formate le mois pour l'affichage (mars 2026)
 */
export function formatMonthLabel(date: Date): string {
  return format(date, 'MMMM yyyy', { locale: fr });
}

/**
 * Calcule le nombre total de jours entre deux dates
 */
export function daysBetween(start: Date, end: Date): number {
  return differenceInDays(end, start) + 1;
}
