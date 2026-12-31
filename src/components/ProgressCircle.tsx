interface ProgressCircleProps {
  progress: number | null;
  size?: number;
  label: string;
  className?: string;
  /** Texte au centre (ex. "N.A.") — si défini, remplace le % */
  centerLabel?: string;
  /** Style rouge pour tâche non utile */
  variant?: 'default' | 'not-useful';
}

export const ProgressCircle = ({
  progress,
  size = 32,
  label,
  className,
  centerLabel,
  variant = 'default',
}: ProgressCircleProps) => {
  const isNotUseful = variant === 'not-useful';
  const normalizedProgress =
    isNotUseful || progress === null || !Number.isFinite(progress)
      ? 0
      : Math.min(100, Math.max(0, progress));
  const strokeWidth = size < 30 ? 3 : 3.5;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Non utile : anneau rouge complet (pas d'arc de progression)
  const dashOffset = isNotUseful ? 0 : circumference * (1 - normalizedProgress / 100);
  const trackStroke = isNotUseful ? '#fecaca' : '#d1d5db';
  const progressStroke = isNotUseful ? '#ef4444' : '#14b8a6';
  const textFill = isNotUseful ? '#b91c1c' : '#0f766e';
  const display = centerLabel ?? (isNotUseful ? 'N.A.' : `${Math.round(normalizedProgress)}%`);
  const ariaValue = centerLabel || isNotUseful ? 'N.A.' : `${Math.round(normalizedProgress)}%`;

  return (
    <svg
      className={`shrink-0 ${className ?? ''}`}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${label} : ${ariaValue}`}
    >
      <title>{`${label} : ${ariaValue}`}</title>
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={trackStroke}
        strokeWidth={strokeWidth}
      />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={progressStroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform={`rotate(-90 ${center} ${center})`}
      />
      <text
        x={center}
        y={center}
        textAnchor="middle"
        dominantBaseline="central"
        fill={textFill}
        fontSize={isNotUseful || centerLabel ? size * 0.26 : size * 0.3}
        fontWeight="700"
      >
        {display}
      </text>
    </svg>
  );
};
