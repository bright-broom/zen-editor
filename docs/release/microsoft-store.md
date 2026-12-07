# Microsoft Store 公開ガイド（PWABuilder / MSIX）

Zen Editor を PWA として Microsoft Store へ公開するための手順書と、Partner Center にそのまま入力できるストア掲載文・設定値一覧です。

---

## 1. リポジトリ側で準備済みの要件

| 項目                                                              | 状態     | ファイル / URL                                               |
| ----------------------------------------------------------------- | -------- | ------------------------------------------------------------ |
| Web App Manifest (PNG + Maskable + Shortcuts + File Handlers)     | 準備済み | `public/manifest.json`                                       |
| PNG アイコン一式 (`48` 〜 `512px` + Maskable `192`/`512px`)       | 準備済み | `public/icons/*.png`                                         |
| ストア用 PNG スクリーンショット (`1280x720`, `540x960`)           | 準備済み | `public/screenshot-wide.png`, `public/screenshot-narrow.png` |
| Service Worker（オフラインキャッシュ + `SKIP_WAITING`）           | 準備済み | `public/sw.js`                                               |
| Windows File Handling API (`window.launchQueue`) & ショートカット | 準備済み | `src/App.tsx`                                                |
| プライバシーポリシー（日英併記）                                  | 準備済み | `https://zen-editor.brightbroom.dpdns.org/privacy.html`                 |
| HTTPS + セキュリティヘッダー（CSP / HSTS / `X-Frame-Options`）    | 準備済み | `public/_headers`, `wrangler.jsonc`                          |

---

## 2. 公開ステップ

### Step 1: Partner Center でアプリを予約

1. [Microsoft Partner Center](https://partner.microsoft.com/dashboard) にサインイン（未登録の場合は Windows アプリ開発者アカウントを作成）。
2. **アプリとゲーム** → **新しい製品** → **MSIX または PWA アプリ** を選択し、`Zen Editor` を予約。
3. 左メニュー **製品管理 → 製品 ID** から以下 3 つをメモする：
   - **Package/Identity/Name**（例: `12345YourPublisher.ZenEditor`）
   - **Package/Identity/Publisher**（例: `CN=XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX`）
   - **Package/Properties/PublisherDisplayName**

### Step 2: PWABuilder で MSIX パッケージを生成

1. [PWABuilder](https://www.pwabuilder.com/) を開き、`https://zen-editor.brightbroom.dpdns.org` を入力して **Start**。
2. Manifest / Service Worker / Security のチェックがすべて通っていることを確認。
3. **Package for stores** → **Windows** → **Generate Package** を選択し、Step 1 の値を入力：
   - **Package ID**: Partner Center の `Package/Identity/Name`
   - **Publisher ID**: Partner Center の `Package/Identity/Publisher`
   - **Publisher Display Name**: Partner Center の `PublisherDisplayName`
   - **App Version**: `1.0.0.0`
   - **Host Version**: `1.0.0.0`
4. ダウンロードした ZIP を展開し、`.msixbundle` を取り出す。

### Step 3: Partner Center で申請を作成・提出

1. **価格と公開状況**: 無料 / 公開対象マーケットを選択。
2. **プロパティ**:
   - カテゴリ: **開発者ツール**（Developer tools）または **仕事効率化**（Productivity）
   - プライバシーポリシー URL: `https://zen-editor.brightbroom.dpdns.org/privacy.html`
   - サポート URL: `https://github.com/bright-broom/zen-editor/issues`
   - Web サイト: `https://zen-editor.brightbroom.dpdns.org`
3. **年齢制限（IARC）**:
   - 質問票に回答（ユーザー間通信なし / 課金なし / 個人情報収集なし → 全年齢対象 3+）。
   - 発行された `iarc_rating_id` は、必要に応じて `public/manifest.json` にも追記可能。
4. **パッケージ**: Step 2 の `.msixbundle` をアップロード。
5. **ストア登録情報**: 下のテンプレート（日本語 / 英語）とスクリーンショット（`public/screenshot-wide.png`, `public/screenshot-narrow.png`）を登録。
6. **認定用のメモ（Notes for certification）**: 下記テキストを貼り付けて **申請を提出**。

---

## 3. ストア掲載文テンプレート（コピー用）

### 日本語（ja-JP）

- **アプリ名**: `Zen Editor`
- **短い説明**:
  > 軽量・高速で集中できるテキスト＆コードエディタ。分割表示・正規表現検索・12種のテーマに対応し、オフラインでも安全に動作します。
- **説明**:
  > Zen Editor は、余計な装飾を省いた高速・ミニマルなテキスト＆コードエディタです。
  >
  > Monaco Editor をベースに、日々のメモ書きからソースコードの編集まで軽快にこなせます。編集中のデータはすべて端末のローカルストレージのみに保存され、外部サーバーへ送信されることはありません。
  >
  > 【主な機能】
  > ・シンタックスハイライト対応の高速エディタ（Monaco Editor ベース）
  > ・縦／横の分割ビューとドラッグ可能なスプリッター
  > ・複数タブ管理（ドラッグ並び替え・複製・リネーム・一括クローズ）
  > ・インデントルーラーと全角スペース（U+3000）の可視化
  > ・リアルタイム検索・置換（正規表現／大文字小文字区別／単語単位／履歴対応）
  > ・コマンドパレット（Ctrl+P）によるキーボード中心の操作
  > ・ライト／ダーク／システム連動＋12種類のカスタムカラーテーマ
  > ・ローカルファイル関連付け対応（エクスプローラーから直接開くことが可能）
  > ・ログイン不要・完全オフライン対応のプライバシーファースト設計
- **検索キーワード**: `テキストエディタ`, `コードエディタ`, `メモ帳`, `Markdown`, `正規表現`, `オフライン`, `開発者ツール`

### English (en-US)

- **App Name**: `Zen Editor`
- **Short Description**:
  > Fast, distraction-free text and code editor with split panes, regex find & replace, 12 themes, and full offline support.
- **Description**:
  > Zen Editor is a fast, minimal text and code editor designed for focused writing and coding.
  >
  > Powered by Monaco Editor, it handles everything from quick notes to source code with zero clutter. All files and preferences stay strictly on your device—nothing is ever uploaded to external servers.
  >
  > Key Features:
  >
  > - Syntax highlighting and smooth editing powered by Monaco Editor
  > - Vertical and horizontal split panes with draggable splitters
  > - Multi-tab management with drag-to-reorder and context actions
  > - Indent ruler and full-width space visibility
  > - Real-time Find & Replace with Regex, Match Case, Whole Word, and search history
  > - Keyboard-first Command Palette (Ctrl+P)
  > - Light, Dark, System, and 12 curated color themes
  > - Native file association support and offline-ready PWA architecture
  > - Privacy-first: no account, no tracking, 100% local storage
- **Search Terms**: `text editor`, `code editor`, `notepad`, `markdown`, `regex`, `offline`, `developer tools`

### 認定用のメモ（Notes for certification）

> Zen Editor is a client-side text and code editor PWA. No login or account is required. All files and settings are stored locally on the user's device via localStorage and never transmitted to external servers. You can immediately create, edit, search, split-view, and save local text/code files upon launch.
