import * as ToastPrimitive from '@radix-ui/react-toast';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { dismissToast, useToastStore } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

export const Toaster = () => {
  const { t } = useTranslation();
  const current = useToastStore((state) => state.current);

  return (
    <ToastPrimitive.Provider swipeDirection="right" label={t('accessibility.notification')}>
      {current && (
        <ToastPrimitive.Root
          key={current.id}
          open={current.isOpen}
          duration={current.duration}
          onOpenChange={(isOpen) => {
            if (!isOpen) dismissToast(current.id);
          }}
          className={cn(
            'pointer-events-auto flex items-center gap-3 rounded-lg border bg-popover py-2 pl-4 pr-2 text-sm text-popover-foreground shadow-lg animate-in fade-in-0 data-[swipe=end]:animate-out data-[state=closed]:hidden',
            current.variant === 'destructive' &&
              'border-transparent bg-destructive text-destructive-foreground'
          )}
        >
          <div className="min-w-0 flex-1 py-1">
            <ToastPrimitive.Title className="font-bold">{current.title}</ToastPrimitive.Title>
            {current.description && (
              <ToastPrimitive.Description className="truncate opacity-85">
                {current.description}
              </ToastPrimitive.Description>
            )}
          </div>
          {current.action}
          <ToastPrimitive.Close
            aria-label={t('common.close')}
            className="hover-tint flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      )}
      <ToastPrimitive.Viewport className="pointer-events-none fixed inset-x-3 top-[calc(var(--viewport-top)+var(--viewport-height)-10rem)] z-50 outline-none sm:inset-x-auto sm:bottom-10 sm:right-4 sm:top-auto sm:w-96" />
    </ToastPrimitive.Provider>
  );
};
