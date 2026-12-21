interface ProgressCircleProps {
  progress: number | null;
  size?: number;
  label: string;
  className?: string;
}

export const ProgressCircle = ({ progress, size = 32, label, className }: ProgressCircleProps) => {
  const normalizedProgress =
    progress === null || !Number.isFinite(progress) ? 0 : Math.min(100, Math.max(0, progress));
  const strokeWidth = size < 30 ? 3 : 3.5;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - normalizedProgress / 100);

  return (
    <svg
      className={`shrink-0 ${className ?? ''}`}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${label} : ${Math.round(normalizedProgress)}%`}
    >
      <title>{`${label} : ${Math.round(normalizedProgress)}%`}</title>
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="#d1d5db"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="#14b8a6"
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
        fill="#0f766e"
        fontSize={size * 0.3}
        fontWeight="700"
      >
        {Math.round(normalizedProgress)}%
      </text>
    </svg>
  );
};
