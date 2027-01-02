import type { Task } from './gantt/types';
import { getTaskProgressCircles } from './gantt/utils/layoutUtils';
import { ProgressCircle } from './ProgressCircle';

interface TaskProgressCirclesProps {
  task: Task;
  tasks: Task[];
}

export const TaskProgressCircles = ({ task, tasks }: TaskProgressCirclesProps) => {
  const progressCircles = getTaskProgressCircles(task, tasks);

  return (
    <span
      className="ml-1 inline-flex shrink-0 items-center gap-1"
      onClick={event => event.stopPropagation()}
    >
      {progressCircles.map((circle, index) => {
        const layer = task.layers.find(item => item.id === circle.id);
        const isNotUseful = !!layer?.notUseful;

        let label = `Progression de ${task.name}`;
        if (isNotUseful) {
          label = `${task.name} — calque non utile (N.A.)`;
        } else if (circle.source === 'theorique') {
          label = `Prévision théorique de ${task.name}`;
          const theoreticalLayerIndex = progressCircles
            .slice(0, index + 1)
            .filter(indicator => indicator.source === 'theorique').length;
          if (theoreticalLayerIndex > 1) {
            label = `Prévision théorique ${theoreticalLayerIndex} de ${task.name}`;
          }
        } else if (circle.source === 'reel') {
          const realLayerIndex = progressCircles
            .slice(0, index + 1)
            .filter(
              indicator =>
                indicator.source === 'reel' &&
                !task.layers.find(l => l.id === indicator.id)?.notUseful
            ).length;
          if (realLayerIndex > 1) {
            label = `Progression réelle ${realLayerIndex} de ${task.name}`;
          }
        }

        return (
          <ProgressCircle
            key={circle.id}
            progress={isNotUseful ? 0 : circle.progress}
            label={label}
            variant={isNotUseful ? 'not-useful' : 'default'}
            centerLabel={isNotUseful ? 'N.A.' : undefined}
          />
        );
      })}
    </span>
  );
};
