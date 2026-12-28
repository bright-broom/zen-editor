# App Store・Google Play 公開ガイド

iPhone・iPad・Android 版は、Web 版を Capacitor 8 で包み、ファイル操作を自作のプラグイン（`Documents`）で補っています。

| 項目                       | 値                                                  |
| -------------------------- | --------------------------------------------------- |
| Bundle ID / Application ID | `dev.brightbroom.zeneditor`                         |
| Apple ID                   | `6852956874`                                        |
| SKU                        | `zen-editor-ios`                                    |
| プライバシーポリシー       | `https://zen-editor.brightbroom.dpdns.org/privacy`  |
| サポート                   | `https://github.com/bright-broom/zen-editor/issues` |

## 仕組み

| 部分                 | ファイル                                                                       |
| -------------------- | ------------------------------------------------------------------------------ |
| Web 側の窓口         | `lib/native/documents.ts`                                                      |
| iOS のプラグイン     | `ios/App/App/DocumentsPlugin.swift`                                            |
| Android のプラグイン | `android/app/src/main/java/dev/brightbroom/zeneditor/DocumentsPlugin.java`     |
| アプリ用のビルド     | `npm run build:native`（紹介ページを除いてビルドし、両方のプロジェクトへ反映） |

- 開いたファイルの場所を端末が覚えるため、次に起動したあとも同じファイルへ上書き保存できる。
- Android 版は通信の権限（`INTERNET`）を持たない。

## テスト

Pull Request で `Build iOS` と `Build Android` が動き、シミュレータで「開く → 編集 → 上書き保存 → 再起動して再開」を確かめる。結果の画面は成果物に残る。

CI の iOS 26.5 シミュレータでは、ファイル選択画面で選んだファイルを iOS がアプリへ渡せない（`NSFileProviderErrorDomain -1005`）。CI では選択画面が出るところまでを確かめ、ファイルは別アプリから開く経路で渡す。選択画面から開く操作は、提出前に手元の Mac で `bash e2e/native/run-ios.sh "iPhone 17 Pro Max" ja` を動かすか、TestFlight を入れた実機で確かめる。

## iOS の提出

```bash
npm ci --include=dev && npm run build:native
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath /tmp/ZenEditor.xcarchive \
  DEVELOPMENT_TEAM=4B3XTBAKXR CODE_SIGNING_ALLOWED=NO archive
xcodebuild -exportArchive -archivePath /tmp/ZenEditor.xcarchive \
  -exportOptionsPlist ExportOptions.plist -exportPath /tmp/ZenEditor-export \
  -allowProvisioningUpdates
```

アップロードのたびに `CURRENT_PROJECT_VERSION` を上げる。

## Android の提出

1. Play Console の開発者アカウントを作る（登録料と本人確認が必要）。
2. アップロード鍵を作り、`ANDROID_KEYSTORE_PATH`・`ANDROID_KEYSTORE_PASSWORD`・`ANDROID_KEY_ALIAS` を設定して `./gradlew bundleRelease` を実行する。鍵はリポジトリに入れない。
3. 2023年11月13日より後に作った個人アカウントは、12人以上が14日間続けて参加するクローズドテストのあとに、製品版の公開を申請できる。

データ セーフティの回答：収集なし、共有なし。広告なし。対象年齢 13 歳以上。

## 掲載文

### 日本語

**名前**：`Zen Editor - メモ帳・テキストエディタ`

**サブタイトル**：`Shift JISも開ける、広告なしのエディタ`

**キーワード**

```text
txt,csv,文字コード,文字化け,マークダウン,markdown,差分,比較,文字数カウント,メモ,ノート,執筆,プレーンテキスト,utf-8,オフライン,置換,正規表現,json,log
```

**プロモーションテキスト**

```text
パソコンで作った古いテキストや CSV も、文字化けせずに開いて、そのまま上書き保存。広告も登録もない、無料のテキストエディタです。
```

**説明**

```text
Zen Editor は、メモから設定ファイルまで軽快に書ける、無料のテキストエディタです。広告も AI も、アカウント登録もありません。

■ 開いて、直して、そのまま保存
・「ファイル」アプリの文書を直接開き、同じ場所に上書き保存
・ほかのアプリから、テキストや CSV を Zen Editor で開ける
・複数のファイルを切り替えながら編集
・閉じても、次に開いたときに続きから再開

■ 古い Windows のファイルも読める
・Shift JIS、EUC-JP、UTF-8、UTF-16 を自動で判別
・元の文字コードと改行コードのまま保存

■ Markdown に
・仕上がりをすぐにプレビュー
・見出し、箇条書き、かぎ括弧などをキーボードの上から入力
・HTML への書き出しと印刷

■ 日本語の文章に
・文字数をいつも表示
・全角スペースと半角スペースを見分けられる印

■ 直しやすい
・検索と置換（正規表現にも対応）
・保存前の変更点を色分けして表示
・12 種類の配色とダークモード

■ 安心して使えるように
・書いた内容を開発者が集めることはありません
・オフラインで使えます
```

### English

**Name**: `Zen Editor: Notepad & Markdown`

**Subtitle**: `Text file editor with no ads`

**Keywords**

```text
txt,csv,plain,writing,notes,diff,compare,character count,regex,encoding,json,log,offline,code,utf-8
```

**Promotional text**

```text
Open a text file, edit it, and save it right where it was. Free, with no ads and no account.
```

**Description**

```text
Zen Editor is a free, fast text editor for notes, Markdown and config files. No ads, no AI, no account.

OPEN, EDIT, SAVE IN PLACE
- Open documents from the Files app and save them back to the same spot
- Open text and CSV files from other apps
- Switch between several files
- Pick up where you left off the next time you open the app

MADE FOR MARKDOWN
- Preview the finished page with one tap
- Type headings, lists and quotes from the bar above the keyboard
- Export to HTML and print

READS OLDER FILES
- Detects UTF-8, UTF-16, Windows-1252, Shift JIS and EUC-JP
- Keeps the original encoding and line endings when you save

EASY TO FIX
- Find and replace, with regular expressions
- See what changed before you save
- Character count always in view
- 12 color themes and dark mode

PRIVATE BY DESIGN
- The developer does not collect what you write
- Works offline
```

### 審査メモ（App Review）

```text
Zen Editor is a text file editor. No account or login is needed, there are no in-app purchases, and the app does not use any external services.

How to test
1. Tap "Open", choose any .txt, .md or .csv file in the Files app.
2. Edit the text, then tap "Save". The original file is updated in place.
3. Tap "New", type some text, then tap "Save" to choose where to create the file.
4. Tap the book icon to preview Markdown. Tap "..." for all commands, including Share, Print, Export as HTML and Show diff.

Native features: in-place editing through the system document picker with security-scoped bookmarks, opening documents from other apps, the share sheet, and printing. All content stays on the device and the app works offline.
```
