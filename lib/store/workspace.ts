import { useFileStore } from '@/lib/store/file-store';
import { useSplitViewStore, type SplitDirection } from '@/lib/store/split-view-store';

const syncActiveFile = (): void => {
  const { fileId } = useSplitViewStore.getState().getActiveLeaf();
  if (fileId && useFileStore.getState().activeFileId !== fileId) {
    useFileStore.setState({ activeFileId: fileId });
  }
};

export const focusPane = (paneId: string): void => {
  if (useSplitViewStore.getState().activePaneId === paneId) return;
  useSplitViewStore.getState().setActivePane(paneId);
  syncActiveFile();
};

export const splitPane = (direction: SplitDirection): void => {
  useSplitViewStore.getState().splitActive(direction);
};

export const closePane = (paneId: string): void => {
  useSplitViewStore.getState().closePane(paneId);
  syncActiveFile();
};

export const closeSplit = (): void => useSplitViewStore.getState().closeSplit();

export const activateAdjacentFile = (step: 1 | -1): void => {
  const { files, activeFileId, setActiveFileId } = useFileStore.getState();
  if (files.length < 2) return;
  const index = files.findIndex((file) => file.id === activeFileId);
  setActiveFileId(files[(index + step + files.length) % files.length].id);
};
