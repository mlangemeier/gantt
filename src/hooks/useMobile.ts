import { useState, useEffect } from 'react';

/**
 * Hook to detect mobile viewport
 */
export const useMobile = (breakpoint: number = 768): boolean => {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < breakpoint;
    }
    return false;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < breakpoint);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [breakpoint]);

  return isMobile;
};

/**
 * Hook to get responsive DAY_WIDTH
 */
export const useResponsiveDayWidth = (): number => {
  const isMobile = useMobile();
  return isMobile ? 28 : 38;
};

/**
 * Hook to get responsive ROW_HEIGHT
 */
export const useResponsiveRowHeight = (): number => {
  const isMobile = useMobile();
  return isMobile ? 44 : 40;
};