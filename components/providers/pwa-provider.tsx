import type { ReactNode } from 'react';
import { PwaNotices } from '@/components/pwa/pwa-notices';
import { PWAContext, usePWAManager } from '@/hooks/platform/use-pwa';

export const PWAProvider = ({ children }: { children: ReactNode }) => (
  <PWAContext.Provider value={usePWAManager()}>
    {children}
    <PwaNotices />
  </PWAContext.Provider>
);
