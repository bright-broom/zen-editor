'use client';

import { lazy, memo, Suspense, useCallback, useRef, useState } from 'react';
import { useSplitViewStore, type PaneNode, type PaneSplit } from '@/lib/store/split-view-store';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { useMouseDrag } from '@/hooks/ui/use-mouse-drag';

const MonacoEditor = lazy(() =>
  import('@/components/editor/monaco-editor').then((mod) => ({ default: mod.MonacoEditor }))
);

const EditorFallback = () => (
  <div className="h-full w-full flex items-center justify-center bg-background">
    <div className="mochi-skeleton w-full h-full" />
  </div>
);

interface SplitPaneProps {
  node: PaneNode;
  onRatioChange: (splitId: string, ratio: number) => void;
}

export const SplitPane = memo(function SplitPane({ node, onRatioChange }: SplitPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeSplitId, setActiveSplitId] = useState<string | null>(null);
  const { setActivePane, activePaneId, closePane, root } = useSplitViewStore();
  const isSplit = root.type === 'split';
  const { t } = useTranslation();

  const { isDragging, startDrag } = useMouseDrag<string>({
    onMove: (e, splitId) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const split = node as PaneSplit;

      const ratio =
        split.direction === 'vertical'
          ? (e.clientX - rect.left) / rect.width
          : (e.clientY - rect.top) / rect.height;

      onRatioChange(splitId, ratio);
    },
    onEnd: () => {
      setActiveSplitId(null);
    },
  });

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, splitId: string) => {
      e.preventDefault();
      setActiveSplitId(splitId);
      startDrag(e, splitId);
    },
    [startDrag]
  );

  if (node.type === 'leaf') {
    const fileId = node.fileId;
    const isActive = node.id === activePaneId;

    return (
      <div
        className={`h-full w-full flex flex-col ${isSplit && isActive ? 'ring-1 ring-inset ring-border' : ''}`}
        onClick={() => setActivePane(node.id)}
      >
        {/* 分割中のみペインヘッダーを表示（クローズボタンのみ） */}
        {isSplit && (
          <div className="flex items-center justify-end px-1 py-0.5 bg-muted/20 border-b border-border/30 flex-shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closePane(node.id);
              }}
              className="p-0.5 rounded hover:bg-muted/50 opacity-60 hover:opacity-100"
              title={t('split.closePane')}
            >
              <X className="h-icon-xs w-icon-xs text-muted-foreground" />
            </button>
          </div>
        )}
        <div className="flex-1 min-h-0">
          <Suspense fallback={<EditorFallback />}>
            <MonacoEditor fileId={fileId} />
          </Suspense>
        </div>
      </div>
    );
  }

  const isVertical = node.direction === 'vertical';

  return (
    <div
      ref={containerRef}
      className={`h-full w-full flex ${isVertical ? 'flex-row' : 'flex-col'}`}
    >
      <div
        className="overflow-hidden min-w-0 min-h-0"
        style={{
          [isVertical ? 'width' : 'height']: `${node.ratio * 100}%`,
          [isVertical ? 'height' : 'width']: '100%',
          flexShrink: 0,
        }}
      >
        <SplitPane node={node.first} onRatioChange={onRatioChange} />
      </div>

      <div
        className={`
          mochi-splitter
          ${isVertical ? 'mochi-splitter-vertical' : 'mochi-splitter-horizontal'}
          ${isDragging && activeSplitId === node.id ? 'mochi-splitter-active' : ''}
        `}
        onMouseDown={(e) => handleMouseDown(e, node.id)}
      />

      <div className="flex-1 overflow-hidden min-w-0 min-h-0">
        <SplitPane node={node.second} onRatioChange={onRatioChange} />
      </div>
    </div>
  );
});
