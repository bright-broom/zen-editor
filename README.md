# Zen Editor

ブラウザと Windows（[Microsoft Store](https://apps.microsoft.com/detail/9PLMJK1G39N2)）で使えるテキストエディタ。React 18、TypeScript、Tailwind CSS、Monaco Editor、および VoidZero ツールチェーン（Vite 8 / Rolldown / Vitest / Oxlint / Oxfmt）で構築されています。

## 目次

- [UI 構成](#ui-構成)
- [アーキテクチャ](#アーキテクチャ)
- [主な機能](#主な機能)
- [技術スタック](#技術スタック)
- [セットアップ](#セットアップ)
- [プロジェクト構造](#プロジェクト構造)
- [キーボードショートカット](#キーボードショートカット)
- [開発・CI/CD フロー](#開発cicd-フロー)
- [AI エージェント向け](#ai-エージェント向け)
- [ライセンス](#ライセンス)

## UI 構成

エディタ画面は、編集エリアを主役にしたフラットで装飾を抑えた構成です。デスクトップとモバイルでそれぞれ最適化された操作系を提供します。

```mermaid
flowchart TD
    subgraph Root["EditorContainer"]
        direction TB
        Header["EditorToolbar / MobileTopBar<br/>(ファイル操作・Undo/Redo・検索・インデント・分割・設定)"]
        Tabs["FileTabs / MobileTabsBar<br/>(ドラッグ並び替え・未保存状態・コンテキストメニュー)"]
        Ruler["IndentRuler (任意表示)<br/>(1行目/ぶら下げインデント・左右マージン・タブ位置)"]
        subgraph Main["SplitPane (再帰ツリー分割)"]
            PaneA["MonacoEditor (Pane 1)"]
            Splitter["Draggable Splitter"]
            PaneB["MonacoEditor (Pane 2)"]
            PaneA --- Splitter --- PaneB
        end
        Status["EditorStatusBar / MobileStatusBar<br/>(コマンドパレット起動・言語・改行コード・カーソル位置・行数・テーマ切替)"]
        Header --> Tabs --> Ruler --> Main --> Status
    end

    subgraph Overlays["モーダル・フローティング UI"]
        Cmd["CommandPalette (⌘P)"]
        Search["SearchDialog (⌘F / ⌘H)"]
        Settings["SettingsDialog (⌘,)"]
        Ctx["TabContextMenu (右クリック / 長押し)"]
        PWA["PWAInstallPrompt / OfflineIndicator / UpdateNotification"]
    end

    Root -. オーバーレイ表示 .-> Overlays
```

## アーキテクチャ

プレゼンテーション層（UI コンポーネント）、カスタムフック層、Zustand ストア層、Monaco Editor / ブラウザ API 層に責務を分離しています。

```mermaid
flowchart LR
    subgraph UI["Presentation (components/)"]
        EditorUI["editor/<br/>Toolbar, Tabs, SplitPane,<br/>Search, CommandPalette, Indent"]
        SettingsUI["settings/<br/>Theme, Editor, File, General"]
        PwaUI["pwa/<br/>Install, Offline, Update"]
    end

    subgraph Hooks["Hooks (hooks/)"]
        EditorHooks["editor/<br/>actions, commands, options,<br/>search-logic, monaco-theme"]
        UIHooks["ui/ & core/<br/>focus-trap, global-keydown,<br/>drag, swipe, long-press"]
        PlatformHooks["platform/<br/>mobile-detection, pwa,<br/>virtual-keyboard, web-vitals"]
    end

    subgraph Store["State Management (lib/store/)"]
        SettingsStore["editor-settings-store<br/>(永続化あり)"]
        FileStore["file-store<br/>(永続化あり)"]
        SplitStore["split-view-store"]
        SearchStore["search-store"]
        IndentStore["indent-store"]
        InstanceStore["editor-instance-store"]
        AnnouncerStore["announcer-store"]
    end

    subgraph Runtime["Runtime & Storage"]
        Monaco["Monaco Editor"]
        Storage["safeLocalStorage"]
        I18n["i18next (ja / en)"]
        Theme["ThemeProvider + Custom CSS Vars"]
    end

    UI --> Hooks
    Hooks --> Store
    Store --> UI
    InstanceStore <--> Monaco
    SettingsStore <--> Storage
    FileStore <--> Storage
    SettingsStore --> Theme
    SettingsStore --> I18n
```

### データフロー（編集・検索・設定反映）

```mermaid
sequenceDiagram
    actor User as ユーザー
    participant UI as Component / Hook
    participant Store as Zustand Store
    participant Storage as safeLocalStorage
    participant Monaco as Monaco Editor

    User->>UI: キー入力 / ツールバー操作 / 設定変更
    UI->>Store: アクション実行 (updateFile / updateSettings 等)
    Store-->>Storage: 永続化対象の状態を保存
    Store-->>UI: セレクタ経由で必要なコンポーネントのみ再描画
    UI->>Monaco: updateOptions / デコレーション / テーマ適用
    Monaco-->>UI: カーソル位置・行数・コンテンツ変更イベント
```

## 主な機能

### ファイル

- **上書き保存** - File System Access API による「開く・上書き保存・名前を付けて保存」（非対応ブラウザではダウンロード）
- **文字コード・改行コード** - UTF-8 / UTF-8 BOM / UTF-16 / Shift JIS / EUC-JP / Windows-1252 を自動判別し、そのまま保存
- **Markdown プレビュー** - 編集画面と並べて表示、スクロール連動、HTML 書き出し、印刷
- **差分表示** - 保存済みの内容、または別のタブと並べて比較
- **安全策** - 未保存タブを閉じる前の確認、外部で変更されたファイルの上書き確認
- ドラッグ＆ドロップ、Windows のファイル関連付け

### エディタ

- **Monaco Editor** ベースのシンタックスハイライト・編集体験
- **分割ビュー** - 縦・横のツリー分割とドラッグ可能なスプリッター
- **インデントルーラー** - 1 行目インデント、ぶら下げインデント、マージン、タブ位置の視覚調整
- **全角スペース表示** - 全角スペース（`U+3000`）のハイライト表示
- **タブ管理** - ドラッグ並び替え、中クリック閉じ、右クリック/長押しコンテキストメニュー（左/右/他/すべて閉じる・複製・リネーム）
- **モバイル対応** - タブのスワイプ切替、フォーカスモード、クイックアクションバー

### 検索・置換

- リアルタイム検索・ハイライト
- 大文字小文字の区別（`Alt+C`）、単語単位（`Alt+W`）、正規表現（`Alt+R`）
- 1 件置換・一括置換
- 検索履歴ナビゲーション（`Alt+↑` / `Alt+↓`）
- `Tab` キーによる検索 ↔ 置換入力間のフォーカス移動

### テーマ・設定

- **基本テーマ**: ライト / ダーク / システム連動（OS の `prefers-color-scheme` 連動）
- **12 種類のカスタムテーマ**
  - ダーク: Midnight Aurora, Synthwave '84, Tokyo Night, Nord Deep, GitHub Dark, Dracula Pro
  - ライト: Cherry Blossom, Ocean Breeze, GitHub Light, Mint Fresh, Sunset Glow, Lavender Dream
- **エディタ設定**: フォント名・サイズ（プレビュー付き）、行番号、ルーラー、折り返し、半角/全角スペース表示
- **ファイル設定**: 自動保存・保存間隔、新規ファイルの文字コードと改行コード
- **一般設定**: 日本語 / 英語 UI 切り替え（`i18next`）、PWA インストール
- ドラッグ移動・リサイズ対応の設定ダイアログ

### アクセシビリティ・PWA・品質

- キーボード操作、モーダルのフォーカストラップ、`aria-live` アナウンサー、スキップリンク
- PWA 対応（インストール案内、オフライン検知、更新通知）
- 構造化データ（JSON-LD）、OGP、サイトマップ自動生成
- Web Vitals モニタリング（CLS, INP, FCP, LCP, TTFB）と Error Boundary

## 技術スタック

| カテゴリ          | 技術                              |
| ----------------- | --------------------------------- |
| ビルド / 開発     | Vite 8 (Rolldown), React 18       |
| 言語              | TypeScript 5.9 (Strict)           |
| スタイリング      | Tailwind CSS                      |
| UI コンポーネント | Radix UI, shadcn/ui, Lucide Icons |
| エディタ          | Monaco Editor                     |
| 状態管理          | Zustand                           |
| 国際化            | i18next, react-i18next            |
| テスト            | Vitest 5, React Testing Library   |
| Lint / Format     | Oxlint, Oxfmt, Husky              |
| CI/CD             | GitHub Actions, CodeQL, Cloudflare Workers |

## セットアップ

### 必要条件

- Node.js 22 以上
- npm 10 以上

### インストール・起動

```bash
git clone https://github.com/bright-broom/zen-editor.git
cd zen-editor
npm ci
npm run dev
```

[http://localhost:5173](http://localhost:5173) で起動します。

### コマンド一覧

```bash
npm run dev            # Vite 開発サーバー起動
npm run build          # Vite (Rolldown) プロダクションビルド
npm run preview        # ビルド結果のプレビュー起動
npm run lint           # Oxlint チェック
npm run lint:fix       # Oxlint 自動修正
npm run typecheck      # TypeScript 型チェック
npm run format         # Oxfmt フォーマット
npm run format:check   # Oxfmt フォーマット確認
npm run test           # Vitest (watch モード)
npm run test:run       # Vitest (単発実行)
npm run test:coverage  # カバレッジレポート生成
```

## プロジェクト構造

```text
zen-editor/
├── index.html                 # HTML エントリ・SEO メタデータ・CSP・JSON-LD
├── vite.config.ts             # Vite (Rolldown) + Vitest 統合設定
├── .oxlintrc.json             # Oxlint 設定
├── .oxfmtrc.json              # Oxfmt 設定
├── src/
│   ├── main.tsx               # React 18 エントリポイント
│   └── App.tsx                # ルートコンポーネント・ErrorBoundary
├── app/
│   ├── styles/                # 分割スタイル (components, editor, mobile, animations, accessibility)
│   └── globals.css            # デザイントークン (CSS 変数) とベーススタイル
├── components/
│   ├── editor/                # エディタ UI (toolbar, file-tabs, split-pane, status-bar, command-palette)
│   │   ├── indent/            # インデントルーラー
│   │   └── search/            # 検索・置換ダイアログ
│   ├── settings/              # 設定ダイアログと各タブ (theme, editor, file, general)
│   ├── providers/             # Theme / PWA / Root プロバイダー
│   ├── layout/                # ErrorBoundary・言語同期・LiveAnnouncer・SkipLink・WebVitals
│   ├── pwa/                   # インストール案内・オフライン/更新通知
│   └── ui/                    # 共通 UI プリミティブ
├── hooks/                     # カスタムフック (core / editor / ui / platform)
├── lib/
│   ├── config/                # ブレークポイント・定数・環境変数・機能フラグ
│   ├── store/                 # Zustand ストア群
│   ├── themes/                # ダーク/ライト 12 テーマ定義
│   ├── i18n/                  # 日本語 / 英語翻訳 (ja.ts / en.ts)
│   ├── types/                 # 型定義
│   └── utils/                 # ユーティリティ (data / dom / editor / security / storage)
├── __tests__/                 # ユニットテスト (hooks/, lib/)
├── .github/workflows/         # CI・CodeQL ワークフロー
├── public/                    # アイコン・manifest・sitemap.xml・静的ファイル
└── docs/                      # 設計・開発ドキュメント
```

## キーボードショートカット

| ショートカット              | 機能                           |
| --------------------------- | ------------------------------ |
| `Ctrl+P` / `⌘P`             | コマンドパレットを開く         |
| `Ctrl+F` / `⌘F`             | 検索ダイアログを開く           |
| `Ctrl+H` / `⌘H`             | 置換モード切り替え             |
| `Ctrl+,` / `⌘,`             | 設定ダイアログを開く           |
| `Ctrl+N` / `⌘N`             | 新規ファイル                   |
| `Ctrl+O` / `⌘O`             | ファイルを開く                 |
| `Ctrl+S` / `⌘S`             | ファイルを保存                 |
| `Ctrl+Shift+S` / `⌘⇧S`      | 名前を付けて保存               |
| `Alt+P`                     | Markdown プレビュー            |
| `Alt+D`                     | 差分を表示                     |
| `Ctrl+\` / `⌘\`             | 縦分割                         |
| `Enter` / `Shift+Enter`     | 次 / 前の検索結果へ移動        |
| `Tab` / `Shift+Tab`         | 検索 ↔ 置換ボックス間移動      |
| `Alt+↑` / `Alt+↓`           | 検索履歴を前後移動             |
| `Alt+C` / `Alt+W` / `Alt+R` | 大文字小文字 / 単語 / 正規表現 |
| `Escape`                    | ダイアログ・メニューを閉じる   |

## 開発・CI/CD フロー

```mermaid
flowchart LR
    Dev["機能実装・修正"] --> Commit["git commit"]
    Commit --> Hook["Husky pre-commit<br/>(lint-staged: oxlint --fix / oxfmt)"]
    Hook --> PR["Pull Request 作成"]
    PR --> CI1["CI / Lint (Oxlint)"]
    PR --> CI2["CI / Type Check + Vitest + Vite Build"]
    PR --> CI3["CodeQL 解析"]
    PR --> CI4["Cloudflare Workers"]
    CI1 & CI2 & CI3 & CI4 --> Merge["main へマージ"]
    Merge --> Deploy["Production デプロイ"]
```

## AI エージェント向け

このプロジェクトは各種 AI コーディングアシスタント向けの設定ファイルを備えています。変更前に `docs/` 配下のドキュメントを参照してください。

| AI Tool                | 設定ファイル   |
| ---------------------- | -------------- |
| Claude Code            | `CLAUDE.md`    |
| Cursor                 | `.cursorrules` |
| OpenAI Codex / ChatGPT | `AGENTS.md`    |

## ライセンス

MIT License
