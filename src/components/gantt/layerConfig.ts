import type { LayerType } from './types';

export const LAYER_CONFIG: Record<
  LayerType,
  { label: string; cssVar: string; opacity: number; order: number }
> = {
  theoretique: { label: 'Théorique', cssVar: '--gantt-theorique', opacity: 1.0, order: 0 },
  reel: { label: 'Réel', cssVar: '--gantt-reel', opacity: 0.35, order: 1 },
};
