import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';

export const useDrag = (onMove: (event: PointerEvent) => void) => {
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isDragging) return;
    const stop = () => setIsDragging(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, [isDragging, onMove]);

  const startDrag = useCallback((event: ReactPointerEvent) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  return { isDragging, startDrag };
};
