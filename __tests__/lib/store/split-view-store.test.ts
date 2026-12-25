import { beforeEach, describe, expect, it } from 'vitest';
import { useFileStore } from '@/lib/store/file-store';
import { getLeaves, useSplitViewStore } from '@/lib/store/split-view-store';
import {
  activateAdjacentFile,
  closePane,
  closeSplit,
  focusPane,
  splitPane,
} from '@/lib/store/workspace';

const add = (name: string) =>
  useFileStore.getState().addFile({ name, content: name, lastModified: 0 });

const getPanes = () => getLeaves(useSplitViewStore.getState().root);

describe('画面分割', () => {
  beforeEach(() => {
    useSplitViewStore.setState({
      root: { type: 'leaf', id: 'main', fileId: null },
      activePaneId: 'main',
    });
    useFileStore.setState({ files: [], activeFileId: null });
  });

  it('分割すると同じファイルを両方に表示し、複製は作らない', () => {
    const id = add('a');
    splitPane('vertical');
    expect(getPanes().map((pane) => pane.fileId)).toEqual([id, id]);
    expect(useFileStore.getState().files).toHaveLength(1);
  });

  it('タブの切り替えは操作中の画面だけに効く', () => {
    const first = add('a');
    const second = add('b');
    splitPane('vertical');
    useFileStore.getState().setActiveFileId(first);
    expect(getPanes().map((pane) => pane.fileId)).toEqual([second, first]);
  });

  it('画面を選ぶと、その画面のファイルが保存対象になる', () => {
    const first = add('a');
    const second = add('b');
    splitPane('horizontal');
    useFileStore.getState().setActiveFileId(first);
    focusPane('main');
    expect(useFileStore.getState().activeFileId).toBe(second);
  });

  it('画面を閉じると残った画面に移る', () => {
    const first = add('a');
    const second = add('b');
    splitPane('vertical');
    useFileStore.getState().setActiveFileId(first);
    closePane(useSplitViewStore.getState().activePaneId);
    expect(getPanes()).toHaveLength(1);
    expect(useFileStore.getState().activeFileId).toBe(second);
  });

  it('3 分割からまとめて閉じても操作中のファイルを保つ', () => {
    add('a');
    splitPane('vertical');
    splitPane('horizontal');
    const last = add('b');
    expect(getPanes()).toHaveLength(3);
    closeSplit();
    expect(getPanes().map((pane) => pane.fileId)).toEqual([last]);
  });

  it('表示中のファイルを閉じると、すべての画面から外れる', () => {
    const first = add('a');
    const second = add('b');
    splitPane('vertical');
    useFileStore.getState().removeFile(second);
    expect(getPanes().map((pane) => pane.fileId)).toEqual([first, first]);
  });

  it('分割の比率は端に寄りすぎない', () => {
    add('a');
    splitPane('vertical');
    const { root, setRatio } = useSplitViewStore.getState();
    setRatio(root.id, 0.99);
    expect(useSplitViewStore.getState().root).toMatchObject({ ratio: 0.8 });
  });

  it('存在しない画面の指定や、分割していないときの操作は無視する', () => {
    const id = add('a');
    const before = useSplitViewStore.getState().root;
    focusPane('missing');
    closePane('main');
    activateAdjacentFile(1);
    expect(useSplitViewStore.getState()).toMatchObject({ root: before, activePaneId: 'main' });
    expect(useFileStore.getState().activeFileId).toBe(id);
  });

  it('操作していない画面を閉じても、操作中の画面は変わらない', () => {
    add('a');
    splitPane('vertical');
    const { activePaneId } = useSplitViewStore.getState();
    closePane('main');
    expect(useSplitViewStore.getState().activePaneId).toBe(activePaneId);
  });

  it('隣のタブへ循環して移動する', () => {
    const first = add('a');
    const second = add('b');
    activateAdjacentFile(1);
    expect(useFileStore.getState().activeFileId).toBe(first);
    activateAdjacentFile(-1);
    expect(useFileStore.getState().activeFileId).toBe(second);
  });
});
