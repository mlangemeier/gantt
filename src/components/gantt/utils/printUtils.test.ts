import { describe, expect, it } from 'vitest';
import type { Project, Task } from '../types';
import { generatePrintHTML } from './printUtils';

describe('generatePrintHTML', () => {
  it('prints the global project and every task, including collapsed subtasks, across pages', () => {
    const project: Project = {
      id: 'project-1',
      name: 'Design & delivery',
      collapsed: true,
      startLayerIds: ['layer-1'],
      finishLayerIds: ['layer-1', 'subtask-layer'],
    };
    const layer = {
      id: 'layer-1',
      type: 'reel' as const,
      startDate: new Date(2026, 9, 1),
      endDate: new Date(2026, 11, 22),
      progress: 50,
      resources: ['Jean Dupont', 'Marie Martin'],
    };
    const tasks: Task[] = [
      {
        id: 'task-1',
        name: '<Planning>',
        projectId: project.id,
        layers: [layer],
        subtaskCollapsed: true,
      },
      {
        id: 'subtask-1',
        name: 'Subtask visible in print',
        projectId: project.id,
        parentId: 'task-1',
        layers: [{ ...layer, id: 'subtask-layer', endDate: new Date(2026, 11, 10) }],
      },
      ...Array.from({ length: 22 }, (_, index): Task => ({
        id: `task-${index + 2}`,
        name: `Task ${index + 2}`,
        projectId: project.id,
        layers: [{ ...layer, id: `layer-${index + 2}` }],
      })),
    ];

    const html = generatePrintHTML(
      tasks,
      [project],
      {
        paperSize: 'A4',
        orientation: 'landscape',
        includeProjectNames: true,
        includeProgress: true,
      },
      'Planning',
      true
    );

    expect(html).toContain('Projet global');
    expect(html).toContain('Design &amp; delivery');
    expect(html).toContain('&lt;Planning&gt;');
    expect(html).toContain('Subtask visible in print');
    expect(html.match(/class="print-page"/g)).toHaveLength(2);
    expect(html).toContain('global-bar');
    expect(html).toContain('bar-real');
    expect(html.match(/class="print-progress-circle"/g)).toHaveLength(26);
    expect(html).toContain('class="print-sidebar-count">(23)</span>');
    expect(html.match(/class="print-sidebar-flags"/g)).toHaveLength(2);
    expect(html).toContain('class="print-safety-badge"');
    expect(html).toContain('Jean Dupont, Marie Martin');
    expect(html).toContain('marker-start');
    expect(html).toContain('marker-finish');
    expect(html.match(/class="print-safety-margin"/g)).toHaveLength(2);
    expect(html).toContain('Marge de sécurité');
    expect(html).toContain('Fin — Design &amp; delivery — 29/12/2026');
    expect(html).toContain('Fin — Design &amp; delivery — 10/12/2026');
    expect(html.match(/\.bar-resource\s*\{([^}]*)\}/)?.[1]).not.toMatch(/background\s*:/);
  });
});
