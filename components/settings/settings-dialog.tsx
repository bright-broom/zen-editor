'use client';

import { useTranslation } from 'react-i18next';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useMobileDetection } from '@/hooks/platform/use-mobile-detection';
import { useDialogDrag } from '@/hooks/ui/use-dialog-drag';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { ThemeSettings } from './tabs/theme-settings';
import { EditorSettings } from './tabs/editor-settings';
import { FileSettings } from './tabs/file-settings';
import { GeneralSettings } from './tabs/general-settings';
import { useEditorStore } from '@/lib/store';
import { cn, shallowEqual } from '@/lib/utils';
import { Palette, Type, FileText, Settings2 } from 'lucide-react';
import { CloseButton } from '@/components/ui/close-button';

const settingsTabs = [
  {
    value: 'theme',
    labelKey: 'settings.tabs.theme',
    Component: ThemeSettings,
    Icon: Palette,
  },
  {
    value: 'editor',
    labelKey: 'settings.tabs.editor',
    Component: EditorSettings,
    Icon: Type,
  },
  {
    value: 'file',
    labelKey: 'settings.tabs.file',
    Component: FileSettings,
    Icon: FileText,
  },
  {
    value: 'general',
    labelKey: 'settings.tabs.general',
    Component: GeneralSettings,
    Icon: Settings2,
  },
];

const MIN_WIDTH = 400;
const MIN_HEIGHT = 400;
const DEFAULT_WIDTH = 560;
const DEFAULT_HEIGHT = 640;

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw' | null;

type SettingsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const calculateInitialLayout = (deviceType: 'mobile' | 'tablet' | 'desktop') => {
  if (deviceType === 'mobile') {
    return {
      position: { x: 0, y: 0 },
      size: { width: window.innerWidth, height: window.innerHeight },
    };
  }

  if (deviceType === 'tablet') {
    const width = Math.min(DEFAULT_WIDTH, window.innerWidth * 0.9);
    const height = Math.min(DEFAULT_HEIGHT, window.innerHeight * 0.9);
    return {
      position: {
        x: (window.innerWidth - width) / 2,
        y: (window.innerHeight - height) / 2,
      },
      size: { width, height },
    };
  }

  return {
    position: {
      x: (window.innerWidth - DEFAULT_WIDTH) / 2,
      y: (window.innerHeight - DEFAULT_HEIGHT) / 2,
    },
    size: { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT },
  };
};

const calculateNewWidth = (
  direction: ResizeDirection,
  currentWidth: number,
  currentX: number,
  deltaX: number
): { width: number; x: number } => {
  if (!direction) return { width: currentWidth, x: currentX };

  if (direction.includes('e')) {
    return {
      width: Math.max(MIN_WIDTH, currentWidth + deltaX),
      x: currentX,
    };
  }

  if (direction.includes('w')) {
    const potentialWidth = currentWidth - deltaX;
    if (potentialWidth >= MIN_WIDTH) {
      return {
        width: potentialWidth,
        x: currentX + deltaX,
      };
    }
  }

  return { width: currentWidth, x: currentX };
};

const calculateNewHeight = (
  direction: ResizeDirection,
  currentHeight: number,
  currentY: number,
  deltaY: number
): { height: number; y: number } => {
  if (!direction) return { height: currentHeight, y: currentY };

  if (direction.includes('s')) {
    return {
      height: Math.max(MIN_HEIGHT, currentHeight + deltaY),
      y: currentY,
    };
  }

  if (direction.includes('n')) {
    const potentialHeight = currentHeight - deltaY;
    if (potentialHeight >= MIN_HEIGHT) {
      return {
        height: potentialHeight,
        y: currentY + deltaY,
      };
    }
  }

  return { height: currentHeight, y: currentY };
};

const getDialogStyles = (
  isMobile: boolean,
  position: { x: number; y: number },
  size: { width: number; height: number }
): React.CSSProperties => {
  if (isMobile) {
    return {
      position: 'fixed',
      inset: 0,
      width: '100%',
      height: '100%',
    };
  }

  return {
    position: 'fixed',
    left: position.x,
    top: position.y,
    width: size.width,
    height: size.height,
  };
};

export const SettingsDialog = ({ open, onOpenChange }: SettingsDialogProps) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const currentSettings = useEditorStore((state) => state.settings);
  const updateSettings = useEditorStore((state) => state.updateSettings);
  const [tempSettings, setTempSettings] = useState(currentSettings);
  const [originalSettings, setOriginalSettings] = useState(currentSettings);

  const { isMobile, isTablet } = useMobileDetection();

  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<ResizeDirection>(null);
  const [resizeStart, setResizeStart] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    posX: 0,
    posY: 0,
  });
  const dialogRef = useRef<HTMLDivElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const { startDrag } = useDialogDrag({
    enabled: !isMobile && !isTablet,
    position,
    onPositionChange: setPosition,
  });

  useEffect(() => {
    if (!open) {
      setIsInitialized(false);
      return;
    }

    if (isInitialized) return;

    const deviceType = isMobile ? 'mobile' : isTablet ? 'tablet' : 'desktop';
    const layout = calculateInitialLayout(deviceType);

    setPosition(layout.position);
    setSize(layout.size);
    setIsInitialized(true);
    setOriginalSettings(currentSettings);
    setTempSettings(currentSettings);
  }, [open, isInitialized, currentSettings, isMobile, isTablet]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (isMobile || isTablet) return;
      if (!dialogRef.current) return;
      startDrag(e);
    },
    [isMobile, isTablet, startDrag]
  );

  const handleResizeStart = useCallback(
    (e: React.MouseEvent, direction: ResizeDirection) => {
      if (isMobile || isTablet) return;

      e.preventDefault();
      e.stopPropagation();
      setIsResizing(true);
      setResizeDirection(direction);
      setResizeStart({
        x: e.clientX,
        y: e.clientY,
        width: size.width,
        height: size.height,
        posX: position.x,
        posY: position.y,
      });
    },
    [size, position, isMobile, isTablet]
  );

  useEffect(() => {
    if (!isResizing || !resizeDirection) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - resizeStart.x;
      const deltaY = e.clientY - resizeStart.y;

      const widthResult = calculateNewWidth(
        resizeDirection,
        resizeStart.width,
        resizeStart.posX,
        deltaX
      );

      const heightResult = calculateNewHeight(
        resizeDirection,
        resizeStart.height,
        resizeStart.posY,
        deltaY
      );

      setSize({ width: widthResult.width, height: heightResult.height });
      setPosition({ x: widthResult.x, y: heightResult.y });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      setResizeDirection(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, resizeDirection, resizeStart]);

  const handleSave = useCallback(() => {
    setOriginalSettings(tempSettings);
    updateSettings(tempSettings);
    toast({ title: t('settings.actions.saved'), duration: 2000 });
    onOpenChange(false);
  }, [tempSettings, updateSettings, toast, t, onOpenChange]);

  const handleReset = useCallback(() => {
    setTempSettings(originalSettings);
    updateSettings(originalSettings);
    toast({ title: t('settings.actions.resetDone'), duration: 2000 });
  }, [originalSettings, updateSettings, toast, t]);

  const handleSettingsChange = useCallback(
    (newSettings: Partial<typeof currentSettings>) => {
      setTempSettings((prevSettings) => ({ ...prevSettings, ...newSettings }));
      updateSettings(newSettings);
    },
    [updateSettings]
  );

  const handleClose = useCallback(() => {
    if (!shallowEqual(tempSettings, originalSettings)) {
      updateSettings(originalSettings);
      setTempSettings(originalSettings);
    }
    onOpenChange(false);
  }, [tempSettings, originalSettings, updateSettings, onOpenChange]);

  if (!open) return null;

  const resizeHandleBase = 'absolute z-10';
  const resizeHandleEdge = 'bg-transparent hover:bg-primary/20 transition-colors';
  const resizeHandleCorner =
    'w-3 h-3 bg-transparent hover:bg-primary/30 transition-colors rounded-sm';

  const dialogStyles = getDialogStyles(isMobile, position, size);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={handleClose} />

      <div
        ref={dialogRef}
        className={cn(
          'fixed z-50 bg-background border shadow-lg flex flex-col overflow-hidden',
          isMobile ? 'rounded-none' : 'rounded-md'
        )}
        style={dialogStyles}
      >
        {!isMobile && !isTablet && (
          <>
            <div
              className={cn(
                resizeHandleBase,
                resizeHandleEdge,
                'top-0 left-3 right-3 h-1 cursor-n-resize'
              )}
              onMouseDown={(e) => handleResizeStart(e, 'n')}
            />
            <div
              className={cn(
                resizeHandleBase,
                resizeHandleEdge,
                'bottom-0 left-3 right-3 h-1 cursor-s-resize'
              )}
              onMouseDown={(e) => handleResizeStart(e, 's')}
            />
            <div
              className={cn(
                resizeHandleBase,
                resizeHandleEdge,
                'left-0 top-3 bottom-3 w-1 cursor-w-resize'
              )}
              onMouseDown={(e) => handleResizeStart(e, 'w')}
            />
            <div
              className={cn(
                resizeHandleBase,
                resizeHandleEdge,
                'right-0 top-3 bottom-3 w-1 cursor-e-resize'
              )}
              onMouseDown={(e) => handleResizeStart(e, 'e')}
            />
            <div
              className={cn(resizeHandleBase, resizeHandleCorner, 'top-0 left-0 cursor-nw-resize')}
              onMouseDown={(e) => handleResizeStart(e, 'nw')}
            />
            <div
              className={cn(resizeHandleBase, resizeHandleCorner, 'top-0 right-0 cursor-ne-resize')}
              onMouseDown={(e) => handleResizeStart(e, 'ne')}
            />
            <div
              className={cn(
                resizeHandleBase,
                resizeHandleCorner,
                'bottom-0 left-0 cursor-sw-resize'
              )}
              onMouseDown={(e) => handleResizeStart(e, 'sw')}
            />
            <div
              className={cn(
                resizeHandleBase,
                resizeHandleCorner,
                'bottom-0 right-0 cursor-se-resize'
              )}
              onMouseDown={(e) => handleResizeStart(e, 'se')}
            />
          </>
        )}

        <div
          className={cn(
            'px-4 py-3 border-b shrink-0 select-none flex items-center justify-between',
            !isMobile && !isTablet && 'cursor-move'
          )}
          onMouseDown={handleMouseDown}
        >
          {isMobile && (
            <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-1 bg-muted-foreground/30 rounded-full" />
          )}
          <h2 className={cn('font-semibold', isMobile ? 'text-lg mt-2' : 'text-base')}>
            {t('settings.title')}
          </h2>
          <CloseButton onClick={handleClose} size={isMobile ? 'md' : 'sm'} variant="default" />
        </div>

        <Tabs defaultValue="theme" className="flex-1 min-h-0 flex flex-col">
          <TabsList
            className={cn(
              'shrink-0 w-full flex bg-transparent border-b rounded-none h-auto p-0',
              isMobile ? 'justify-around px-0' : 'justify-start px-4 gap-4'
            )}
          >
            {settingsTabs.map(({ value, labelKey, Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className={cn(
                  'rounded-none border-b-2 border-transparent bg-transparent shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-foreground data-[state=active]:text-foreground text-muted-foreground hover:text-foreground',
                  isMobile
                    ? 'flex-1 flex flex-col items-center gap-1 py-2.5 px-1 text-xs'
                    : 'px-1 py-2.5 text-xs font-medium'
                )}
              >
                {isMobile && <Icon className="h-icon-md w-icon-md" />}
                <span className={isMobile ? 'truncate max-w-full' : ''}>{t(labelKey)}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <div className={cn('flex-1 min-h-0 overflow-auto', isMobile ? 'px-4 py-4' : 'px-5 py-4')}>
            {settingsTabs.map(({ value, Component }) => (
              <TabsContent key={value} value={value} className="mt-0">
                <Component settings={tempSettings} onSettingsChange={handleSettingsChange} />
              </TabsContent>
            ))}
          </div>
        </Tabs>

        <div
          className={cn(
            'flex justify-end gap-3 border-t shrink-0',
            isMobile ? 'px-4 py-4 pb-safe' : 'px-4 py-3'
          )}
        >
          <Button
            variant="outline"
            size={isMobile ? 'default' : 'sm'}
            onClick={handleReset}
            className={isMobile ? 'flex-1' : ''}
          >
            {t('settings.actions.reset')}
          </Button>
          <Button
            size={isMobile ? 'default' : 'sm'}
            onClick={handleSave}
            className={isMobile ? 'flex-1' : ''}
          >
            {t('settings.actions.save')}
          </Button>
        </div>
      </div>
    </>
  );
};
