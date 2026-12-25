import { useEffect, useState } from 'react';

const KEYBOARD_MIN_HEIGHT = 150;

const isEditable = (element: Element | null): boolean =>
  element instanceof HTMLElement && element.matches('input, textarea, [contenteditable="true"]');

export const useViewport = (enabled: boolean) => {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    if (!enabled || !viewport) return;
    let width = viewport.width;
    let fullHeight = viewport.height;

    const update = () => {
      if (viewport.width !== width) {
        width = viewport.width;
        fullHeight = viewport.height;
      }
      fullHeight = Math.max(fullHeight, viewport.height);
      root.style.setProperty('--viewport-height', `${viewport.height}px`);
      root.style.setProperty('--viewport-top', `${viewport.offsetTop}px`);
      setIsKeyboardOpen(
        fullHeight - viewport.height > KEYBOARD_MIN_HEIGHT && isEditable(document.activeElement)
      );
    };

    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      root.style.removeProperty('--viewport-height');
      root.style.removeProperty('--viewport-top');
      setIsKeyboardOpen(false);
    };
  }, [enabled]);

  return { isKeyboardOpen };
};
