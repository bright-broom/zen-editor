import { isNativeApp } from '@/lib/native/platform';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface StandaloneNavigator extends Navigator {
  standalone?: boolean;
}

type Platform = 'ios' | 'android' | 'windows' | 'macos' | 'other';
type ManualGuide = 'iosSteps' | 'macSteps';

const PLATFORM_PATTERNS: Array<[Platform, RegExp]> = [
  ['ios', /iphone|ipad|ipod/i],
  ['android', /android/i],
  ['windows', /windows/i],
  ['macos', /macintosh/i],
];

const platform =
  PLATFORM_PATTERNS.find(([, pattern]) => pattern.test(navigator.userAgent))?.[0] ?? 'other';

const isSafari =
  /safari/i.test(navigator.userAgent) && !/chrome|chromium|android/i.test(navigator.userAgent);

const getManualGuide = (): ManualGuide | null => {
  if (isNativeApp) return null;
  if (platform === 'ios') return 'iosSteps';
  return platform === 'macos' && isSafari ? 'macSteps' : null;
};

const isRunningInstalled = (): boolean =>
  isNativeApp ||
  window.matchMedia('(display-mode: standalone), (display-mode: window-controls-overlay)')
    .matches ||
  (navigator as StandaloneNavigator).standalone === true;

let installPrompt: BeforeInstallPromptEvent | null = null;
let notifyPromptChange: () => void = () => {};

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event as BeforeInstallPromptEvent;
  notifyPromptChange();
});

export const usePWAManager = () => {
  const [isInstalled, setIsInstalled] = useState(isRunningInstalled);
  const [canPrompt, setCanPrompt] = useState(installPrompt !== null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    notifyPromptChange = () => setCanPrompt(installPrompt !== null);
    notifyPromptChange();
    const handleInstalled = () => {
      installPrompt = null;
      setCanPrompt(false);
      setIsInstalled(true);
    };
    const updateOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      notifyPromptChange = () => {};
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  useEffect(() => {
    if (isNativeApp || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const { serviceWorker } = navigator;
    const hadController = serviceWorker.controller !== null;
    let isReloading = false;

    const handleControllerChange = () => {
      if (isReloading || !hadController) return;
      isReloading = true;
      window.location.reload();
    };

    serviceWorker.addEventListener('controllerchange', handleControllerChange);
    serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (registration.waiting && hadController) setWaitingWorker(registration.waiting);
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!serviceWorker.controller) return;
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed') setWaitingWorker(worker);
          });
        });
      })
      .catch((error) => console.warn('[PWA] Service worker registration failed:', error));
    return () => serviceWorker.removeEventListener('controllerchange', handleControllerChange);
  }, []);

  const applyUpdate = useCallback(
    () => waitingWorker?.postMessage({ type: 'SKIP_WAITING' }),
    [waitingWorker]
  );

  const triggerInstall = useCallback(async () => {
    const prompt = installPrompt;
    if (!prompt) return;
    installPrompt = null;
    setCanPrompt(false);
    await prompt.prompt();
    if ((await prompt.userChoice).outcome === 'accepted') setIsInstalled(true);
  }, []);

  return {
    isInstalled,
    isOnline,
    hasUpdate: waitingWorker !== null,
    applyUpdate,
    canPrompt: canPrompt && !isInstalled,
    manualGuide: getManualGuide(),
    triggerInstall,
    platform,
  };
};

export const PWAContext = createContext<ReturnType<typeof usePWAManager> | null>(null);

export const usePWA = () => {
  const context = useContext(PWAContext);
  if (!context) throw new Error('usePWA must be used within a PWAProvider');
  return context;
};
