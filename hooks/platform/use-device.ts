import { useCallback, useSyncExternalStore } from 'react';

const PHONE_QUERY = '(max-width: 639px), (pointer: coarse) and (max-height: 500px)';
const TOUCH_QUERY = '(pointer: coarse)';

const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
};

export const useDevice = () => {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const isTouch = useMediaQuery(TOUCH_QUERY);
  return { isPhone, usesNativeEditor: isPhone && isTouch };
};
