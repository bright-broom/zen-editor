# Zen Editor ドキュメント

## ドキュメント構成

```
docs/
├── README.md                    # このファイル（目次）
├── ai/
│   └── README.md               # AI エージェント向け統合ガイド
├── architecture/
│   └── README.md               # システム設計・状態管理
├── components/
│   ├── editor.md               # エディタコンポーネント
│   └── ui-components.md        # UIコンポーネント
├── developments/
│   └── project-structure-guide.md  # プロジェクト構造・規約
├── hooks/
│   └── README.md               # カスタムフック・ユーティリティ
└── i18n/
    └── README.md               # 国際化ガイド
```

## クイックリンク

### 開発ガイド

| ドキュメント                                                  | 説明                                         |
| ------------------------------------------------------------- | -------------------------------------------- |
| [プロジェクト構造](./developments/project-structure-guide.md) | ディレクトリ構成、コーディング規約、開発環境 |
| [アーキテクチャ](./architecture/README.md)                    | レイヤー構成、状態管理、データフロー         |
| [カスタムフック](./hooks/README.md)                           | 共通化されたフックとユーティリティ           |
| [国際化 (i18n)](./i18n/README.md)                             | 翻訳ファイルの管理、使用方法                 |

### コンポーネント

| ドキュメント                                       | 説明                           |
| -------------------------------------------------- | ------------------------------ |
| [エディタ](./components/editor.md)                 | 画面の構成、操作の追加、検索   |
| [UI コンポーネント](./components/ui-components.md) | 配色、共通部品、スマホの注意点 |

### AI エージェント向け

| ドキュメント                    | 説明                                  |
| ------------------------------- | ------------------------------------- |
| [AI 開発ガイド](./ai/README.md) | AI アシスタント向け統合ガイド（推奨） |

## AI エージェント設定ファイル

ルートディレクトリの設定ファイルは `docs/ai/README.md` へのポインタです：

| ファイル                          | 対象 AI                |
| --------------------------------- | ---------------------- |
| `CLAUDE.md`                       | Claude Code            |
| `.cursorrules`                    | Cursor                 |
| `.github/copilot-instructions.md` | GitHub Copilot         |
| `AGENTS.md`                       | OpenAI Codex / ChatGPT |

## 技術スタック

| カテゴリ       | 技術                    |
| -------------- | ----------------------- |
| フレームワーク | React 18 + Vite 8       |
| 言語           | TypeScript 5.9 (Strict) |
| 状態管理       | Zustand                 |
| UI ライブラリ  | shadcn/ui + Radix UI    |
| エディタ       | Monaco Editor           |
| スタイリング   | Tailwind CSS            |
| 国際化         | i18next + react-i18next |
| テスト         | Vitest、Playwright      |
| CI/CD          | GitHub Actions          |
| コード品質     | Oxlint, Oxfmt, Husky    |

## 開発コマンド

```bash
npm run dev           # 開発サーバー起動
npm run build         # プロダクションビルド
npm run lint          # Oxlint チェック
npm run format        # Oxfmt フォーマット
npm run test          # テスト実行（watch）
npm run test:run      # テスト実行（1回）
npm run test:coverage # カバレッジレポート
npm run typecheck     # 型チェック
```
