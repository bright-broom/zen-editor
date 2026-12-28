import { useCallback, useSyncExternalStore } from 'react';
import { isNativeApp } from '@/lib/native/platform';
import { PHONE_QUERY, TOUCH_QUERY } from '@/lib/utils/platform';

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
  return { isPhone, usesNativeEditor: isTouch && (isPhone || isNativeApp) };
};
