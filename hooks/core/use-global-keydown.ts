import { useEffect } from 'react';

interface UseGlobalKeydownOptions {
  enabled?: boolean;
  handler: (event: KeyboardEvent) => void;
}

const IME_KEY_CODE = 229;

export const useGlobalKeydown = ({ enabled = true, handler }: UseGlobalKeydownOptions) => {
  useEffect(() => {
    if (!enabled) return;
    const listener = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === IME_KEY_CODE || event.defaultPrevented) return;
      handler(event);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [enabled, handler]);
};
