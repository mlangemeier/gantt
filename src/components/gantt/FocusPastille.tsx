import { useState, useRef, useCallback } from 'react';
import { useGanttContext } from './useGanttContext';

export const FocusPastille = () => {
  const {
    focusDate,
    setFocusDate,
    startDate,
    dayWidth,
    totalWidth,
    scrollContainerRef,
    dateRange,
  } = useGanttContext();

  const [isDragging, setIsDragging] = useState(false);
  const [dragX, setDragX] = useState<number | null>(null);
  const [dragTop, setDragTop] = useState<number | null>(null);
  const pointerOffsetX = useRef(0);
  const hasDraggedRef = useRef(false); // Track if a drag actually occurred
  const attachedDate = focusDate;
  const isDocked = attachedDate === null;

  // Click handler: toggle on/off or place on today/center when activating
  const handleClick = useCallback((e: React.MouseEvent) => {
    // Ignore click if a drag occurred
    if (hasDraggedRef.current) {
      hasDraggedRef.current = false; // Reset for next time
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    if (isDocked) {
      // Activate: place on today if visible, otherwise center of visible range
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const visibleStart = dateRange.start;
      const visibleEnd = dateRange.end;

      let targetDate: Date;
      if (today >= visibleStart && today <= visibleEnd) {
        targetDate = today;
      } else {
        // Center of visible range
        const midTime = visibleStart.getTime() + (visibleEnd.getTime() - visibleStart.getTime()) / 2;
        targetDate = new Date(midTime);
        targetDate.setHours(0, 0, 0, 0);
      }
      setFocusDate(targetDate);
    } else {
      // Deactivate
      setFocusDate(null);
    }
  }, [isDocked, setFocusDate, dateRange]);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    hasDraggedRef.current = false; // Reset drag flag
    const bounds = e.currentTarget.getBoundingClientRect();
    setIsDragging(true);
    setDragX(bounds.left);
    setDragTop(bounds.top);
    pointerOffsetX.current = e.clientX - bounds.left;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    hasDraggedRef.current = true; // Mark that a drag occurred
    setDragX(e.clientX - pointerOffsetX.current);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    setDragX(null);
    setDragTop(null);

    const container = scrollContainerRef.current;
    if (!container) {
      setFocusDate(null);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const relativeX = e.clientX - containerRect.left + container.scrollLeft;
    const dayIndex = Math.floor(relativeX / dayWidth);

    if (dayIndex >= 0 && dayIndex < Math.floor(totalWidth / dayWidth)) {
      const targetDate = new Date(startDate);
      targetDate.setDate(targetDate.getDate() + dayIndex);
      targetDate.setHours(0, 0, 0, 0);
      setFocusDate(targetDate);
    } else {
      setFocusDate(null);
    }
  };

  return (
    <div
      className="focus-pastille-container"
      style={{
        position: isDragging ? 'fixed' : 'relative',
        left: isDragging && dragX !== null ? dragX : undefined,
        top: isDragging && dragTop !== null ? dragTop : undefined,
        zIndex: isDragging ? 9999 : 10,
        cursor: isDragging ? 'grabbing' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        userSelect: 'none',
        touchAction: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleClick}
    >
      <div
        style={{
          width: '24px',
          height: '24px',
          borderRadius: '50%',
          backgroundColor: isDocked ? '#9ca3af' : '#f97316',
          border: '3px solid white',
          boxShadow: isDocked
            ? '0 2px 8px rgba(107, 114, 128, 0.25)'
            : '0 2px 8px rgba(249, 115, 22, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          flexShrink: 0,
          transition: 'background-color 0.2s, box-shadow 0.2s',
        }}
        title={
          isDocked
            ? 'Repère de date désactivé — cliquer pour activer (aujourd\'hui), glisser pour positionner'
            : `Repère de date actif — ${attachedDate?.toLocaleDateString('fr-FR')} — cliquer pour désactiver`
        }
        role="button"
        tabIndex={0}
        aria-label={
          isDocked
            ? 'Repère de date désactivé, cliquer pour activer'
            : `Repère de date actif au ${attachedDate?.toLocaleDateString('fr-FR')}, cliquer pour désactiver`
        }
        aria-pressed={!isDocked}
      >
        {!isDocked && (
          <div
            className="pastille-halo"
            style={{
              position: 'absolute',
              inset: '-4px',
              borderRadius: '50%',
              backgroundColor: 'rgba(249, 115, 22, 0.3)',
            }}
          />
        )}
      </div>
    </div>
  );
};
