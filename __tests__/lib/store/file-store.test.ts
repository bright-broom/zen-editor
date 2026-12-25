import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { useFileStore } from '@/lib/store/file-store';
import { useSplitViewStore } from '@/lib/store/split-view-store';

describe('FileStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useFileStore.setState({
      files: [],
      activeFileId: null,
      isHydrated: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('初期状態', () => {
    it('デフォルト値が正しく設定されている', () => {
      const state = useFileStore.getState();
      expect(state.files).toEqual([]);
      expect(state.activeFileId).toBeNull();
    });
  });

  describe('addFile', () => {
    it('ファイルを追加できる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      expect(fileId).toBeDefined();
      expect(useFileStore.getState().files).toHaveLength(1);
      expect(useFileStore.getState().files[0].name).toBe('test.txt');
    });

    it('追加したファイルがアクティブになる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      expect(useFileStore.getState().activeFileId).toBe(fileId);
    });

    it('追加したファイルはisDirty=falseで初期化される', () => {
      useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      expect(useFileStore.getState().files[0].isDirty).toBe(false);
    });

    it('originalContentが設定される', () => {
      useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      expect(useFileStore.getState().files[0].originalContent).toBe('Hello World');
    });
  });

  describe('updateFile', () => {
    it('ファイル内容を更新できる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      useFileStore.getState().updateFile(fileId, 'Updated Content');
      vi.runAllTimers();

      expect(useFileStore.getState().files[0].content).toBe('Updated Content');
    });

    it('内容変更時にisDirtyがtrueになる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      useFileStore.getState().updateFile(fileId, 'Changed');
      vi.runAllTimers();

      expect(useFileStore.getState().files[0].isDirty).toBe(true);
    });

    it('元の内容に戻すとisDirtyがfalseになる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      useFileStore.getState().updateFile(fileId, 'Changed');
      vi.runAllTimers();
      expect(useFileStore.getState().files[0].isDirty).toBe(true);

      useFileStore.getState().updateFile(fileId, 'Hello World');
      vi.runAllTimers();
      expect(useFileStore.getState().files[0].isDirty).toBe(false);
    });

    it('lastModifiedが更新される', () => {
      const initialTime = Date.now();
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: initialTime,
      });

      vi.advanceTimersByTime(1000);
      useFileStore.getState().updateFile(fileId, 'Updated');
      vi.runAllTimers();

      expect(useFileStore.getState().files[0].lastModified).toBeGreaterThan(initialTime);
    });
  });

  describe('removeFile', () => {
    it('ファイルを削除できる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      useFileStore.getState().removeFile(fileId);

      expect(useFileStore.getState().files).toHaveLength(0);
    });

    it('アクティブファイルを削除するとactiveFileIdがnullになる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      useFileStore.getState().removeFile(fileId);

      expect(useFileStore.getState().activeFileId).toBeNull();
    });

    it('非アクティブファイルを削除してもactiveFileIdは変わらない', () => {
      const fileId1 = useFileStore.getState().addFile({
        name: 'test1.txt',
        content: 'Hello',
        lastModified: Date.now(),
      });

      const fileId2 = useFileStore.getState().addFile({
        name: 'test2.txt',
        content: 'World',
        lastModified: Date.now(),
      });

      useFileStore.getState().removeFile(fileId1);

      expect(useFileStore.getState().activeFileId).toBe(fileId2);
    });
  });

  describe('setActiveFileId', () => {
    it('アクティブファイルを切り替えられる', () => {
      const fileId1 = useFileStore.getState().addFile({
        name: 'test1.txt',
        content: 'Hello',
        lastModified: Date.now(),
      });

      useFileStore.getState().addFile({
        name: 'test2.txt',
        content: 'World',
        lastModified: Date.now(),
      });

      useFileStore.getState().setActiveFileId(fileId1);

      expect(useFileStore.getState().activeFileId).toBe(fileId1);
    });
  });

  describe('getActiveFile', () => {
    it('アクティブファイルを取得できる', () => {
      useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      const activeFile = useFileStore.getState().getActiveFile();

      expect(activeFile?.name).toBe('test.txt');
    });

    it('ファイルがない場合はundefinedを返す', () => {
      const activeFile = useFileStore.getState().getActiveFile();

      expect(activeFile).toBeUndefined();
    });
  });

  describe('markAsSaved', () => {
    it('ファイルを保存済みとしてマークできる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      useFileStore.getState().updateFile(fileId, 'Changed');
      vi.runAllTimers();
      expect(useFileStore.getState().files[0].isDirty).toBe(true);

      useFileStore.getState().markAsSaved(fileId, { content: 'Changed' });

      expect(useFileStore.getState().files[0].isDirty).toBe(false);
      expect(useFileStore.getState().files[0].originalContent).toBe('Changed');
    });
  });

  describe('renameFile', () => {
    it('ファイル名を変更できる', () => {
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: Date.now(),
      });

      useFileStore.getState().renameFile(fileId, 'renamed.txt');

      expect(useFileStore.getState().files[0].name).toBe('renamed.txt');
    });

    it('リネーム時にlastModifiedが更新される', () => {
      const initialTime = Date.now();
      const fileId = useFileStore.getState().addFile({
        name: 'test.txt',
        content: 'Hello World',
        lastModified: initialTime,
      });

      vi.advanceTimersByTime(1000);
      useFileStore.getState().renameFile(fileId, 'renamed.txt');

      expect(useFileStore.getState().files[0].lastModified).toBeGreaterThan(initialTime);
    });
  });

  describe('hydrate', () => {
    it('保存しておいたファイルと選択中のタブを復元する', () => {
      const id = useFileStore.getState().addFile({ name: 'a.txt', content: 'a', lastModified: 0 });
      const { files } = useFileStore.getState();
      useFileStore.setState({ files: [], activeFileId: null });

      useFileStore.getState().hydrate(files, id);

      expect(useFileStore.getState()).toMatchObject({ files, activeFileId: id, isHydrated: true });
      expect(useSplitViewStore.getState().getActiveLeaf().fileId).toBe(id);
    });

    it('選択中のタブが見つからなければ先頭を選ぶ', () => {
      const id = useFileStore.getState().addFile({ name: 'a.txt', content: 'a', lastModified: 0 });
      useFileStore.getState().hydrate(useFileStore.getState().files, 'missing');
      expect(useFileStore.getState().activeFileId).toBe(id);
    });
  });

  describe('reorderFiles', () => {
    it('範囲外の移動は無視し、範囲内なら並べ替える', () => {
      ['a', 'b', 'c'].forEach((name) =>
        useFileStore.getState().addFile({ name, content: '', lastModified: 0 })
      );
      const getNames = () => useFileStore.getState().files.map((file) => file.name);
      useFileStore.getState().reorderFiles(0, 5);
      expect(getNames()).toEqual(['a', 'b', 'c']);
      useFileStore.getState().reorderFiles(0, 2);
      expect(getNames()).toEqual(['b', 'c', 'a']);
    });
  });

  describe('保存と形式', () => {
    const add = (name: string) =>
      useFileStore.getState().addFile({
        name,
        content: 'a',
        lastModified: 0,
        encoding: 'utf-8',
        lineEnding: 'lf',
      });

    it('文字コードを変えると未保存になり、保存で戻る', () => {
      const id = add('a.txt');
      useFileStore.getState().setFileFormat(id, { encoding: 'shift-jis' });
      expect(useFileStore.getState().files[0].isDirty).toBe(true);
      useFileStore.getState().markAsSaved(id, { content: 'a' });
      expect(useFileStore.getState().files[0].isDirty).toBe(false);
    });

    it('保存中に編集した内容は未保存のまま残る', () => {
      const id = add('a.txt');
      useFileStore.getState().updateFile(id, 'ab');
      vi.runAllTimers();
      useFileStore.getState().markAsSaved(id, { content: 'a', name: 'b.txt' });
      expect(useFileStore.getState().files[0]).toMatchObject({ name: 'b.txt', isDirty: true });
    });

    it('描画を待たずに保留中の編集を反映できる', () => {
      const id = add('a.txt');
      useFileStore.getState().updateFile(id, 'ab');
      useFileStore.getState().flushUpdates();
      expect(useFileStore.getState().files[0]).toMatchObject({ content: 'ab', isDirty: true });
    });

    it('ディスクの内容で読み直すと保存済みになる', () => {
      const id = add('a.txt');
      add('b.txt');
      useFileStore.getState().updateFile(id, 'local');
      useFileStore.getState().reloadFile(id, {
        name: 'a.txt',
        content: 'disk',
        lastModified: 0,
        encoding: 'euc-jp',
      });
      vi.runAllTimers();
      expect(useFileStore.getState().files[0]).toMatchObject({
        content: 'disk',
        originalContent: 'disk',
        savedEncoding: 'euc-jp',
        isDirty: false,
        revision: 1,
      });
    });

    it('アクティブなタブを閉じると隣のタブに移る', () => {
      const first = add('a.txt');
      const second = add('b.txt');
      useFileStore.getState().removeFile(second);
      expect(useFileStore.getState().activeFileId).toBe(first);
    });
  });
});
