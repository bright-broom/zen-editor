import { lazy, Suspense, useCallback, useRef, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { NativeEditor } from '@/components/editor/native-editor';
import { useDrag } from '@/hooks/core/use-drag';
import { useDevice } from '@/hooks/platform/use-device';
import { useFileStore } from '@/lib/store/file-store';
import {
  useIsSplit,
  useSplitViewStore,
  type PaneLeaf,
  type PaneNode,
  type PaneSplit,
} from '@/lib/store/split-view-store';
import { closePane, focusPane } from '@/lib/store/workspace';
import { cn } from '@/lib/utils';

const MonacoEditor = lazy(() =>
  import('@/components/editor/monaco-editor').then((module) => ({ default: module.MonacoEditor }))
);

const KEYBOARD_STEP = 0.05;

const EditorPane = ({ node }: { node: PaneLeaf }) => {
  const { t } = useTranslation();
  const { usesNativeEditor } = useDevice();
  const isSplit = useIsSplit();
  const isActive = useSplitViewStore((state) => state.activePaneId === node.id);
  const fileName = useFileStore(
    (state) => state.files.find((file) => file.id === node.fileId)?.name
  );

  return (
    <section
      aria-label={fileName}
      className="flex h-full min-h-0 min-w-0 flex-col bg-background"
      onPointerDownCapture={() => focusPane(node.id)}
    >
      {isSplit && (
        <header
          className={cn(
            'flex h-7 shrink-0 items-center gap-2 border-b pl-3 pr-1 text-xs',
            isActive ? 'text-foreground' : 'text-muted-foreground'
          )}
        >
          <span
            aria-hidden="true"
            className={cn('h-3 w-0.5 rounded-full', isActive ? 'bg-primary' : 'bg-transparent')}
          />
          <span className="min-w-0 flex-1 truncate">{fileName}</span>
          <IconButton
            icon={X}
            label={t('split.closePane')}
            size="xs"
            onClick={() => closePane(node.id)}
          />
        </header>
      )}
      <div className="min-h-0 flex-1">
        {node.fileId &&
          (usesNativeEditor ? (
            <NativeEditor paneId={node.id} fileId={node.fileId} />
          ) : (
            <Suspense fallback={null}>
              <MonacoEditor paneId={node.id} fileId={node.fileId} isActive={isActive} />
            </Suspense>
          ))}
      </div>
    </section>
  );
};

const SplitContainer = ({ node }: { node: PaneSplit }) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const setRatio = useSplitViewStore((state) => state.setRatio);
  const isVertical = node.direction === 'vertical';

  const handleMove = useCallback(
    (event: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const ratio = isVertical
        ? (event.clientX - rect.left) / rect.width
        : (event.clientY - rect.top) / rect.height;
      setRatio(node.id, ratio);
    },
    [isVertical, node.id, setRatio]
  );
  const { isDragging, startDrag } = useDrag(handleMove);

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setRatio(node.id, node.ratio + step * KEYBOARD_STEP);
  };

  return (
    <div ref={containerRef} className={cn('flex h-full w-full', !isVertical && 'flex-col')}>
      <div className="min-h-0 min-w-0 shrink-0" style={{ flexBasis: `${node.ratio * 100}%` }}>
        <SplitPane node={node.first} />
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-valuenow={Math.round(node.ratio * 100)}
        aria-label={t('split.resize')}
        aria-orientation={isVertical ? 'vertical' : 'horizontal'}
        onPointerDown={startDrag}
        onKeyDown={handleKeyDown}
        onDoubleClick={() => setRatio(node.id, 0.5)}
        className={cn(
          'relative z-10 shrink-0 touch-none bg-border transition-colors hover:bg-ring',
          'before:absolute before:content-[""]',
          isVertical
            ? 'w-px cursor-col-resize before:inset-y-0 before:-left-1.5 before:-right-1.5'
            : 'h-px cursor-row-resize before:inset-x-0 before:-bottom-1.5 before:-top-1.5',
          isDragging && 'bg-ring'
        )}
      />
      <div className="min-h-0 min-w-0 flex-1">
        <SplitPane node={node.second} />
      </div>
    </div>
  );
};

export const SplitPane = ({ node }: { node: PaneNode }) =>
  node.type === 'leaf' ? <EditorPane node={node} /> : <SplitContainer node={node} />;
