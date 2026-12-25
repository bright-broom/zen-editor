# アーキテクチャ

Zen Editor は、React 18 と Vite で作られた静的な Web アプリです。サーバー側の処理はなく、文書はすべて利用者の端末に保存されます。

## 全体の流れ

```mermaid
flowchart TD
    UI["components/<br/>画面"] --> Commands["hooks/editor/use-commands.ts<br/>操作の一覧（1 か所で定義）"]
    Commands --> Stores["lib/store/<br/>Zustand ストア"]
    Commands --> Editor["TextEditor インターフェース"]
    Editor --> Monaco["Monaco Editor<br/>（PC）"]
    Editor --> Native["textarea<br/>（スマホ）"]
    Monaco & Native --> Stores
    Stores --> Session["session.ts<br/>IndexedDB へ自動保管"]
    Commands --> Disk["use-file-operations.ts<br/>ファイルの読み書き"]
```

## 2 種類の編集部品と、共通のインターフェース

| 環境                             | 部品                                  | 理由                                               |
| -------------------------------- | ------------------------------------- | -------------------------------------------------- |
| PC、タブレット                   | `components/editor/monaco-editor.tsx` | 色分け、複数カーソル、分割に対応する               |
| スマホ（狭い画面かつタッチ操作） | `components/editor/native-editor.tsx` | 端末標準の選択、コピー、日本語入力がそのまま使える |

どちらも `lib/editor/text-editor.ts` の `TextEditor` を実装します。検索、置換、取り消し、字下げなどの機能は、この型だけを使って書きます。Monaco の API を機能側から直接呼ばないでください。

操作中の編集部品は `getActiveEditor()`（`lib/store/editor-instance-store.ts`）で取得します。

## ストア

| ストア                     | 役割                                       | 保存先       |
| -------------------------- | ------------------------------------------ | ------------ |
| `file-store.ts`            | 開いているファイル、未保存の判定           | IndexedDB    |
| `editor-settings-store.ts` | 設定                                       | localStorage |
| `split-view-store.ts`      | 画面分割のツリー、操作中の画面             | なし         |
| `search-store.ts`          | 検索条件と結果                             | なし         |
| `view-store.ts`            | プレビュー、差分、集中モード、開いたパネル | なし         |
| `editor-instance-store.ts` | 編集部品の登録、カーソル位置と文字数       | なし         |
| `announcer-store.ts`       | スクリーンリーダー向けの通知               | なし         |

複数のストアにまたがる操作（画面の切り替えなど）は `workspace.ts` にまとめます。「操作中の画面に表示中のファイル」と `activeFileId` は常に一致させます。保存や検索の対象がずれるのを防ぐためです。

## 編集中の内容の保管

`lib/store/session.ts` が担当します。

1. 変更から 0.4 秒後に、変わったファイルだけを IndexedDB に書く
2. 画面を閉じる直前は、書き込みが間に合わない場合に備えて localStorage にも控えを残す
3. 次の起動時に、控えがあれば IndexedDB の内容より優先して復元する

複数のタブで開いた場合に保管するのは、最初のタブだけです。Web Locks API で判定し、2 つ目以降のタブには通知を出します。

## Monaco Editor の注意点

- 本文は Monaco のモデルが持ちます。ストアの内容を毎回書き戻すと、速い入力で文字が消えることがあります。外から内容を差し替えるときは `reloadFile` を使います（`revision` が増え、モデルに反映されます）。
- モデルはファイルごとに 1 つです。分割した画面は同じモデルを共有します。
- 改行コードはモデル内では常に LF です。保存時に `encodeText` で変換します。
- 検索や行移動の標準キーは `lib/monaco/setup.ts` で外し、アプリ側の操作に割り当てています。

## オフライン対応

`public/sw.js` が、ビルド時に埋め込まれた全ファイルの一覧を初回アクセス時に保存します。外部への通信はありません（CSP の `connect-src 'self'`）。
