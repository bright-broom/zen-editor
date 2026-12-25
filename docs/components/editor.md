# 画面の構成

## PC

```
Workspace
├── TabStrip       タブ、新規作成（Windows アプリではタイトルバーを兼ねる）
├── Toolbar        開く・保存、取り消し、検索、表示の切り替え
├── SearchBar      検索と置換（開いたときだけ）
├── SplitPane      分割のツリー → MonacoEditor（ColumnRuler を含む）
├── MarkdownPreview / DiffView
└── StatusBar      文字数、カーソル位置、改行コード、文字コード
```

## スマホ

```
Workspace
├── MobileTopBar       ファイル名（一覧を開く）、プレビュー、その他の操作
├── SearchBar
├── NativeEditor
├── MobileActionBar    新規・開く・検索・戻す・保存
└── MobileKeyboardBar  キーボード表示中だけ。字下げ、記号入力、保存
```

スマホかどうかは `hooks/platform/use-device.ts` で判定します。キーボードの表示と実際に見えている高さは `hooks/platform/use-viewport.ts` が扱います。

## 操作を追加する

`hooks/editor/use-commands.ts` の `definitions` に 1 件追加し、`commands.<id>` の翻訳を `ja.ts` と `en.ts` に書きます。これだけで、操作一覧（Ctrl+P）とショートカットに反映されます。ツールバーに出す場合は `toolbar.tsx` に加えます。

Monaco 側で処理されるキー（取り消しなど）は `isHandledByEditor: true` にします。

## 検索

- 検索の計算は `lib/editor/search.ts` の純粋な関数で、単体テストがあります。
- 置換の直前には必ず検索し直します。本文が変わったあとの古い位置に書き込まないためです。
- 本文を入力中のときは、検索結果を自動で選択しません。
