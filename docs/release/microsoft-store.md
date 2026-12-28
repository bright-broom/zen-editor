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
| プライバシーポリシー（日英併記）                                  | 準備済み | `https://zen-editor.brightbroom.dpdns.org/privacy.html`      |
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

### Step 2: MSIX パッケージを生成

1. GitHub Actions の **Build Windows MSIX** を実行する（`app_version` は前回より大きい `x.y.z.0`）。
2. ワークフローが Windows 上で **インストール・起動・ファイル関連付け** を確認する。失敗したパッケージは提出しない。
3. 成果物 `zen-editor-msix` から `ZenEditor.msixbundle` を取り出す。

#### 1.0.1.0 で起きた不具合（再発防止）

| 症状                                                   | 原因                                                                                                                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Store からのインストールが必ず `0x80073D2F` で失敗する | `runFullTrust` が未宣言（Edge をホストにするアプリでは必須）                                                                   |
| インストールできても起動しない                         | 起動引数が Edge の期待する形と違う（`--app-id` と `--ip-edge-aumid` がない、`--app-fallback-url` ではなく `--app-url` を指定） |

`--app-id` は `manifest.json` の `id` から決まる。`id` や公開 URL を変えたら計算し直すこと（計算方法はワークフロー内のコメントを参照）。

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
5. **ストア登録情報**: 下のテンプレート（日本語 / 英語）と画像（`docs/release/store-assets/`）を登録。
6. **申請オプション**: `runFullTrust` の理由欄に、下の「制限付き機能の理由」を入力する。
7. **認定用のメモ（Notes for certification）**: 下記テキストを貼り付けて **申請を提出**。

---

## 3. 名前

ストアの検索は、製品名に含まれる言葉の影響が大きい。2026-12-28 の時点で「zen editor」は 1 位だが、「テキストエディタ」「markdown エディタ」「shift jis」では上位 40 件に入っていない。一方、「Markdown エディタ」を名前に含むアプリは、評価がなくても上位に出ている。

そのため、製品名に用途を足す（事前に Partner Center で名前を予約する）。

| 言語   | 製品名                                            |
| ------ | ------------------------------------------------- |
| 日本語 | `Zen Editor - テキストエディタ・メモ帳・Markdown` |
| 英語   | `Zen Editor - Text, Markdown & Code Editor`       |

## 4. ストア掲載文（1.1.0）

### 日本語（ja-JP）

**短い説明**

```text
メモから Markdown、コードまで軽快に書ける無料のテキストエディタ。Shift JIS の自動判別、リアルタイムプレビュー、差分表示に対応。AI も広告も登録もなし、オフラインで使えます。
```

**説明**

```text
Zen Editor は、メモからコードまで軽快に書ける、無料のテキストエディタです。AI 機能も広告もアカウント登録もありません。

■ メモ帳の代わりに
・開いたファイルをそのまま上書き保存
・複数のファイルをタブで切り替え
・閉じても、次に開いたときに続きから再開
・Shift JIS、EUC-JP、UTF-8、UTF-16 を自動判別。改行コードもそのまま保持

■ Markdown に
・編集しながらプレビューを横に表示
・表やチェックリストに対応
・HTML への書き出しと印刷

■ コードや設定ファイルに
・80 以上の言語を色分け表示
・保存前の変更点や、2 つのファイルの違いを並べて比較
・正規表現での検索と置換
・縦横の画面分割、コマンドパレット、12 種類のカラーテーマ

■ 日本語の文章に
・全角スペースを見えるように表示
・文字数と選択範囲の文字数を表示

■ 安心して使えるように
・書いた内容が外部に送信されることはありません
・一度起動すれば、オフラインでも使えます
```

**製品の機能**

```text
開いたファイルをそのまま上書き保存
Markdown のリアルタイムプレビュー
変更点・2 ファイルの差分を並べて表示
Shift JIS・EUC-JP・UTF-8・UTF-16 を自動判別
80 以上の言語のシンタックスハイライト
正規表現に対応した検索と置換
縦横の画面分割とタブ
文字数カウントと全角スペースの表示
HTML 書き出しと印刷
12 種類のカラーテーマとダークモード
オフライン対応・広告なし・登録不要
```

**このバージョンの最新情報（1.1.0）**

```text
・Store からインストールできない、起動しない不具合を修正しました
・開いたファイルをそのまま上書き保存できるようになりました
・Markdown のリアルタイムプレビューを追加しました
・保存前の変更点やファイル同士の差分を表示できるようになりました
・Shift JIS、EUC-JP、UTF-16 の自動判別と保存に対応しました
・HTML への書き出し、印刷、ファイルのドラッグ＆ドロップに対応しました
```

**検索キーワード**

```text
テキストエディタ
メモ帳
Markdown エディタ
コードエディタ
Shift JIS
差分 比較
文字数カウント
```

### English (en-US)

**短い説明**

```text
A free, fast text editor for notes, Markdown and code. Live preview, side-by-side diff and automatic encoding detection. No AI, no ads, no account, and it works offline.
```

**説明**

```text
Zen Editor is a free, fast text editor for notes, Markdown and code. No AI, no ads, no account.

A better Notepad
- Open a file, edit it, and save it in place
- Keep several files open in tabs
- Pick up where you left off the next time you open the app
- Detects UTF-8, UTF-16, Windows-1252, Shift JIS and EUC-JP, and keeps line endings as they were

Made for Markdown
- Live preview next to the editor
- Tables and task lists
- Export to HTML and print

Ready for code and config files
- Syntax highlighting for 80+ languages
- Compare unsaved changes, or any two open files, side by side
- Find and replace with regular expressions
- Split view, command palette and 12 color themes

Private by design
- What you write never leaves your device
- Works offline after the first launch
```

**製品の機能**

```text
Save files in place
Live Markdown preview
Side-by-side diff for unsaved changes or two files
Detects UTF-8, UTF-16, Windows-1252, Shift JIS and EUC-JP
Syntax highlighting for 80+ languages
Find and replace with regular expressions
Tabs and split view
Character count and visible full-width spaces
HTML export and printing
12 color themes and dark mode
Works offline, no ads, no account
```

**このバージョンの最新情報（1.1.0）**

```text
- Fixed an issue that prevented the app from installing and starting
- Save files in place instead of downloading a copy
- New live Markdown preview
- New side-by-side diff for unsaved changes and open files
- Detects and saves Shift JIS, EUC-JP, UTF-16 and Windows-1252
- HTML export, printing and drag-and-drop to open files
```

**検索キーワード**

```text
text editor
notepad
markdown editor
code editor
diff compare
regex replace
distraction free
```

### 制限付き機能の理由（runFullTrust）

```text
This app is a Progressive Web App packaged with the Hosted App model (the same model PWABuilder uses). Windows requires runFullTrust for packages whose host runtime is Microsoft Edge (Microsoft.MicrosoftEdge.Stable). The package contains no executable code of its own.
```

### 認定用のメモ（Notes for certification）

```text
Version 1.0.1.0 could not be installed because the package did not declare runFullTrust (error 0x80073D2F). This version fixes that. Zen Editor is a text and code editor PWA hosted by Microsoft Edge. No login is required. Files are read and written only when the user opens or saves them, and content is never sent to a server. To test: launch the app, type text, press Ctrl+S to save, and press Alt+P to preview Markdown.
```
