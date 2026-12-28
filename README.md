# Zen Editor

メモ、Markdown、コードを書ける無料のテキストエディタです。広告も AI も、アカウント登録もありません。

**[ブラウザで使う](https://zen-editor.brightbroom.dpdns.org/)** ・ **[Microsoft Store で入手](https://apps.microsoft.com/detail/9PLMJK1G39N2)** ・ [紹介ページ](https://zen-editor.brightbroom.dpdns.org/about/)

![Markdown を編集しながらプレビューしている画面](docs/release/store-assets/ja-preview.png)

- **古い Windows のファイルも読める**：Shift JIS、EUC-JP、UTF-8、UTF-16 を自動で判別し、元の文字コードのまま保存
- **Markdown を見ながら書ける**：プレビュー、HTML 書き出し、印刷
- **変更したところがわかる**：保存前の変更点や、2つのファイルの差分を並べて表示
- **書いた内容は外に出ない**：端末の中だけに保管し、オフラインでも使える

インストールせずに使える道具もあります：[文字化けを直す](https://zen-editor.brightbroom.dpdns.org/encoding/) ・ [文字数カウント](https://zen-editor.brightbroom.dpdns.org/count/) ・ [文章の比較](https://zen-editor.brightbroom.dpdns.org/diff/)

> **English**: Zen Editor is a free text editor for notes, Markdown and code, with live preview, side-by-side diff and automatic encoding detection (UTF-8, UTF-16, Shift JIS, EUC-JP, Windows-1252). No ads, no AI, no account. [Open it in your browser](https://zen-editor.brightbroom.dpdns.org/) or [read more](https://zen-editor.brightbroom.dpdns.org/en/about/).

不具合や要望は [Issues](https://github.com/bright-broom/zen-editor/issues) へどうぞ。

---

ここから下は開発者向けです。React 18、TypeScript、Tailwind CSS、Monaco Editor、Vite 8 で作っています。iPhone・iPad・Android 版は Capacitor 8 を使います（[公開ガイド](docs/release/app-store.md)）。

## 目次

- [アーキテクチャ](#アーキテクチャ)
- [主な機能](#主な機能)
- [技術スタック](#技術スタック)
- [セットアップ](#セットアップ)
- [プロジェクト構造](#プロジェクト構造)
- [キーボードショートカット](#キーボードショートカット)
- [開発・CI/CD フロー](#開発cicd-フロー)
- [AI エージェント向け](#ai-エージェント向け)
- [ライセンス](#ライセンス)

## アーキテクチャ

画面の構成は [docs/components/editor.md](docs/components/editor.md)、設計の考え方は [docs/architecture/README.md](docs/architecture/README.md) にまとめています。

## 主な機能

### ファイル

- **上書き保存** - File System Access API による「開く・上書き保存・名前を付けて保存」（非対応ブラウザではダウンロード）
- **文字コード・改行コード** - UTF-8 / UTF-8 BOM / UTF-16 / Shift JIS / EUC-JP / Windows-1252 を自動判別し、そのまま保存
- **Markdown プレビュー** - 編集画面と並べて表示、スクロール連動、HTML 書き出し、印刷
- **差分表示** - 保存済みの内容、または別のタブと並べて比較
- **安全策** - 未保存タブを閉じる前の確認、外部で変更されたファイルの上書き確認
- ドラッグ＆ドロップ、Windows のファイル関連付け

### エディタ

- **Monaco Editor** による色分けと編集（PC）、端末標準の入力欄（スマホ）
- **画面分割** - 左右・上下のツリー分割。同じ文書を並べて編集できる
- **集中モード** - 本文以外を隠す
- **ルーラー** - 半角の桁数とカーソル位置を表示
- **スペースの表示** - 半角スペースに点、全角スペース（`U+3000`）に枠を付ける（スマホでも表示）
- **タブ管理** - 並べ替え、中クリックで閉じる、右クリックメニュー（複製・名前の変更・まとめて閉じる）
- **編集内容の自動保管** - 保存前の内容も IndexedDB に残り、次に開いたときに再開できる

### スマホ

- 画面下の操作バー（新規・開く・検索・戻す・保存）
- キーボードの上に、字下げと記号の入力補助
- ファイル一覧、全画面プレビュー、共有

### 検索・置換

- 入力に合わせた検索と強調表示、結果の一覧
- 大文字小文字の区別（`Alt+C`）、単語単位（`Alt+W`）、正規表現（`Alt+R`、複数行と `$1` に対応）
- 1 件置換・一括置換、検索履歴

### テーマ・設定

- **基本テーマ**: ライト / ダーク / システム連動（OS の `prefers-color-scheme` 連動）
- **12 種類のカスタムテーマ**
  - ダーク: Midnight Aurora, Synthwave '84, Tokyo Night, Nord Deep, GitHub Dark, Dracula Pro
  - ライト: Cherry Blossom, Ocean Breeze, GitHub Light, Mint Fresh, Sunset Glow, Lavender Dream
- **文字と表示**: フォント、大きさ、行の高さ、字下げの幅、行番号、ルーラー、折り返し、スペースの印
- **ファイル設定**: 自動保存・保存間隔、新規ファイルの文字コードと改行コード
- **一般設定**: 日本語 / 英語 UI 切り替え（`i18next`）、PWA インストール
- 変更はその場で反映される

### アクセシビリティ・PWA・品質

- キーボード操作、モーダルのフォーカストラップ、`aria-live` アナウンサー、スキップリンク
- PWA 対応（インストール案内、オフライン検知、更新通知）
- 構造化データ（JSON-LD）、OGP、サイトマップ自動生成

## 技術スタック

| カテゴリ          | 技術                                        |
| ----------------- | ------------------------------------------- |
| ビルド / 開発     | Vite 8 (Rolldown), React 18                 |
| 言語              | TypeScript 5.9 (Strict)                     |
| スタイリング      | Tailwind CSS                                |
| UI コンポーネント | Radix UI, shadcn/ui, Lucide Icons           |
| エディタ          | Monaco Editor                               |
| 状態管理          | Zustand                                     |
| 国際化            | i18next, react-i18next                      |
| テスト            | Vitest 5, React Testing Library, Playwright |
| Lint / Format     | Oxlint, Oxfmt, Husky                        |
| CI/CD             | GitHub Actions, CodeQL, Cloudflare Workers  |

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
npm run test:e2e       # Playwright 操作テスト（先に build が必要）
npm run test:coverage  # カバレッジレポート生成
npm run build:native   # iOS・Android 用にビルドして反映
npm run deploy         # 本番へ公開（Cloudflare Workers）
```

## プロジェクト構造

[docs/developments/project-structure-guide.md](docs/developments/project-structure-guide.md) を参照してください。

## キーボードショートカット

| ショートカット              | 機能                           |
| --------------------------- | ------------------------------ |
| `Ctrl+P` / `⌘P`、`F1`       | すべての操作                   |
| `Ctrl+N` / `⌘N`             | 新規ファイル                   |
| `Ctrl+O` / `⌘O`             | ファイルを開く                 |
| `Ctrl+S` / `⌘S`             | 保存                           |
| `Ctrl+Shift+S` / `⌘⇧S`      | 名前を付けて保存               |
| `F2`                        | ファイル名を変更               |
| `Ctrl+W` / `⌘W`             | ファイルを閉じる               |
| `Ctrl+Tab`                  | 次のタブ（`Shift` で前のタブ） |
| `Ctrl+F` / `⌘F`             | 検索                           |
| `Ctrl+H` / `⌘⌥F`            | 置換                           |
| `F3` / `Shift+F3`           | 次 / 前の検索結果              |
| `Ctrl+G` / `⌘G`             | 行へ移動                       |
| `Alt+P`                     | Markdown プレビュー            |
| `Alt+D`                     | 差分を表示                     |
| `Alt+Z`                     | 集中モード                     |
| `Ctrl+\` / `⌘\`             | 左右に分割                     |
| `Ctrl+Shift+\` / `⌘⇧\`      | 分割を閉じる                   |
| `Ctrl+,` / `⌘,`             | 設定                           |
| `Alt+C` / `Alt+W` / `Alt+R` | 検索条件の切り替え             |

ブラウザのタブで開いている場合、`Ctrl+N`、`Ctrl+W`、`Ctrl+Tab` はブラウザ側の操作になります。

## 開発・CI/CD フロー

```mermaid
flowchart LR
    Dev["機能実装・修正"] --> Commit["git commit"]
    Commit --> Hook["Husky pre-commit<br/>(lint-staged: oxlint --fix / oxfmt)"]
    Hook --> PR["Pull Request 作成"]
    PR --> CI1["CI / Lint (Oxlint)"]
    PR --> CI2["CI / Type Check + Vitest + Vite Build"]
    PR --> CI3["CodeQL 解析"]
    PR --> CI4["E2E (Playwright)"]
    CI1 & CI2 & CI3 & CI4 --> Merge["main へマージ"]
    Merge --> Deploy["npm run deploy で本番へ公開"]
```

## AI エージェント向け

このプロジェクトは各種 AI コーディングアシスタント向けの設定ファイルを備えています。変更前に `docs/` 配下のドキュメントを参照してください。

| AI Tool                | 設定ファイル   |
| ---------------------- | -------------- |
| Claude Code            | `CLAUDE.md`    |
| Cursor                 | `.cursorrules` |
| OpenAI Codex / ChatGPT | `AGENTS.md`    |

## ライセンス

[MIT License](LICENSE)
