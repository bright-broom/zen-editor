# プロジェクト構造

```text
zen-editor/
├── src/                 エントリポイント（main.tsx、App.tsx）
├── app/                 スタイル（globals.css、styles/）
├── components/
│   ├── editor/          編集画面
│   ├── mobile/          スマホ専用の部品
│   ├── settings/        設定
│   ├── pwa/             インストール案内、更新通知
│   ├── providers/       テーマ、PWA
│   ├── layout/          エラー画面、言語の反映、読み上げ
│   └── ui/              共通部品
├── hooks/               core / editor / platform
├── lib/
│   ├── editor/          編集部品に依存しない処理（検索、行計算、フォント）
│   ├── monaco/          Monaco Editor に関する処理
│   ├── store/           Zustand ストア、編集内容の保管
│   ├── themes/          配色テーマ
│   ├── i18n/            翻訳
│   ├── types/           設定の型と初期値
│   └── utils/           文字コード、ファイル、ショートカットなど
├── __tests__/           単体テスト（Vitest）
├── e2e/                 操作テスト（Playwright）
└── public/              アイコン、manifest、Service Worker
```

## 規約

- ファイル名は kebab-case、コンポーネント名は PascalCase
- 関数はアロー関数、インポートは `@/` からの絶対パス
- まとめて再エクスポートするだけの `index.ts` は作らない（`lib/utils` と `lib/themes` を除く）
- ストアはセレクタで使う。複数の値が必要なときは `useShallow` を使う
- UI の文言は `ja.ts` と `en.ts` の両方に書く
- コメントは書かず、名前で意図を伝える

## テスト

| コマンド            | 内容                                    |
| ------------------- | --------------------------------------- |
| `npm run test:run`  | 単体テスト                              |
| `npm run test:e2e`  | 操作テスト。先に `npm run build` が必要 |
| `npm run typecheck` | 型チェック                              |
| `npm run lint`      | Lint                                    |

操作テストは PC（Chrome）、Android（Chrome）、iPhone（WebKit）の 3 環境で動きます。初回は `npx playwright install chromium webkit` を実行してください。手元の Chrome を使う場合は `E2E_CHROME_PATH` に場所を指定します。

不具合を直すときは、先に再現するテストを書きます。

## 公開

`main` へのマージだけでは本番に反映されません。マージ後に `npm run deploy` を実行します（Cloudflare Workers）。
