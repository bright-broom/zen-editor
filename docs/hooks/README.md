# カスタムフック

| フック              | 場所             | 用途                                                              |
| ------------------- | ---------------- | ----------------------------------------------------------------- |
| `useGlobalKeydown`  | `hooks/core`     | 画面全体のキー操作。日本語変換中のキーは自動で無視する            |
| `useFocusTrap`      | `hooks/core`     | ダイアログ内のフォーカス移動。`data-autofocus` の要素を最初に選ぶ |
| `useDrag`           | `hooks/core`     | ドラッグ操作（マウスとタッチ共通）                                |
| `useCommands`       | `hooks/editor`   | すべての操作の定義                                                |
| `useSearch`         | `hooks/editor`   | 検索と置換                                                        |
| `useFileOperations` | `hooks/editor`   | 新規、開く、保存                                                  |
| `useFileTabs`       | `hooks/editor`   | 閉じる、複製、名前の変更                                          |
| `useAutoSave`       | `hooks/editor`   | ディスクへの自動保存                                              |
| `useDocumentExport` | `hooks/editor`   | HTML 書き出し、印刷、共有                                         |
| `useDevice`         | `hooks/platform` | スマホかどうか、どちらの編集部品を使うか                          |
| `useViewport`       | `hooks/platform` | キーボードの表示、見えている高さ                                  |
| `usePWA`            | `hooks/platform` | インストール、オフライン、更新                                    |

`useGlobalKeydown` の例：

```tsx
useGlobalKeydown({
  handler: useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    },
    [close]
  ),
});
```
