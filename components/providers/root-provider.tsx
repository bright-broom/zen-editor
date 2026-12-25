import type { ReactNode } from 'react';
import { LanguageSync } from '@/components/layout/language-sync';
import { LiveAnnouncer } from '@/components/layout/live-announcer';
import { SkipLink } from '@/components/layout/skip-link';
import { PWAProvider } from '@/components/providers/pwa-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';

export const RootProvider = ({ children }: { children: ReactNode }) => (
  <ThemeProvider>
    <TooltipProvider delayDuration={400}>
      <SkipLink />
      <LanguageSync />
      <PWAProvider>{children}</PWAProvider>
      <Toaster />
      <LiveAnnouncer />
    </TooltipProvider>
  </ThemeProvider>
);
