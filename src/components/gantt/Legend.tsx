import type { LayerType } from './types';
import { LAYER_CONFIG } from './layerConfig';

export const Legend = () => (
  <div className="flex flex-wrap gap-5 px-1 py-3">
    {(Object.entries(LAYER_CONFIG) as [LayerType, typeof LAYER_CONFIG.theoretique][]).map(
      ([key, config]) => (
        <div key={key} className="flex items-center gap-2">
          <div
            className="w-7 h-4 rounded-sm"
            style={{
              backgroundColor: `hsl(var(${config.cssVar}))`,
              opacity: config.opacity,
            }}
          />
          <span className="text-xs font-medium text-muted-foreground">{config.label}</span>
        </div>
      )
    )}
  </div>
);
