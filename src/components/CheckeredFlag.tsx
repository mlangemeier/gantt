interface CheckeredFlagProps {
  width?: number;
  height?: number;
  className?: string;
  poleColor?: string;
  flagBgColor?: string;
  flagStrokeColor?: string;
  checkeredColor?: string;
}

export const CheckeredFlag = ({
  width = 18,
  height = 22,
  className,
  poleColor = 'hsl(var(--color-destructive))',
  flagBgColor = 'white',
  flagStrokeColor = 'hsl(var(--color-destructive-hover))',
  checkeredColor = 'hsl(var(--color-destructive))',
}: CheckeredFlagProps) => (
  <svg className={className} width={width} height={height} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 22V3" fill="none" stroke={poleColor} strokeWidth="2" />
    <path d="M5 4h15v12H5z" fill={flagBgColor} stroke={flagStrokeColor} strokeWidth="1" />
    <path d="M5 4h5v4H5zm10 0h5v4h-5zM10 8h5v4h-5zM5 12h5v4H5zm10 0h5v4h-5z" fill={checkeredColor} />
  </svg>
);
