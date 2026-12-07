'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  X,
  Download,
  Smartphone,
  Monitor,
  CheckCircle2,
  Zap,
  WifiOff,
  RefreshCw,
  Share,
  PlusSquare,
  ChevronRight,
  Laptop,
  Apple,
  Chrome,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePWA } from '@/hooks/platform/use-pwa';
import { useMounted } from '@/hooks/core/use-mounted';
import { safeLocalStorageGet, safeLocalStorageSet } from '@/lib/utils';

declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

const benefitIcons = [Zap, WifiOff, RefreshCw] as const;
const benefitKeys = ['fastStartup', 'offline', 'autoUpdate'] as const;

export const PWAInstallPrompt = () => {
  const { t } = useTranslation();
  const { isInstalled, canInstall, triggerInstall, platform, browser } = usePWA();
  const [showPrompt, setShowPrompt] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [installStep, setInstallStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const mounted = useMounted();

  const isIOS = platform === 'ios';
  const isMac = platform === 'macos';
  const isDesktop = platform === 'windows' || platform === 'macos' || platform === 'linux';

  useEffect(() => {
    if (!mounted || isInstalled) return;

    // 前回非表示にしてから24時間経過していなければ表示しない
    const lastDismissed = safeLocalStorageGet('pwa-prompt-dismissed');
    if (lastDismissed) {
      const dismissedTime = parseInt(lastDismissed, 10);
      if (Date.now() - dismissedTime < 24 * 60 * 60 * 1000) {
        return;
      }
    }

    // インストール可能な場合、遅延表示
    if (canInstall) {
      const timer = setTimeout(() => {
        setShowPrompt(true);
        setIsAnimating(true);
      }, 2000);
      return () => clearTimeout(timer);
    }

    // iOS/Safariの場合、初回訪問時にインストール案内を表示
    if (isIOS && browser === 'safari' && !safeLocalStorageGet('ios-install-shown')) {
      const timer = setTimeout(() => {
        setShowPrompt(true);
        setIsAnimating(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [mounted, isInstalled, canInstall, isIOS, browser]);

  const handleInstall = useCallback(async () => {
    if (isIOS || (isMac && browser === 'safari')) {
      setShowInstructions(true);
      safeLocalStorageSet('ios-install-shown', 'true');
      return;
    }

    const result = await triggerInstall();
    if (result !== 'unavailable') {
      setShowPrompt(false);
    }
  }, [isIOS, isMac, browser, triggerInstall]);

  const handleDismiss = useCallback(() => {
    setIsAnimating(false);
    setTimeout(() => {
      setShowPrompt(false);
      setShowInstructions(false);
    }, 200);
    safeLocalStorageSet('pwa-prompt-dismissed', Date.now().toString());
  }, []);

  const handleNextStep = useCallback(() => {
    setInstallStep((prev) => prev + 1);
  }, []);

  // インストール済み or 非表示の場合は何も表示しない
  if (!mounted || isInstalled || !showPrompt) return null;

  // プラットフォーム別インストール手順
  const getInstructions = () => {
    const stepIcons = [Share, PlusSquare, CheckCircle2];
    if (isIOS) {
      return stepIcons.map((icon, idx) => ({
        icon,
        title: t(`pwa.ios.step${idx + 1}.title`),
        description: t(`pwa.ios.step${idx + 1}.description`),
        highlight: t(`pwa.ios.step${idx + 1}.highlight`),
      }));
    }

    if (isMac && browser === 'safari') {
      return stepIcons.map((icon, idx) => ({
        icon,
        title: t(`pwa.mac.step${idx + 1}.title`),
        description: t(`pwa.mac.step${idx + 1}.description`),
        highlight: t(`pwa.mac.step${idx + 1}.highlight`),
      }));
    }

    return [];
  };

  const instructions = getInstructions();

  if (showInstructions) {
    return (
      <div
        className={cn(
          'fixed inset-0 z-[100] flex items-end sm:items-center justify-center',
          'bg-black/45',
          'transition-opacity duration-150',
          isAnimating ? 'opacity-100' : 'opacity-0'
        )}
        onClick={(e) => e.target === e.currentTarget && handleDismiss()}
      >
        <div
          className={cn(
            'bg-popover border w-full max-w-md mx-4 sm:mx-auto',
            'rounded-t-xl sm:rounded-md shadow-lg',
            'transition-opacity duration-150',
            isAnimating ? 'opacity-100' : 'opacity-0'
          )}
        >
          <div className="relative px-5 pt-5 pb-3 border-b">
            <div className="sm:hidden absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 bg-muted-foreground/30 rounded-full" />

            <div className="flex items-start justify-between mt-2 sm:mt-0">
              <div className="flex items-center gap-2.5">
                {isIOS ? (
                  <Apple className="h-5 w-5 text-foreground" />
                ) : (
                  <Laptop className="h-5 w-5 text-foreground" />
                )}
                <div>
                  <h3 className="text-sm font-semibold">
                    {isIOS ? t('pwa.ios.title') : t('pwa.mac.title')}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {isIOS ? t('pwa.ios.steps') : t('pwa.mac.steps')}
                  </p>
                </div>
              </div>
              <button
                onClick={handleDismiss}
                className="p-1.5 -mr-1.5 rounded hover:bg-accent transition-colors"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          </div>

          <div className="px-5 pt-4">
            <div className="flex items-center gap-1.5">
              {instructions.map((_, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'h-0.5 flex-1 rounded-full transition-colors duration-200',
                    idx <= installStep ? 'bg-foreground' : 'bg-border'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="px-5 py-6">
            {instructions[installStep] && (
              <div key={installStep} className="flex flex-col items-center text-center space-y-3">
                <div className="w-12 h-12 rounded-md border bg-muted/50 flex items-center justify-center">
                  {(() => {
                    const Icon = instructions[installStep].icon;
                    return <Icon className="h-5 w-5 text-foreground" strokeWidth={1.6} />;
                  })()}
                </div>
                <div>
                  <p className="text-base font-semibold mb-1">{instructions[installStep].title}</p>
                  <p className="text-xs text-muted-foreground">
                    {instructions[installStep].description}
                  </p>
                  {instructions[installStep].highlight && (
                    <p className="text-xs text-foreground/80 mt-2">
                      {instructions[installStep].highlight}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="px-5 pb-5 pt-2 flex flex-col gap-2">
            {installStep < instructions.length - 1 ? (
              <button
                onClick={handleNextStep}
                className="w-full py-2.5 bg-primary text-primary-foreground rounded-md font-medium text-sm flex items-center justify-center gap-1.5 hover:bg-primary/90 transition-colors"
              >
                {t('pwa.install.next')}
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={handleDismiss}
                className="w-full py-2.5 bg-primary text-primary-foreground rounded-md font-medium text-sm hover:bg-primary/90 transition-colors"
              >
                {t('pwa.install.done')}
              </button>
            )}
            <button
              onClick={handleDismiss}
              className="w-full py-2 text-muted-foreground text-xs font-medium hover:text-foreground transition-colors"
            >
              {t('pwa.install.laterInstall')}
            </button>
          </div>

          <div className="h-safe-area-inset-bottom" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'fixed z-[100]',
        isDesktop
          ? 'bottom-5 right-5 w-[340px]'
          : 'bottom-0 left-0 right-0 pb-safe-area-inset-bottom',
        'transition-opacity duration-150',
        isAnimating ? 'opacity-100' : 'opacity-0'
      )}
    >
      <div
        className={cn(
          'bg-popover shadow-lg',
          isDesktop ? 'rounded-md border' : 'rounded-t-xl border-t',
          'overflow-hidden'
        )}
      >
        {!isDesktop && (
          <div className="pt-2.5 pb-1 flex justify-center">
            <div className="w-10 h-1 bg-muted-foreground/30 rounded-full" />
          </div>
        )}

        <div className="p-4">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-9 h-9 rounded-md border bg-muted/50 flex items-center justify-center shrink-0">
              <Download className="h-4 w-4 text-foreground" strokeWidth={1.6} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm leading-tight">{t('pwa.install.title')}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isDesktop ? t('pwa.install.desktop') : t('pwa.install.mobile')}
              </p>
            </div>
            <button
              onClick={handleDismiss}
              className="p-1 -mr-1 -mt-1 rounded hover:bg-accent transition-colors"
              aria-label={t('common.close')}
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 py-2.5 mb-3 border-y border-border/70">
            {benefitKeys.map((key, idx) => {
              const Icon = benefitIcons[idx];
              return (
                <div
                  key={key}
                  className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                  <span>{t(`pwa.benefits.${key}.label`)}</span>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleDismiss}
              className="flex-1 py-2 text-xs font-medium rounded-md border border-border hover:bg-accent transition-colors"
            >
              {t('pwa.install.later')}
            </button>
            <button
              onClick={handleInstall}
              className="flex-1 py-2 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center justify-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              {t('pwa.install.button')}
            </button>
          </div>

          <p className="text-[11px] text-center text-muted-foreground mt-3 flex items-center justify-center gap-1.5">
            {isIOS && <Apple className="h-3 w-3" />}
            {browser === 'chrome' && <Chrome className="h-3 w-3" />}
            {isDesktop && !isIOS && <Monitor className="h-3 w-3" />}
            {!isDesktop && !isIOS && <Smartphone className="h-3 w-3" />}
            {isIOS
              ? t('pwa.browser.safari')
              : isDesktop
                ? t(`pwa.browser.${['chrome', 'edge'].includes(browser) ? browser : 'default'}`)
                : t('pwa.browser.default')}
          </p>
        </div>
      </div>
    </div>
  );
};

export const OfflineIndicator = () => {
  const { t } = useTranslation();
  const { isOnline } = usePWA();
  const [showReconnected, setShowReconnected] = useState(false);
  const mounted = useMounted();
  const isOnlineRef = useRef(isOnline);

  useEffect(() => {
    if (!mounted) return;

    if (!isOnlineRef.current && isOnline) {
      setShowReconnected(true);
      const timer = setTimeout(() => setShowReconnected(false), 3000);
      isOnlineRef.current = isOnline;
      return () => clearTimeout(timer);
    }

    isOnlineRef.current = isOnline;
  }, [isOnline, mounted]);

  if (!mounted) return null;

  if (showReconnected) {
    return (
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in duration-150">
        <div className="bg-popover border text-foreground px-3 py-1.5 rounded-md shadow-md flex items-center gap-2 text-xs font-medium">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          {t('pwa.status.online')}
        </div>
      </div>
    );
  }

  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in duration-150">
      <div className="bg-popover border text-foreground px-3 py-1.5 rounded-md shadow-md flex items-center gap-2 text-xs font-medium">
        <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
        {t('pwa.status.offline')}
      </div>
    </div>
  );
};

export const UpdateNotification = () => {
  const { t } = useTranslation();
  const { hasUpdate, applyUpdate } = usePWA();
  const [isUpdating, setIsUpdating] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const handleUpdate = useCallback(() => {
    setIsUpdating(true);
    applyUpdate();
    setTimeout(() => {
      window.location.reload();
    }, 500);
  }, [applyUpdate]);

  const handleDismiss = useCallback(() => {
    setDismissed(true);
  }, []);

  if (!hasUpdate || dismissed) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in duration-150">
      <div className="bg-popover text-popover-foreground border rounded-md shadow-md px-4 py-3 flex items-center gap-3">
        <RefreshCw className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.6} />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold">{t('pwa.update.available')}</p>
          <p className="text-xs text-muted-foreground">{t('pwa.update.description')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDismiss}
            className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {t('pwa.update.later')}
          </button>
          <button
            onClick={handleUpdate}
            disabled={isUpdating}
            className="px-3 py-1.5 bg-primary text-primary-foreground rounded-md font-medium text-xs hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-1.5"
          >
            {isUpdating ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                {t('pwa.update.updating')}
              </>
            ) : (
              t('pwa.update.now')
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
