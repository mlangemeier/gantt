import { useEffect, useRef } from 'react';

export function useScrollSync() {
  const headerScrollRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    const headerContainer = headerScrollRef.current;
    if (!scrollContainer || !headerContainer) return;

    const handleScroll = () => {
      headerContainer.scrollLeft = scrollContainer.scrollLeft;
    };

    scrollContainer.addEventListener('scroll', handleScroll);
    return () => scrollContainer.removeEventListener('scroll', handleScroll);
  }, []);

  return { headerScrollRef, scrollContainerRef };
}
