import { useEffect } from 'react';
import { Documents } from '@/lib/native/documents';
import { isAndroidApp } from '@/lib/native/platform';
import { useSearchStore } from '@/lib/store/search-store';
import { useViewStore } from '@/lib/store/view-store';

const goBack = (): void => {
  const view = useViewStore.getState();
  const search = useSearchStore.getState();
  const openMenu = document.querySelector('[role="menu"]');
  if (openMenu) {
    openMenu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  } else if (view.panel) view.closePanel();
  else if (search.isOpen) search.close();
  else if (view.diffOpen) view.closeDiff();
  else if (view.previewOpen) view.togglePreview();
  else if (view.zenMode) view.toggleZenMode();
  else void Documents.leave();
};

export const useNativeApp = (): void => {
  useEffect(() => {
    if (!isAndroidApp) return;
    const listener = Documents.addListener('back', goBack);
    return () => void listener.then((handle) => handle.remove());
  }, []);
};
