import { differenceInCalendarDays } from 'date-fns';
import type { Task, Project } from '../types';
import {
  getProjectDateRange,
  getGlobalProjectProgress,
  getTaskColor,
  getTaskProgress,
} from './layoutUtils';
import { getEffectiveDates } from './dependencyUtils';
import { getProjectMarkerLayerIds } from './markerUtils';
import {
  getLatestFinishMarker,
  getProjectSafetyMarginDays,
  getSafetyMarginDates,
} from './safetyMarginUtils';
import type { LatestFinishMarker } from './safetyMarginUtils';

export interface PrintOptions {
  paperSize: 'A4' | 'A3';
  orientation: 'landscape' | 'portrait';
  includeProjectNames: boolean;
  includeProgress: boolean;
}

const PAPER_SIZES = {
  A4: { width: 210, height: 297 },
  A3: { width: 297, height: 420 },
};
const MM_TO_PX = 3.7795275591;
const MARGIN = 10;
const SIDEBAR_RATIO = 0.27;
const GLOBAL_ROW_HEIGHT = 44;
const PROJECT_ROW_HEIGHT = 38;
const TASK_ROW_HEIGHT = 34;
const SUBTASK_ROW_HEIGHT = 28;
const HEADER_ROW_HEIGHT = 36;

interface PrintRow {
  type: 'global' | 'project' | 'task' | 'subtask';
  project?: Project;
  task?: Task;
}

// Beautiful color palette for tasks - harmonious, professional colors
const TASK_PALETTE = [
  '#2563eb', '#059669', '#dc2626', '#7c3aed', '#ea580c', '#0891b2',
  '#be185d', '#65a30d', '#c026d3', '#0d9488', '#eab308', '#4f46e5',
];

// Pastel versions for theoretical bars
const TASK_PALETTE_PASTEL = [
  '#dbeafe', '#d1fae5', '#fee2e2', '#f3e8ff', '#ffedd5', '#cffafe',
  '#fce7f3', '#ecfccb', '#f5e8ff', '#ccfbf1', '#fef9c3', '#e0e7ff',
];

// Deeper variants for progress fill
const TASK_PALETTE_DEEP = [
  '#1d4ed8', '#047857', '#b91c1c', '#6d28d9', '#c2410c', '#0e7490',
  '#9d174d', '#4d7c0f', '#a21caf', '#0f766e', '#ca8a04', '#4338ca',
];

function getPaletteColor(index: number, variant: 'main' | 'pastel' | 'deep' = 'main'): string {
  const arr = variant === 'pastel' ? TASK_PALETTE_PASTEL : variant === 'deep' ? TASK_PALETTE_DEEP : TASK_PALETTE;
  return arr[index % arr.length];
}

function getTaskPaletteIndex(task: Task, tasks: Task[]): number {
  // Use task ID for consistent coloring
  let hash = 0;
  for (let i = 0; i < task.id.length; i++) {
    hash = ((hash << 5) - hash) + task.id.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// Helper to adjust color brightness
function adjustColor(hex: string, percent: number): string {
  // Remove # if present
  hex = hex.replace('#', '');
  // Parse RGB
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  // Adjust
  const adjust = (c: number) => Math.max(0, Math.min(255, Math.round(c * (100 + percent) / 100)));
  const r2 = adjust(r).toString(16).padStart(2, '0');
  const g2 = adjust(g).toString(16).padStart(2, '0');
  const b2 = adjust(b).toString(16).padStart(2, '0');
  return `#${r2}${g2}${b2}`;
}

function renderRangeBar(
  range: { start: Date; end: Date },
  globalRange: { start: Date; end: Date },
  dayWidth: number,
  totalDays: number,
  className: string,
  progress: number | null,
  includeProgress: boolean,
  color?: string,
  top?: number,
  height?: number,
  resources: string[] = []
): string {
  const startDay = Math.max(0, differenceInCalendarDays(range.start, globalRange.start));
  const endDay = Math.min(totalDays - 1, differenceInCalendarDays(range.end, globalRange.start));
  if (endDay < startDay) return '';
  const left = startDay * dayWidth + Math.min(1, dayWidth * 0.15);
  const width = Math.max(2, (endDay - startDay + 1) * dayWidth - Math.min(2, dayWidth * 0.3));
  const safeProgress = progress === null ? null : Math.max(0, Math.min(100, progress));

  // Build sophisticated progress fill with gradient
  const progressHTML = includeProgress && safeProgress !== null
    ? `<span class="progress-fill" style="width:${safeProgress}%; --progress-color: ${color || '#334155'}"></span>`
      + (width > 35 && resources.length === 0 ? `<span class="bar-label">${Math.round(safeProgress)}%</span>` : '')
    : '';

  const resourcesHTML = resources.length > 0
    ? `<span class="bar-resource">${escapeHtml(resources.join(', '))}</span>`
    : '';

  // Determine bar style based on class
  let barStyle = '';
  let barInner = '';

  if (className.includes('global-bar')) {
    // Global bar - elegant deep gradient with subtle shimmer
    barStyle = [
      `left:${left}px`,
      `width:${width}px`,
      top === undefined ? `top:50%;transform:translateY(-50%)` : `top:${top}px`,
      `height:${height}px`,
      '--bar-main: linear-gradient(135deg, #0b1220 0%, #141e36 25%, #1e2d47 50%, #2a4266 75%, #1e2d47 100%)',
      '--bar-glow: rgba(11, 18, 32, 0.5)',
      '--bar-highlight: rgba(255,255,255,0.18)',
      '--bar-accent: rgba(59, 130, 246, 0.15)',
    ].join(';');
    barInner = progressHTML + resourcesHTML;
  } else if (className.includes('project-bar')) {
    // Project bar - professional multi-stop gradient with depth
    barStyle = [
      `left:${left}px`,
      `width:${width}px`,
      top === undefined ? `top:50%;transform:translateY(-50%)` : `top:${top}px`,
      `height:${height}px`,
      '--bar-main: linear-gradient(135deg, #152a44 0%, #1e3a5f 20%, #2d5a8a 40%, #3b82f6 55%, #2d5a8a 70%, #1e3a5f 85%, #152a44 100%)',
      '--bar-glow: rgba(21, 42, 68, 0.4)',
      '--bar-highlight: rgba(96, 165, 250, 0.3)',
      '--bar-accent: rgba(147, 197, 253, 0.2)',
    ].join(';');
    barInner = progressHTML + resourcesHTML;
  } else if (className.includes('bar-real') && !className.includes('subtask-bar')) {
    // Task real bar - rich task-specific color with dimensional gradient
    const taskColor = color || '#2563eb';
    barStyle = [
      `left:${left}px`,
      `width:${width}px`,
      top === undefined ? `top:50%;transform:translateY(-50%)` : `top:${top}px`,
      `height:${height}px`,
      `--bar-main: linear-gradient(135deg, ${adjustColor(taskColor, -25)} 0%, ${adjustColor(taskColor, -15)} 20%, ${taskColor} 40%, ${adjustColor(taskColor, 10)} 60%, ${adjustColor(taskColor, 20)} 80%, ${taskColor} 100%)`,
      `--bar-glow: ${taskColor}55`,
      `--bar-highlight: ${adjustColor(taskColor, 35)}50`,
      `--bar-accent: ${adjustColor(taskColor, 45)}30`,
    ].join(';');
    barInner = progressHTML + resourcesHTML;
  } else if (className.includes('bar-theoretical')) {
    // Theoretical bar - elegant dashed pattern with pastel color
    const taskColor = color || '#64748b';
    barStyle = [
      `left:${left}px`,
      `width:${width}px`,
      top === undefined ? `top:50%;transform:translateY(-50%)` : `top:${top}px`,
      `height:${height}px`,
      `--bar-main: ${taskColor}`,
      `--bar-pastel: ${adjustColor(taskColor, 70)}`,
      `--bar-pattern: ${adjustColor(taskColor, 85)}`,
    ].join(';');
    barInner = '';
  } else if (className.includes('subtask-bar')) {
    // Subtask bar - smaller, lighter version with refined styling
    const taskColor = color || '#64748b';
    const isTheoretical = className.includes('bar-theoretical');
    if (isTheoretical) {
      barStyle = [
        `left:${left}px`,
        `width:${width}px`,
        top === undefined ? `top:50%;transform:translateY(-50%)` : `top:${top}px`,
        `height:${height}px`,
        `--bar-main: ${taskColor}`,
        `--bar-pastel: ${adjustColor(taskColor, 70)}`,
        `--bar-pattern: ${adjustColor(taskColor, 85)}`,
      ].join(';');
    } else {
      barStyle = [
        `left:${left}px`,
        `width:${width}px`,
        top === undefined ? `top:50%;transform:translateY(-50%)` : `top:${top}px`,
        `height:${height}px`,
        `--bar-main: linear-gradient(135deg, ${adjustColor(taskColor, -20)} 0%, ${adjustColor(taskColor, -10)} 30%, ${taskColor} 50%, ${adjustColor(taskColor, 12)} 70%, ${adjustColor(taskColor, 18)} 100%)`,
        `--bar-glow: ${taskColor}40`,
        `--bar-highlight: ${adjustColor(taskColor, 30)}40`,
        `--bar-accent: ${adjustColor(taskColor, 40)}25`,
      ].join(';');
    }
    barInner = progressHTML + resourcesHTML;
  } else {
    // Fallback
    barStyle = [
      `left:${left}px`,
      `width:${width}px`,
      top === undefined ? `top:50%;transform:translateY(-50%)` : `top:${top}px`,
      height === undefined ? '' : `height:${height}px`,
      color ? `background-color:${color}` : '',
    ].filter(Boolean).join(';');
    barInner = progressHTML + resourcesHTML;
  }

  const title = `${formatDate(range.start)} – ${formatDate(range.end)}${safeProgress === null ? '' : ` · ${Math.round(safeProgress)}%`}${resources.length > 0 ? ` · ${resources.join(', ')}` : ''}`;
  return `<div class="bar ${className}" style="${barStyle}" title="${escapeHtml(title)}">${barInner}</div>`;
}

export function generatePrintHTML(
  tasks: Task[],
  projects: Project[],
  options: PrintOptions,
  title: string,
  safetyMarginEnabled = false,
  weekendEnabled = false
): string {
  const paper = PAPER_SIZES[options.paperSize];
  const [pageWidth, pageHeight] =
    options.orientation === 'landscape'
      ? [paper.height, paper.width]
      : [paper.width, paper.height];
  const printableWidth = (pageWidth - 2 * MARGIN) * MM_TO_PX;
  const printableHeight = (pageHeight - 2 * MARGIN) * MM_TO_PX;

  const globalDateRange = projects.reduce<{ start: Date; end: Date } | null>((range, project) => {
    const projectRange = getProjectDateRange(project.id, tasks);
    if (!projectRange) return range;
    if (!range) return projectRange;
    return {
      start: projectRange.start < range.start ? projectRange.start : range.start,
      end: projectRange.end > range.end ? projectRange.end : range.end,
    };
  }, null);

  if (!globalDateRange) return generateEmptyPrintHTML(options, title);

  const latestFinishMarker = getLatestFinishMarker(projects, tasks);
  const timelineDateRange = {
    start: new Date(globalDateRange.start),
    end: new Date(globalDateRange.end),
  };
  const projectSafetyMargins = new Map(
    projects.map(project => [
      project.id,
      getProjectSafetyMarginDays(project, tasks, safetyMarginEnabled),
    ])
  );
  tasks.forEach(task => {
    if (!projects.some(project => project.id === task.projectId)) return;
    task.layers.forEach(layer => {
      const dates = getEffectiveDates(task.id, layer.id, tasks);
      if (dates.start < timelineDateRange.start) timelineDateRange.start = dates.start;
      if (dates.end > timelineDateRange.end) timelineDateRange.end = dates.end;
    });
  });
  if (latestFinishMarker) {
    const marginDays = projectSafetyMargins.get(latestFinishMarker.projectId) ?? 0;
    const marginDates = getSafetyMarginDates(latestFinishMarker.date, marginDays);
    const marginEnd = marginDates[marginDates.length - 1];
    if (marginEnd && marginEnd > timelineDateRange.end) timelineDateRange.end = marginEnd;
  }

  const totalDays = differenceInCalendarDays(timelineDateRange.end, timelineDateRange.start) + 1;
  const rows: PrintRow[] = [{ type: 'global' }];
  projects.forEach(project => {
    rows.push({ type: 'project', project });
    const rootTasks = tasks.filter(task => task.projectId === project.id && !task.parentId);
    rootTasks.forEach(task => {
      rows.push({ type: 'task', task });
      tasks
        .filter(subtask => subtask.parentId === task.id)
        .forEach(subtask => rows.push({ type: 'subtask', task: subtask }));
    });
  });

  const titleHeight = 68;
  const rowAreaHeight = printableHeight - titleHeight - HEADER_ROW_HEIGHT - 30;
  const pageRows: PrintRow[][] = [];
  let page: PrintRow[] = [];
  let usedHeight = 0;
  rows.forEach(row => {
    const height = getRowHeight(row);
    if (page.length && usedHeight + height > rowAreaHeight) {
      pageRows.push(page);
      page = [];
      usedHeight = 0;
    }
    page.push(row);
    usedHeight += height;
  });
  if (page.length) pageRows.push(page);

  const sidebarWidth = printableWidth * SIDEBAR_RATIO;
  const timelineWidth = printableWidth - sidebarWidth;
  const dayWidth = timelineWidth / totalDays;
  const pageCount = pageRows.length;
  const documentTitle = title || 'Diagramme de Gantt';
  const dateRangeLabel = `${formatDate(timelineDateRange.start)} – ${formatDate(timelineDateRange.end)}`;

  const pagesHTML = pageRows
    .map((pageRowsForSheet, pageIndex) => {
      let rowPosition = HEADER_ROW_HEIGHT;
      const rowsHTML = pageRowsForSheet
        .map(row => {
          const height = getRowHeight(row);
          const rowHTML = renderRow(
            row,
            tasks,
            projects,
            globalDateRange,
            timelineDateRange,
            totalDays,
            dayWidth,
            sidebarWidth,
            timelineWidth,
            height,
            options,
            projectSafetyMargins,
            latestFinishMarker
          );
          const rowClass = row.type === 'global' ? ' global-project-row' : '';
          const positionedRow = `<div class="print-row${rowClass}" style="top:${rowPosition}px;height:${height}px">${rowHTML}</div>`;
          rowPosition += height;
          return positionedRow;
        })
        .join('');
      const header = renderTimelineHeader(
        timelineDateRange.start,
        totalDays,
        dayWidth,
        sidebarWidth,
        timelineWidth,
        HEADER_ROW_HEIGHT,
        weekendEnabled
      );
      return `
        <section class="print-page">
          <header class="page-heading">
            <div>
              <h1>${escapeHtml(documentTitle)}</h1>
              <p>${dateRangeLabel} <span>·</span> ${projects.length} projets <span>·</span>
                ${tasks.filter(task => !task.parentId).length} tâches
                <span>·</span> ${tasks.filter(task => task.parentId).length} sous-tâches
              </p>
            </div>
            <div class="page-number">${pageIndex + 1} / ${pageCount}</div>
          </header>
          <div class="print-table" style="height:${rowPosition}px">
            ${header}
            ${rowsHTML}
          </div>
          <footer class="legend">
            <span><i class="legend-project"></i> Projet</span>
            <span><i class="legend-real"></i> Réel</span>
            <span><i class="legend-theoretical"></i> Théorique</span>
            <span><i class="legend-progress"></i> Avancement</span>
            ${safetyMarginEnabled ? '<span><i class="legend-margin"></i> Marge de sécurité</span>' : ''}
          </footer>
        </section>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(documentTitle)} - Gantt</title>
  <style>
    @page { size: ${options.paperSize} ${options.orientation}; margin: ${MARGIN}mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; color: #172033; font-family: Inter, "Segoe UI", Arial, sans-serif; }
    body { font-size: 9px; line-height: 1.4; }
    .print-page {
      position: relative; width: ${printableWidth}px; min-height: ${printableHeight}px;
      overflow: hidden; page-break-after: always; break-after: page;
      background: #fff; padding-top: 2px;
    }
    .print-page:last-child { page-break-after: auto; break-after: auto; }

    /* Elegant page heading with subtle accent */
    .page-heading {
      height: ${titleHeight}px; display: flex; align-items: flex-start; justify-content: space-between;
      padding: 4px 6px 10px;
      border-bottom: 2px solid #1e293b;
      background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 50%, #fff 100%);
      position: relative;
    }
    .page-heading::before {
      content: '';
      position: absolute;
      bottom: -2px;
      left: 0;
      right: 0;
      height: 2px;
      background: linear-gradient(90deg, #0f172a 0%, #1e3a5f 25%, #3b82f6 50%, #1e3a5f 75%, #0f172a 100%);
    }
    .page-heading h1 {
      margin: 0 0 6px; color: #0f172a; font-size: 20px; font-weight: 800; letter-spacing: -.4px;
      text-shadow: 0 1px 0 rgba(255,255,255,0.5);
    }
    .page-heading p { margin: 0; color: #475569; font-size: 8.5px; font-weight: 500; }
    .page-heading p span { padding: 0 4px; color: #94a3b8; }
    .page-number {
      color: #475569; font-size: 9px; font-weight: 700; padding-top: 4px;
      background: linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%); padding: 2px 8px; border-radius: 4px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 1px 2px rgba(15,23,42,.08);
    }

    .print-table { position: relative; width: ${printableWidth}px; }

    /* Refined header with subtle gradient */
    .print-header {
      position: absolute; top: 0; left: 0; right: 0; height: ${HEADER_ROW_HEIGHT}px;
      display: flex; background: linear-gradient(180deg, #f8fafc 0%, #eef3f9 100%);
      border-bottom: 2px solid #dce3ed; z-index: 2;
    }
    .print-header::after {
      content: '';
      position: absolute;
      bottom: -2px;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, #94a3b8, transparent);
    }
    .sidebar-head {
      flex: 0 0 ${sidebarWidth}px; display: flex; align-items: center; padding: 0 10px;
      color: #334155; font-size: 8px; font-weight: 800; text-transform: uppercase; letter-spacing: .8px;
      border-right: 2px solid #dce3ed;
      background: linear-gradient(180deg, #f1f5f9 0%, #eef3f9 100%);
    }
    .timeline-head { position: relative; height: 100%; overflow: hidden; }
    .day-cell {
      position: absolute; inset-block: 0; display: flex; flex-direction: column; justify-content: center;
      align-items: center; border-right: 1px solid #e4e9f0; color: #64748b; font-size: 6px;
      white-space: nowrap; padding: 2px 1px;
    }
    .day-cell .day { color: #334155; font-size: 7px; font-weight: 700; margin-top: 1px; }
    .day-cell.weekend { background: linear-gradient(180deg, #f1f5f9 0%, #e7edf5 100%); color: #94a3b8; }
    .day-cell.weekend::before {
      content: '';
      position: absolute;
      top: 0; bottom: 0; left: 0; right: 0;
      background: repeating-linear-gradient(45deg, rgba(148,163,184,.03) 0, rgba(148,163,184,.03) 1px, transparent 1px, transparent 8px);
      pointer-events: none;
    }
    .day-cell.today {
      background: linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%);
      color: #2563eb; border-right-color: #93c5fd;
    }
    .day-cell.today::before {
      content: '';
      position: absolute;
      top: 0; bottom: 0; left: 0; right: 0;
      background: radial-gradient(ellipse at center, rgba(59,130,246,.15) 0%, transparent 70%);
      pointer-events: none;
    }
    .day-cell.today .day { color: #1d4ed8; }

    /* Rows with alternating subtle background */
    .print-row { position: absolute; left: 0; right: 0; border-bottom: 1px solid #eef1f5; }
    .print-row:nth-child(even) .row-sidebar { background-color: #fafbfd; }
    .print-row:nth-child(even) .row-timeline { background-color: #fafbfd; }
    .row-sidebar {
      position: absolute; inset: 0 auto 0 0; display: flex; align-items: center; overflow: hidden;
      padding: 0 10px; white-space: nowrap; text-overflow: ellipsis; border-right: 1px solid #e5eaf1;
      color: #334155; background: #fff; font-size: 8px;
    }
    .row-timeline {
      position: absolute; inset-block: 0; overflow: hidden;
      background-image: repeating-linear-gradient(to right, transparent 0, transparent ${dayWidth - 1}px, #edf1f6 ${dayWidth - 1}px, #edf1f6 ${dayWidth}px);
    }
    .print-row:nth-child(even) .row-sidebar, .print-row:nth-child(even) .row-timeline { background-color: #fafbfd; }
    .global-project-row .row-sidebar { color: #fff; background: linear-gradient(135deg, #0b1220 0%, #141e36 50%, #1e2d47 100%); font-size: 10px; font-weight: 750; letter-spacing: .15px; border-right: 2px solid #0b1220; }
    .global-project-row .row-timeline { background-color: #f2f6fb; }
    .project-row .row-sidebar { color: #1e3a5f; background: linear-gradient(180deg, #edf3fa 0%, #e0eaf6 100%); font-weight: 750; text-transform: uppercase; letter-spacing: .3px; font-size: 8px; border-right: 2px solid #2d5a8a; }
    .project-row .row-timeline { background-color: #f7f9fc; }
    .task-name { overflow: hidden; text-overflow: ellipsis; }
    .subtask-row .row-sidebar { color: #64748b; font-size: 7.5px; }
    .task-name::before { content: ""; display: inline-block; width: 7px; height: 1px; margin: 0 6px 2px 0; background: #aab8ca; }
    .subtask-row .task-name { padding-left: 16px; }
    .subtask-row .task-name::before { width: 11px; }
    .bar {
      position: absolute; border-radius: 6px; overflow: visible; isolation: isolate;
      /* Base shadow, will be enhanced by custom properties */
      box-shadow:
        0 1px 3px var(--bar-glow, rgba(15, 23, 42, .20)),
        inset 0 1px var(--bar-highlight, rgba(255,255,255,.35)),
        inset 0 -1px var(--bar-accent, transparent);
      transition: box-shadow 0.2s ease, transform 0.1s ease;
    }
    /* Real bars (tasks) - use custom properties for color */
    .bar-real {
      height: 12px;
      border: 1px solid rgba(15,23,42,.12);
      background: var(--bar-main, linear-gradient(180deg, rgba(255,255,255,.25), rgba(15,23,42,.16)));
      /* Add subtle inner highlight for 3D effect */
      box-shadow:
        0 1px 3px var(--bar-glow, rgba(15, 23, 42, .20)),
        0 2px 6px var(--bar-glow, rgba(15, 23, 42, .15)),
        inset 0 1px var(--bar-highlight, rgba(255,255,255,.4)),
        inset 0 -1px var(--bar-accent, transparent);
    }
    /* Theoretical bars - elegant dashed pattern with pastel fill */
    .bar-theoretical {
      height: 9px;
      border: 1px dashed var(--bar-main, rgba(51,65,85,.6));
      background:
        /* Pattern overlay */
        repeating-linear-gradient(
          135deg,
          var(--bar-pattern, rgba(255,255,255,.4)) 0,
          var(--bar-pattern, rgba(255,255,255,.4)) 2px,
          transparent 2px,
          transparent 5px
        ),
        /* Pastel base */
        var(--bar-pastel, repeating-linear-gradient(135deg, rgba(255,255,255,.6) 0 3px, transparent 3px 6px)) !important;
      box-shadow:
        0 1px 2px var(--bar-glow, rgba(51, 65, 85, .15)),
        inset 0 1px rgba(255,255,255,.3);
      opacity: .95;
    }
    .subtask-bar.bar-real { height: 9px; }
    .subtask-bar.bar-theoretical { height: 7px; }
    /* Global project bar - deep elegant with premium feel */
    .global-bar {
      height: 20px; border-radius: 8px;
      border: 1px solid #0b1220;
      background: var(--bar-main, linear-gradient(135deg, #0b1220 0%, #141e36 25%, #1e2d47 50%, #2a4266 75%, #1e2d47 100%));
      box-shadow:
        0 2px 8px var(--bar-glow, rgba(11, 18, 32, 0.5)),
        0 4px 16px var(--bar-glow, rgba(11, 18, 32, 0.3)),
        inset 0 1px var(--bar-highlight, rgba(255,255,255,0.2)),
        inset 0 -1px var(--bar-accent, rgba(59, 130, 246, 0.15));
    }
    /* Project bar - professional blue with multi-stop gradient */
    .project-bar {
      height: 13px; border-radius: 6px;
      border: 1px solid rgba(21, 42, 68, .3);
      background: var(--bar-main, linear-gradient(135deg, #152a44 0%, #1e3a5f 20%, #2d5a8a 40%, #3b82f6 55%, #2d5a8a 70%, #1e3a5f 85%, #152a44 100%));
      box-shadow:
        0 1px 4px var(--bar-glow, rgba(21, 42, 68, 0.4)),
        0 2px 8px var(--bar-glow, rgba(21, 42, 68, 0.25)),
        inset 0 1px var(--bar-highlight, rgba(96, 165, 250, 0.35)),
        inset 0 -1px var(--bar-accent, rgba(147, 197, 253, 0.2));
    }
    /* Progress fill - uses --progress-color custom property */
    .progress-fill {
      position: absolute; z-index: 0; inset: 0 auto 0 0; border-radius: inherit;
      background: linear-gradient(90deg, var(--progress-color, #334155), var(--progress-color, #334155));
      opacity: 0.55;
      /* Add subtle pattern overlay for depth */
      background-image:
        linear-gradient(90deg, var(--progress-color, #334155), var(--progress-color, #334155)),
        repeating-linear-gradient(
          45deg,
          rgba(255,255,255,.1) 0,
          rgba(255,255,255,.1) 1px,
          transparent 1px,
          transparent 3px
        );
    }
    .bar-label {
      position: absolute; z-index: 1; inset: 0; display: flex; justify-content: center; align-items: center;
      color: #fff; font-size: 7px; font-weight: 750; text-shadow: 0 1px 2px rgba(0,0,0,.6), 0 0 1px rgba(0,0,0,.4);
      white-space: nowrap;
      pointer-events: none;
    }
    .bar-resource {
      position: absolute; z-index: 2; left: 50%; top: 50%; transform: translate(-50%,-50%);
      max-width: ${timelineWidth}px; overflow: hidden; color: #fff; font-size: 6px; font-weight: 700;
      text-shadow: 0 1px 2px #111, 1px 0 1px #111, -1px 0 1px #111;
      white-space: nowrap; text-overflow: ellipsis;
      pointer-events: none;
    }
    .print-safety-margin {
      position: absolute; z-index: 3; border: 1px solid #ec4899; border-radius: 6px;
      background: linear-gradient(135deg, #f9a8d4 0%, #f472b6 50%, #ec4899 100%);
      box-shadow:
        0 1px 4px rgba(236,72,153,.35),
        0 2px 8px rgba(236,72,153,.2),
        inset 0 1px rgba(255,255,255,.3);
      /* Subtle pattern for safety margin */
      background-image:
        linear-gradient(135deg, #f9a8d4 0%, #f472b6 50%, #ec4899 100%),
        repeating-linear-gradient(
          45deg,
          rgba(255,255,255,.15) 0,
          rgba(255,255,255,.15) 1px,
          transparent 1px,
          transparent 4px
        );
    }
    .global-bar .bar-label { font-size: 8px; }
    .print-marker { position: absolute; z-index: 5; top: 4px; width: 16px; height: 22px; overflow: visible; }

    /* Enhanced row sidebar styles */
    .row-sidebar {
      position: absolute; inset: 0 auto 0 0; display: flex; align-items: center; overflow: hidden;
      padding: 0 10px; white-space: nowrap; text-overflow: ellipsis; border-right: 1px solid #e5eaf1;
      font-size: 8px;
    }
    .print-row.global-project-row .row-sidebar {
      color: #fff; background: #172a46; font-size: 10px; font-weight: 750; letter-spacing: .15px;
      border-right: 2px solid #0f172a;
    }
    .print-row.global-project-row .row-timeline { background-color: #f2f6fb; }
    .project-row .row-sidebar {
      color: #1e3a5f; background: #edf3fa; font-weight: 750; text-transform: uppercase; letter-spacing: .3px;
      font-size: 8px; border-right: 2px solid #2d5a8a;
    }
    .project-row .row-timeline { background-color: #f7f9fc; }
    .task-name { overflow: hidden; text-overflow: ellipsis; }
    .subtask-row .row-sidebar { color: #64748b; font-size: 7.5px; }
    .task-name::before { content: ""; display: inline-block; width: 7px; height: 1px; margin: 0 6px 2px 0; background: #aab8ca; }
    .subtask-row .task-name { padding-left: 16px; }
    .subtask-row .task-name::before { width: 11px; }
    .print-sidebar-title, .task-name {
      flex: 0 1 auto; min-width: 0; max-width: 66%; overflow: hidden; text-overflow: ellipsis;
    }
    .print-sidebar-count { flex: 0 0 auto; margin-left: 3px; color: #64748b; font-size: 7.5px; }
    .print-progress-circle { display: inline-block; flex: 0 0 auto; margin-left: 4px; overflow: visible; }
    .print-safety-badge {
      flex: 0 0 auto; margin-left: auto; padding: 3px 6px; border: 1px solid #f9a8d4;
      border-radius: 4px; color: #be185d; background: #fdf2f8; font-size: 7px;
      font-weight: 650; letter-spacing: 0; text-transform: none;
    }
    .print-sidebar-flags { display: inline-flex; flex: 0 0 auto; align-items: center; gap: 3px; margin-left: auto; }
    .print-sidebar-flag { width: 12px; height: 16px; overflow: visible; }
    .legend {
      display: flex; flex-wrap: wrap; gap: 16px; align-items: center; height: auto; min-height: 24px;
      margin-top: 8px; padding: 8px 6px; color: #475569; font-size: 7.5px; font-weight: 500;
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;
    }
    .legend span { display: inline-flex; align-items: center; gap: 6px; padding: 0 2px; }
    .legend i { width: 18px; height: 9px; border-radius: 4px; display: inline-block; flex-shrink: 0; }
    .legend-project { background: linear-gradient(135deg, #152a44 0%, #1e3a5f 30%, #2d5a8a 50%, #3b82f6 70%, #2d5a8a 100%); border: 1px solid #dce3ed; box-shadow: inset 0 1px rgba(96, 165, 250, .3); }
    .legend-real {
      background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 30%, #3b82f6 50%, #60a5fa 70%, #93c5fd 100%);
      border: 1px solid #93c5fd; box-shadow: inset 0 1px rgba(255,255,255,.4);
    }
    .legend-theoretical {
      background: repeating-linear-gradient(135deg, #cbd5e1 0 2px, transparent 2px 5px);
      border: 1px dashed #94a3b8;
    }
    .legend-progress { background: linear-gradient(90deg, #334155 0%, #475569 100%); }
    .legend-margin {
      background: linear-gradient(135deg, #f9a8d4 0%, #f472b6 50%, #ec4899 100%);
      border: 1px solid #ec4899; box-shadow: inset 0 1px rgba(255,255,255,.3);
    }
    @media screen {
      body { background: linear-gradient(135deg, #eef2f7 0%, #e2e8f0 100%); padding: 20px; }
      .print-page { margin: 0 auto 24px; box-shadow: 0 20px 50px rgba(15,23,42,.2), 0 8px 20px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.08); border-radius: 8px; overflow: hidden; }
      .print-page:hover { box-shadow: 0 24px 60px rgba(15,23,42,.25), 0 12px 24px rgba(15,23,42,.15), 0 3px 8px rgba(15,23,42,.1); }
    }
    @media print {
      .print-page { padding-top: 2px; }
      .legend { border: none; background: none; box-shadow: none; }
    }
  </style>
</head>
<body>${pagesHTML}</body>
</html>`.trim();
}

function renderTimelineHeader(
  rangeStart: Date,
  totalDays: number,
  dayWidth: number,
  sidebarWidth: number,
  timelineWidth: number,
  height: number,
  weekendEnabled: boolean
): string {
  const cells = Array.from({ length: totalDays }, (_, index) => {
    const day = new Date(rangeStart);
    day.setDate(day.getDate() + index);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    const today = isSameDay(day, new Date());
    return `<div class="day-cell${weekend && !weekendEnabled ? ' weekend' : ''}${today ? ' today' : ''}" style="left:${index * dayWidth}px;width:${dayWidth}px">
      <span>${day.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 2)}</span>
      <span class="day">${day.getDate()}</span>
    </div>`;
  }).join('');
  return `<div class="print-header" style="height:${height}px">
    <div class="sidebar-head" style="width:${sidebarWidth}px">Planning</div>
    <div class="timeline-head" style="width:${timelineWidth}px">${cells}</div>
  </div>`;
}

function renderRow(
  row: PrintRow,
  tasks: Task[],
  projects: Project[],
  projectRange: { start: Date; end: Date },
  timelineRange: { start: Date; end: Date },
  totalDays: number,
  dayWidth: number,
  sidebarWidth: number,
  timelineWidth: number,
  height: number,
  options: PrintOptions,
  projectSafetyMargins: Map<string, number>,
  latestFinishMarker: LatestFinishMarker | null
): string {
  const timelineStyle = `left:${sidebarWidth}px;width:${timelineWidth}px`;
  if (row.type === 'global') {
    const progress = getGlobalProjectProgress(projects, tasks);
    const bar = renderRangeBar(projectRange, timelineRange, dayWidth, totalDays, 'global-bar', progress, options.includeProgress);
    const progressCircle = renderProgressCircle(progress, 'Progression du Projet Global', 26);
    const markers = renderProjectMarkers(
      projects,
      tasks,
      timelineRange,
      totalDays,
      dayWidth,
      projectSafetyMargins,
      latestFinishMarker
    );
    const margins = renderGlobalSafetyMargins(
      projects,
      tasks,
      timelineRange,
      totalDays,
      dayWidth,
      projectSafetyMargins,
      latestFinishMarker
    );
    return `<div class="row-sidebar" style="width:${sidebarWidth}px">
        <span class="print-sidebar-title">Projet global</span>${progressCircle}
      </div>
      <div class="row-timeline global-row" style="${timelineStyle}">${bar}${margins}${markers}</div>`;
  }
  if (row.type === 'project' && row.project) {
    const range = getProjectDateRange(row.project.id, tasks);
    const progress = getGlobalProjectProgress([row.project], tasks);
    const taskCount = tasks.filter(task => task.projectId === row.project?.id && !task.parentId).length;
    const marginDays = projectSafetyMargins.get(row.project.id) ?? 0;
    const progressCircle = renderProgressCircle(progress, `Progression du projet ${row.project.name}`, 23);
    const safetyBadge = renderSafetyMarginBadge(marginDays);
    const bar = range
      ? renderRangeBar(range, timelineRange, dayWidth, totalDays, 'project-bar', progress, options.includeProgress)
      : '';
    return `<div class="row-sidebar" style="width:${sidebarWidth}px">
        <span class="print-sidebar-title">${escapeHtml(row.project.name)}</span>
        <span class="print-sidebar-count">(${taskCount})</span>
        ${progressCircle}${safetyBadge}
      </div>
      <div class="row-timeline" style="${timelineStyle}">${bar}</div>`;
  }
  if (!row.task) return '';

  const task = row.task;
  // Use palette color for consistent, beautiful task coloring
  const paletteIndex = getTaskPaletteIndex(task, tasks);
  const taskColor = getPaletteColor(paletteIndex, 'main');
  const project = projects.find(candidate => candidate.id === task.projectId);
  const finishMarkerIds = project ? getProjectMarkerLayerIds(project, 'finish') : [];
  const marginDays = project ? projectSafetyMargins.get(project.id) ?? 0 : 0;
  const subtaskCount = tasks.filter(candidate => candidate.parentId === task.id).length;
  const progressCircle = renderProgressCircle(
    getTaskProgress(task, tasks),
    `Progression de ${task.name}`,
    row.type === 'subtask' ? 18 : 20
  );
  const sidebarFlags = renderTaskSidebarFlags(task, project);
  const layers = task.layers.map(layer => {
    const dates = getEffectiveDates(task.id, layer.id, tasks);
    const top = task.layers.length > 1
      ? layer.type === 'theoretique' ? Math.max(2, (height - 20) / 2) : Math.max(2, (height + 2) / 2)
      : (height - (layer.type === 'theoretique' ? 9 : 12)) / 2;
    const barHeight = layer.type === 'theoretique' ? 9 : 12;
    const layerClass = layer.type === 'theoretique' ? 'bar-theoretical' : 'bar-real';
    const bar = renderRangeBar(
      dates,
      timelineRange,
      dayWidth,
      totalDays,
      `${layerClass}${row.type === 'subtask' ? ' subtask-bar' : ''}`,
      options.includeProgress ? layer.progress ?? null : null,
      options.includeProgress,
      taskColor,
      top,
      barHeight,
      layer.resources?.map(resource => resource.trim()).filter(Boolean) ?? []
    );
    const isLatestFinishMarker =
      latestFinishMarker !== null &&
      project !== undefined &&
      latestFinishMarker.projectId === project.id &&
      latestFinishMarker.taskId === task.id &&
      latestFinishMarker.layerId === layer.id;
    const marginDates =
      marginDays > 0 && finishMarkerIds.includes(layer.id) && isLatestFinishMarker
        ? getSafetyMarginDates(dates.end, marginDays)
        : [];
    const marginBar = renderSafetyMarginBar(
      marginDates,
      timelineRange,
      totalDays,
      dayWidth,
      top,
      barHeight
    );
    return `${bar}${marginBar}`;
  }).join('');
  const rowClass = row.type === 'subtask' ? 'subtask-row' : 'task-row';
  return `<div class="row-sidebar" style="width:${sidebarWidth}px">
      <span class="task-name">${escapeHtml(task.name)}</span>
      <span class="print-sidebar-count">(${subtaskCount})</span>
      ${progressCircle}${sidebarFlags}
    </div>
    <div class="row-timeline ${rowClass}" style="${timelineStyle}">${layers}</div>`;
}

function renderProgressCircle(progress: number | null, label: string, size: number): string {
  const safeProgress =
    progress === null || !Number.isFinite(progress) ? 0 : Math.min(100, Math.max(0, progress));
  const displayProgress = Math.round(safeProgress);
  const strokeWidth = 2.3;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - safeProgress / 100);
  const accessibleLabel = escapeHtml(`${label} : ${displayProgress}%`);
  return `<svg class="print-progress-circle" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${accessibleLabel}">
    <title>${accessibleLabel}</title>
    <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="#d1d5db" stroke-width="${strokeWidth}"/>
    <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="#14b8a6" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 ${center} ${center})"/>
    <text x="${center}" y="${center}" text-anchor="middle" dominant-baseline="central" fill="#0f766e" font-size="${size * 0.28}" font-weight="700">${displayProgress}%</text>
  </svg>`;
}

function renderSafetyMarginBadge(marginDays: number): string {
  if (marginDays <= 0) return '';
  return `<span class="print-safety-badge" title="Marge de sécurité : ${marginDays} jour${marginDays > 1 ? 's' : ''} ouvré${marginDays > 1 ? 's' : ''}">🛡️ +${marginDays}j</span>`;
}

function renderTaskSidebarFlags(task: Task, project?: Project): string {
  if (!project) return '';
  const taskLayerIds = new Set(task.layers.map(layer => layer.id));
  const hasStartMarker = getProjectMarkerLayerIds(project, 'start').some(layerId =>
    taskLayerIds.has(layerId)
  );
  const hasFinishMarker = getProjectMarkerLayerIds(project, 'finish').some(layerId =>
    taskLayerIds.has(layerId)
  );
  if (!hasStartMarker && !hasFinishMarker) return '';

  const startFlag = hasStartMarker
    ? `<svg class="print-sidebar-flag" viewBox="0 0 16 20" role="img" aria-label="Drapeau Début" title="Début">
        <line x1="3" y1="1" x2="3" y2="19" stroke="#15803d" stroke-width="2"/>
        <path d="M4 2h10l-3.5 4L14 10H4z" fill="#22c55e" stroke="#15803d" stroke-width=".7"/>
      </svg>`
    : '';
  const finishFlag = hasFinishMarker
    ? `<svg class="print-sidebar-flag" viewBox="0 0 16 20" role="img" aria-label="Drapeau Fin" title="Fin">
        <line x1="3" y1="1" x2="3" y2="19" stroke="#374151" stroke-width="2"/>
        <path d="M4 2h10v12H4z" fill="#fff" stroke="#111827" stroke-width=".8"/>
        <path d="M4 2h3v3H4zm6 0h4v3h-4zM7 5h3v3H7zm-3 3h3v3H4zm6 0h4v3h-4z" fill="#111827"/>
      </svg>`
    : '';
  return `<span class="print-sidebar-flags">${startFlag}${finishFlag}</span>`;
}

function renderGlobalSafetyMargins(
  projects: Project[],
  tasks: Task[],
  globalRange: { start: Date; end: Date },
  totalDays: number,
  dayWidth: number,
  projectSafetyMargins: Map<string, number>,
  latestFinishMarker: LatestFinishMarker | null
): string {
  if (!latestFinishMarker) return '';
  const project = projects.find(candidate => candidate.id === latestFinishMarker.projectId);
  const task = tasks.find(candidate => candidate.id === latestFinishMarker.taskId);
  const layer = task?.layers.find(candidate => candidate.id === latestFinishMarker.layerId);
  const marginDays = projectSafetyMargins.get(latestFinishMarker.projectId) ?? 0;
  if (!project || !task || !layer || marginDays === 0) return '';
  const marginDates = getSafetyMarginDates(
    getEffectiveDates(task.id, layer.id, tasks).end,
    marginDays
  );
  return renderSafetyMarginBar(marginDates, globalRange, totalDays, dayWidth, 9, 18);
}

function renderSafetyMarginBar(
  marginDates: Date[],
  globalRange: { start: Date; end: Date },
  totalDays: number,
  dayWidth: number,
  top: number,
  height: number
): string {
  if (marginDates.length === 0) return '';
  const startDay = Math.max(0, differenceInCalendarDays(marginDates[0], globalRange.start));
  const endDay = Math.min(
    totalDays - 1,
    differenceInCalendarDays(marginDates[marginDates.length - 1], globalRange.start)
  );
  if (endDay < startDay) return '';
  const width = (endDay - startDay + 1) * dayWidth;
  const marginDays = marginDates.length;
  return `<div class="print-safety-margin" style="left:${startDay * dayWidth}px;top:${top}px;width:${width}px;height:${height}px" title="Marge de sécurité — ${marginDays} jour${marginDays > 1 ? 's' : ''}"></div>`;
}

function renderProjectMarkers(
  projects: Project[],
  tasks: Task[],
  globalRange: { start: Date; end: Date },
  totalDays: number,
  dayWidth: number,
  projectSafetyMargins: Map<string, number>,
  latestFinishMarker: LatestFinishMarker | null
): string {
  const markers = projects.flatMap(project =>
    (['start', 'finish'] as const).flatMap(type =>
      getProjectMarkerLayerIds(project, type).flatMap(layerId => {
        const task = tasks.find(candidate =>
          candidate.projectId === project.id && candidate.layers.some(layer => layer.id === layerId)
        );
        const layer = task?.layers.find(candidate => candidate.id === layerId);
        if (!task || !layer) return [];
        const dates = getEffectiveDates(task.id, layer.id, tasks);
        const isLatestFinishMarker =
          type === 'finish' &&
          latestFinishMarker !== null &&
          latestFinishMarker.projectId === project.id &&
          latestFinishMarker.taskId === task.id &&
          latestFinishMarker.layerId === layer.id;
        const markerMarginDays = isLatestFinishMarker
          ? projectSafetyMargins.get(project.id) ?? 0
          : 0;
        const markerMarginDates =
          type === 'finish' && markerMarginDays > 0
            ? getSafetyMarginDates(dates.end, markerMarginDays)
            : [];
        return [{
          type,
          projectName: project.name,
          date: type === 'start'
            ? dates.start
            : (markerMarginDates[markerMarginDates.length - 1] ?? dates.end),
        }];
      })
    )
  );

  const markerCounts = new Map<number, number>();
  return markers.map(marker => {
    const day = differenceInCalendarDays(marker.date, globalRange.start);
    if (day < 0 || day >= totalDays) return '';
    const dateKey = marker.date.getTime();
    const count = markers.filter(candidate => candidate.date.getTime() === dateKey).length;
    const index = markerCounts.get(dateKey) ?? 0;
    markerCounts.set(dateKey, index + 1);
    const offset = count > 1 ? (index - (count - 1) / 2) * 10 : 0;
    const left = (day + 0.5) * dayWidth - 8 + offset;
    const label = marker.type === 'start' ? 'Début' : 'Fin';
    const svg = marker.type === 'start'
      ? `<line x1="4" y1="2" x2="4" y2="21" stroke="#15803d" stroke-width="2"/>
         <path d="M5 3h10l-3.5 4L15 11H5z" fill="#22c55e" stroke="#15803d" stroke-width=".7"/>`
      : `<line x1="4" y1="2" x2="4" y2="21" stroke="#374151" stroke-width="2"/>
         <path d="M5 3h10v12H5z" fill="#fff" stroke="#111827" stroke-width=".8"/>
         <path d="M5 3h3.3v3H5zm6.7 0H15v3h-3.3zM8.3 6H11v3H8.3zM5 9h3.3v3H5zm6.7 0H15v3h-3.3z" fill="#111827"/>`;
    return `<svg class="print-marker marker-${marker.type}" style="left:${left}px" viewBox="0 0 16 22" role="img" aria-label="${label} — ${escapeHtml(marker.projectName)}">
      <title>${label} — ${escapeHtml(marker.projectName)} — ${formatDate(marker.date)}</title>${svg}</svg>`;
  }).join('');
}

function getRowHeight(row: PrintRow): number {
  if (row.type === 'global') return GLOBAL_ROW_HEIGHT;
  if (row.type === 'project') return PROJECT_ROW_HEIGHT;
  return row.type === 'subtask' ? SUBTASK_ROW_HEIGHT : TASK_ROW_HEIGHT;
}

function safeColor(color: string): string {
  return /^(#[0-9a-f]{3,8}|hsl\([\d.%\s,deg]+\)|rgb\([\d.%\s,]+\))$/i.test(color)
    ? color
    : '#5685b8';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('fr-FR');
}

function isSameDay(first: Date, second: Date): boolean {
  return first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate();
}

function generateEmptyPrintHTML(options: PrintOptions, title: string): string {
  const safeTitle = escapeHtml(title || 'Diagramme de Gantt');
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
    <title>${safeTitle} - Gantt</title>
    <style>@page{size:${options.paperSize} ${options.orientation};margin:10mm}
      body{font-family:Arial,sans-serif;color:#172033;text-align:center;padding:40px}
      h1{font-size:22px}p{color:#64748b}</style>
    </head><body><h1>${safeTitle}</h1><p>Aucune donnée à imprimer</p></body></html>`;
}
