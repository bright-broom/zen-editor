import { create } from 'zustand';
import { clamp } from '@/lib/utils/math';

export type SplitDirection = 'horizontal' | 'vertical';

export interface PaneLeaf {
  type: 'leaf';
  id: string;
  fileId: string | null;
}

export interface PaneSplit {
  type: 'split';
  id: string;
  direction: SplitDirection;
  ratio: number;
  first: PaneNode;
  second: PaneNode;
}

export type PaneNode = PaneLeaf | PaneSplit;

const MIN_RATIO = 0.2;
const MAX_RATIO = 0.8;
const INITIAL_PANE_ID = 'pane-initial';

const generateId = (prefix: string): string =>
  `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

const mapNodes = (node: PaneNode, update: (node: PaneNode) => PaneNode): PaneNode => {
  const updated = update(node);
  if (updated.type === 'leaf') return updated;
  return {
    ...updated,
    first: mapNodes(updated.first, update),
    second: mapNodes(updated.second, update),
  };
};

const replaceNode = (node: PaneNode, id: string, replacement: PaneNode): PaneNode => {
  if (node.id === id) return replacement;
  if (node.type === 'leaf') return node;
  return {
    ...node,
    first: replaceNode(node.first, id, replacement),
    second: replaceNode(node.second, id, replacement),
  };
};

const findParent = (node: PaneNode, id: string): PaneSplit | null => {
  if (node.type === 'leaf') return null;
  if (node.first.id === id || node.second.id === id) return node;
  return findParent(node.first, id) ?? findParent(node.second, id);
};

export const getLeaves = (node: PaneNode): PaneLeaf[] =>
  node.type === 'leaf' ? [node] : [...getLeaves(node.first), ...getLeaves(node.second)];

interface SplitViewState {
  root: PaneNode;
  activePaneId: string;
  splitActive: (direction: SplitDirection) => string;
  closePane: (paneId: string) => void;
  closeSplit: () => void;
  setRatio: (splitId: string, ratio: number) => void;
  setPaneFile: (paneId: string, fileId: string | null) => void;
  setActivePane: (paneId: string) => void;
  replaceFile: (fileId: string, nextFileId: string | null) => void;
  getActiveLeaf: () => PaneLeaf;
}

export const useSplitViewStore = create<SplitViewState>((set, get) => ({
  root: { type: 'leaf', id: INITIAL_PANE_ID, fileId: null },
  activePaneId: INITIAL_PANE_ID,

  splitActive: (direction) => {
    const active = get().getActiveLeaf();
    const pane: PaneLeaf = { ...active, id: generateId('pane') };
    const split: PaneSplit = {
      type: 'split',
      id: generateId('split'),
      direction,
      ratio: 0.5,
      first: active,
      second: pane,
    };
    set((state) => ({
      root: replaceNode(state.root, active.id, split),
      activePaneId: pane.id,
    }));
    return pane.id;
  },

  closePane: (paneId) => {
    const { root, activePaneId } = get();
    const parent = findParent(root, paneId);
    if (!parent) return;
    const sibling = parent.first.id === paneId ? parent.second : parent.first;
    set({
      root: replaceNode(root, parent.id, sibling),
      activePaneId: activePaneId === paneId ? getLeaves(sibling)[0].id : activePaneId,
    });
  },

  closeSplit: () => {
    const active = get().getActiveLeaf();
    set({ root: active, activePaneId: active.id });
  },

  setRatio: (splitId, ratio) =>
    set((state) => ({
      root: mapNodes(state.root, (node) =>
        node.type === 'split' && node.id === splitId
          ? { ...node, ratio: clamp(ratio, MIN_RATIO, MAX_RATIO) }
          : node
      ),
    })),

  setPaneFile: (paneId, fileId) =>
    set((state) => ({
      root: mapNodes(state.root, (node) =>
        node.type === 'leaf' && node.id === paneId ? { ...node, fileId } : node
      ),
    })),

  setActivePane: (paneId) => {
    if (getLeaves(get().root).some((leaf) => leaf.id === paneId)) set({ activePaneId: paneId });
  },

  replaceFile: (fileId, nextFileId) =>
    set((state) => ({
      root: mapNodes(state.root, (node) =>
        node.type === 'leaf' && node.fileId === fileId ? { ...node, fileId: nextFileId } : node
      ),
    })),

  getActiveLeaf: () => {
    const leaves = getLeaves(get().root);
    return leaves.find((leaf) => leaf.id === get().activePaneId) ?? leaves[0];
  },
}));

export const useIsSplit = () => useSplitViewStore((state) => state.root.type === 'split');
