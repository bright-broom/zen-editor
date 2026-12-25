import type { KeyboardEvent, ReactNode } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { useFocusTrap } from '@/hooks/core/use-focus-trap';
import { useDevice } from '@/hooks/platform/use-device';
import { cn } from '@/lib/utils';

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  headerAction?: ReactNode;
  placement?: 'side' | 'center';
  hideTitle?: boolean;
}

const PLACEMENTS = {
  phone:
    'inset-x-0 bottom-0 max-h-[88%] rounded-t-2xl border-t pb-[env(safe-area-inset-bottom)] slide-in-from-bottom',
  side: 'inset-y-0 right-0 w-[26rem] max-w-full border-l slide-in-from-right',
  center:
    'left-1/2 top-[12%] max-h-[70%] w-[34rem] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl border fade-in-0',
};

export const Sheet = ({
  title,
  onClose,
  children,
  footer,
  headerAction,
  placement = 'side',
  hideTitle = false,
}: SheetProps) => {
  const { t } = useTranslation();
  const { isPhone } = useDevice();
  const containerRef = useFocusTrap<HTMLDivElement>();
  const showHeader = isPhone || !hideTitle;

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  };

  return (
    <div className="app-shell z-40 w-full" onKeyDown={handleKeyDown}>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/25 animate-in fade-in-0 dark:bg-black/50"
        onClick={onClose}
      />
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          'absolute flex flex-col overflow-hidden bg-popover text-popover-foreground shadow-xl outline-none duration-200 animate-in',
          PLACEMENTS[isPhone ? 'phone' : placement]
        )}
      >
        {showHeader && (
          <header className="flex shrink-0 items-center gap-1 px-4 pb-2 pt-3">
            <h2 className="flex-1 text-base font-bold">{title}</h2>
            {headerAction}
            <IconButton
              icon={X}
              label={t('common.close')}
              size={isPhone ? 'touch' : 'md'}
              onClick={onClose}
              className="-mr-1.5"
            />
          </header>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <footer className="shrink-0 border-t px-4 py-3">{footer}</footer>}
      </div>
    </div>
  );
};
