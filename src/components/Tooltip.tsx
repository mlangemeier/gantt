import { useState, useRef, useEffect, Children, isValidElement, cloneElement } from 'react';

interface TooltipProps {
  content: string;
  children: React.ReactElement;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
}

export const Tooltip = ({
  content,
  children,
  position = 'top',
  delay = 200,
}: TooltipProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const tooltipRef = useRef<HTMLDivElement>(null);
  const childRef = useRef<HTMLElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Get the single child element
  const childArray = Children.toArray(children);
  const child = childArray[0] as React.ReactElement;

  const showTooltip = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setIsVisible(true);
      updatePosition();
    }, delay);
  };

  const hideTooltip = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsVisible(false);
  };

  const updatePosition = () => {
    if (!childRef.current || !tooltipRef.current) return;

    const rect = childRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const offset = 8;

    let top = 0;
    let left = 0;

    switch (position) {
      case 'top':
        top = rect.top - tooltipRect.height - offset;
        left = rect.left + (rect.width - tooltipRect.width) / 2;
        break;
      case 'bottom':
        top = rect.bottom + offset;
        left = rect.left + (rect.width - tooltipRect.width) / 2;
        break;
      case 'left':
        top = rect.top + (rect.height - tooltipRect.height) / 2;
        left = rect.left - tooltipRect.width - offset;
        break;
      case 'right':
        top = rect.top + (rect.height - tooltipRect.height) / 2;
        left = rect.right + offset;
        break;
    }

    // Keep within viewport
    const padding = 8;
    top = Math.max(padding, Math.min(top, window.innerHeight - tooltipRect.height - padding));
    left = Math.max(padding, Math.min(left, window.innerWidth - tooltipRect.width - padding));

    setTooltipPosition({ top, left });
  };

  useEffect(() => {
    if (isVisible) {
      updatePosition();
      window.addEventListener('scroll', updatePosition, { passive: true });
      window.addEventListener('resize', updatePosition);
      return () => {
        window.removeEventListener('scroll', updatePosition);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [isVisible, position]);

  // Wrap child with event handlers
  const childWithHandlers = isValidElement(child)
    ? cloneElement(child, {
        ref: childRef,
        onMouseEnter: showTooltip,
        onMouseLeave: hideTooltip,
        onFocus: showTooltip,
        onBlur: hideTooltip,
      } as React.HTMLAttributes<HTMLElement>)
    : child;

  return (
    <>
      {childWithHandlers}
      {isVisible && (
        <div
          ref={tooltipRef}
          className="absolute z-50 px-3 py-1.5 text-xs font-medium text-white bg-gray-900 rounded-lg shadow-lg pointer-events-none animate-fade-in"
          style={{ top: tooltipPosition.top, left: tooltipPosition.left }}
          role="tooltip"
        >
          {content}
          <div
            className="absolute w-0 h-0 border-4 border-transparent"
            style={{
              ...getArrowStyles(position),
            }}
          />
        </div>
      )}
    </>
  );
};

const getArrowStyles = (position: string) => {
  switch (position) {
    case 'top':
      return { bottom: -8, left: '50%', transform: 'translateX(-50%)', borderTopColor: '#1f2937' };
    case 'bottom':
      return { top: -8, left: '50%', transform: 'translateX(-50%)', borderBottomColor: '#1f2937' };
    case 'left':
      return { right: -8, top: '50%', transform: 'translateY(-50%)', borderLeftColor: '#1f2937' };
    case 'right':
      return { left: -8, top: '50%', transform: 'translateY(-50%)', borderRightColor: '#1f2937' };
    default:
      return {};
  }
};