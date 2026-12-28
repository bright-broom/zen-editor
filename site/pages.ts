import { SITE_PAGE_IDS, STORE_URL } from '../lib/constants';
import { ENCODING_LABELS, FILE_ENCODINGS } from '../lib/utils/editor/encoding';

type Language = 'ja' | 'en';
type PageId = (typeof SITE_PAGE_IDS)[number];

interface PageContent {
  nav: string;
  title: string;
  description: string;
  heading: string;
  lead: string;
  body: string;
}

export interface SitePage extends PageContent {
  id: PageId;
  language: Language;
  path: string;
}

const ORIGIN = 'https://zen-editor.brightbroom.dpdns.org';
const REPOSITORY_URL = 'https://github.com/bright-broom/zen-editor';

const getPath = (id: PageId, language: Language): string =>
  language === 'ja' ? `${id}/` : `en/${id}/`;

const encodingOptions = (values: readonly (keyof typeof ENCODING_LABELS)[]): string =>
  values.map((value) => `<option value="${value}">${ENCODING_LABELS[value]}</option>`).join('');

const encodingTool = (labels: {
  drop: string;
  choose: string;
  sample: string;
  local: string;
  source: string;
  preview: string;
  target: string;
  download: string;
}): string => `
<div class="drop" id="drop">
  <div class="actions">
    <input type="file" id="file" />
    <label class="button" for="file">${labels.choose}</label>
    <button type="button" class="button secondary" id="sample">${labels.sample}</button>
  </div>
  <p>${labels.drop}</p>
  <p>${labels.local}</p>
</div>
<p class="status" id="status" role="status"></p>
<div id="output" hidden>
  <label for="preview">${labels.preview}</label>
  <textarea id="preview" class="mono" readonly></textarea>
  <div class="fields">
    <div><label for="source">${labels.source}</label><select id="source">${encodingOptions(FILE_ENCODINGS)}</select></div>
    <div><label for="target">${labels.target}</label><select id="target">${encodingOptions(FILE_ENCODINGS)}</select></div>
    <button type="button" class="button" id="download">${labels.download}</button>
  </div>
</div>`;

const countTool = (
  labels: { text: string; placeholder: string; clear: string },
  counts: Array<[string, string]>
): string => `
<dl class="counts" aria-live="off">
  ${counts.map(([key, label]) => `<div><dt>${label}</dt><dd data-count="${key}">0</dd></div>`).join('')}
</dl>
<label for="text">${labels.text}</label>
<textarea id="text" placeholder="${labels.placeholder}"></textarea>
<div class="actions"><button type="button" class="button secondary" id="clear">${labels.clear}</button></div>`;

const diffTool = (labels: {
  before: string;
  after: string;
  swap: string;
  result: string;
}): string => `
<div class="columns mono">
  <div><label for="before">${labels.before}</label><textarea id="before" spellcheck="false"></textarea></div>
  <div><label for="after">${labels.after}</label><textarea id="after" spellcheck="false"></textarea></div>
</div>
<div class="actions"><button type="button" class="button secondary" id="swap">${labels.swap}</button></div>
<p class="status" id="summary" role="status"></p>
<div class="diff" id="result" role="region" tabindex="0" aria-label="${labels.result}" hidden></div>`;

const CONTENT: Record<Language, Record<PageId, PageContent>> = {
  ja: {
    encoding: {
      nav: '文字化けを直す',
      title: '文字化けしたファイルを直す・文字コードを変換する（無料・登録不要） | Zen Editor',
      description:
        '文字化けしたテキストや CSV を開き、Shift JIS・EUC-JP・UTF-8・UTF-16 を自動で判別して変換します。ファイルは外部に送信されません。無料、登録不要。',
      heading: '文字化けしたファイルを直す',
      lead: 'テキストや CSV の文字コードを自動で判別し、読める形で保存し直せます。',
      body: `${encodingTool({
        drop: 'ここにファイルを落としても開けます（最大 10MB）',
        choose: 'ファイルを選ぶ',
        sample: '例で試す',
        local: 'ファイルはこの端末の中だけで処理し、外部に送信しません。',
        source: '元の文字コード',
        preview: '読み取った内容',
        target: '保存する文字コード',
        download: '変換して保存',
      })}
<h2>使い方</h2>
<ol>
  <li>文字化けしたファイルを選びます。文字コードは自動で判別します。</li>
  <li>内容がまだ化けているときは、「元の文字コード」を変えてみてください。</li>
  <li>「保存する文字コード」を選び、「変換して保存」を押します。</li>
</ol>
<h2>どの文字コードを選べばよいか</h2>
<div class="table-scroll"><table>
  <thead><tr><th scope="col">使い道</th><th scope="col">おすすめ</th></tr></thead>
  <tbody>
    <tr><td>Web サイト、スマホ、Mac、プログラム</td><td>UTF-8</td></tr>
    <tr><td>Excel で CSV をダブルクリックして開く</td><td>UTF-8 (BOM)</td></tr>
    <tr><td>古い業務システムに取り込む</td><td>Shift JIS（取り込み先の指定を確認）</td></tr>
  </tbody>
</table></div>
<h2>文字化けが起きる理由</h2>
<p>文字は、番号に置き換えて保存されています。その対応表が文字コードです。保存したときと違う対応表で読むと、別の文字が表示されます。中身が壊れたわけではないので、正しい文字コードで開き直せば読めます。</p>
<p>ただし、化けた状態のまま上書き保存したファイルは、元の情報が失われていて直せないことがあります。先に元のファイルを控えておいてください。</p>
<h2>続けて編集したいとき</h2>
<p><a href="/">Zen Editor</a> なら、Shift JIS のファイルを開いて編集し、同じ文字コードのまま上書き保存できます。</p>`,
    },
    count: {
      nav: '文字数を数える',
      title: '文字数カウント（空白なし・行数・原稿用紙の枚数・バイト数） | Zen Editor',
      description:
        '文章を貼り付けるだけで、文字数、空白を除いた文字数、行数、400字詰め原稿用紙の枚数、バイト数を数えます。入力した文章は外部に送信されません。無料、登録不要。',
      heading: '文字数カウント',
      lead: '貼り付けるか書き始めると、その場で数えます。',
      body: `${countTool(
        { text: '文章', placeholder: 'ここに文章を貼り付けてください', clear: '消去' },
        [
          ['characters', '文字数'],
          ['withoutSpaces', '空白を除く文字数'],
          ['lines', '行数'],
          ['manuscriptPages', '原稿用紙（400字）'],
          ['bytes', 'バイト数（UTF-8）'],
        ]
      )}
<h2>数え方</h2>
<ul>
  <li><strong>文字数</strong>は、改行を含みません。空白は1文字と数えます。</li>
  <li><strong>空白を除く文字数</strong>は、半角と全角のスペース、タブ、改行を除きます。</li>
  <li><strong>絵文字</strong>は、見た目のとおり1文字と数えます。</li>
  <li><strong>原稿用紙</strong>は、20字×20行で改行を反映した枚数です。禁則処理や段落の字下げで、実際の枚数と少し変わることがあります。</li>
</ul>
<p>提出先によって、空白や記号の数え方が違うことがあります。応募要項などの決まりを優先してください。</p>
<h2>書いた文章は送信されません</h2>
<p>数える処理は、お使いの端末の中だけで行います。入力した文章は保存も送信もしません。ページを閉じると消えます。</p>
<h2>書きながら数えたいとき</h2>
<p><a href="/">Zen Editor</a> は、書いている間ずっと文字数を表示します。文字を選ぶと、その部分の文字数もわかります。書きかけの内容は端末に残るので、続きから再開できます。</p>`,
    },
    diff: {
      nav: '文章を比べる',
      title: 'テキストの差分を比較する（無料・登録不要） | Zen Editor',
      description:
        '2つの文章やコードを貼り付けると、変わった行を色分けして表示します。入力した内容は外部に送信されません。無料、登録不要。',
      heading: '2つの文章を比べる',
      lead: '変更前と変更後を貼り付けると、消えた行と増えた行を色分けします。',
      body: `${diffTool({ before: '変更前', after: '変更後', swap: '左右を入れ替える', result: '比べた結果' })}
<h2>こんなときに</h2>
<ul>
  <li>契約書や規約の、改定前と改定後を見比べる</li>
  <li>添削で直された箇所を確かめる</li>
  <li>設定ファイルやコードの変更点を探す</li>
</ul>
<h2>結果の見方</h2>
<p>「−」の行は変更前だけにあり、「＋」の行は変更後だけにあります。1文字だけ違う行も、消えた行と増えた行の組で表示します。空白や改行の違いも区別します。</p>
<h2>内容は送信されません</h2>
<p>比較はお使いの端末の中だけで行います。貼り付けた内容は保存も送信もしません。</p>
<h2>ファイルどうしを比べたいとき</h2>
<p><a href="/">Zen Editor</a> でファイルを2つ開くと、左右に並べて差分を表示できます。行の中のどこが変わったかもわかり、そのまま直して保存できます。</p>`,
    },
    about: {
      nav: 'Zen Editor について',
      title: 'Zen Editor とは - 広告も登録もない無料のテキストエディタ',
      description:
        'メモ、Markdown、コードを書ける無料のテキストエディタです。Shift JIS の自動判別、Markdown プレビュー、差分表示に対応。広告、AI、登録なし。オフラインでも使えます。',
      heading: '開いて、書いて、保存するだけのテキストエディタ',
      lead: 'Zen Editor は、メモからコードまで書ける無料のエディタです。広告も AI も、アカウント登録もありません。',
      body: `<div class="actions">
  <a class="button" href="/">ブラウザで使う</a>
  <a class="button secondary" href="${STORE_URL}">Microsoft Store で入手</a>
</div>
<img class="shot" src="/screenshot-wide.png" width="1280" height="720" alt="Zen Editor の編集画面" />
<h2>できること</h2>
<h3>古い Windows のファイルも文字化けしない</h3>
<p>Shift JIS、EUC-JP、UTF-8、UTF-16 を自動で見分けます。保存するときも、元の文字コードと改行コードを保ちます。</p>
<h3>Markdown を見ながら書ける</h3>
<p>編集画面の横に仕上がりを表示します。HTML に書き出したり、印刷したりできます。</p>
<h3>変更したところがわかる</h3>
<p>保存前の変更点や、2つのファイルの違いを並べて確かめられます。</p>
<h3>日本語の文章に向いている</h3>
<p>全角スペースを見えるようにし、文字数と選択した範囲の文字数を表示します。</p>
<h2>書いた内容は外に出ません</h2>
<p>編集する内容を保管する場所は、お使いの端末の中だけです。サーバーには送りません。一度開けば、オフラインでも使えます。</p>
<h2>使える環境</h2>
<div class="table-scroll"><table>
  <thead><tr><th scope="col">環境</th><th scope="col">使い方</th></tr></thead>
  <tbody>
    <tr><td>Windows</td><td><a href="${STORE_URL}">Microsoft Store</a> からインストール、またはブラウザで使用</td></tr>
    <tr><td>Mac、Linux、Chromebook</td><td>ブラウザで使用。対応ブラウザではアプリとしてインストール可能</td></tr>
    <tr><td>iPhone、iPad、Android</td><td>ブラウザで使用。ホーム画面に追加すると、アプリのように開けます</td></tr>
  </tbody>
</table></div>
<p>パソコンの Chrome と Edge、Windows 版では、開いたファイルをそのまま上書き保存できます。それ以外のブラウザでは、保存するとダウンロードになります。</p>`,
    },
  },
  en: {
    encoding: {
      nav: 'Fix garbled text',
      title: 'Fix garbled text files and convert encodings (free, no sign-up) | Zen Editor',
      description:
        'Open a garbled text or CSV file, detect Shift JIS, EUC-JP, UTF-8, UTF-16 or Windows-1252, and save it in the encoding you need. Files never leave your device.',
      heading: 'Fix a garbled text file',
      lead: 'Detects the encoding of a text or CSV file, then saves it in one that your apps can read.',
      body: `${encodingTool({
        drop: 'You can also drop a file here (10 MB max)',
        choose: 'Choose a file',
        sample: 'Try an example',
        local: 'The file is processed on your device and is never uploaded.',
        source: 'Original encoding',
        preview: 'Contents',
        target: 'Save as',
        download: 'Convert and save',
      })}
<h2>How it works</h2>
<ol>
  <li>Choose the garbled file. The encoding is detected for you.</li>
  <li>If the text still looks wrong, try another original encoding.</li>
  <li>Pick the encoding to save in, then select “Convert and save”.</li>
</ol>
<h2>Which encoding should I pick?</h2>
<div class="table-scroll"><table>
  <thead><tr><th scope="col">Where it will be used</th><th scope="col">Encoding</th></tr></thead>
  <tbody>
    <tr><td>Websites, phones, Macs and code</td><td>UTF-8</td></tr>
    <tr><td>A CSV that opens in Excel with a double-click</td><td>UTF-8 (BOM)</td></tr>
    <tr><td>Older Japanese business systems</td><td>Shift JIS (check what the system expects)</td></tr>
  </tbody>
</table></div>
<h2>Why text gets garbled</h2>
<p>Characters are stored as numbers, and an encoding is the table that maps those numbers back to characters. Reading a file with the wrong table shows the wrong characters. The file itself is usually fine, so opening it with the right encoding brings the text back.</p>
<p>If a file was saved again while it was garbled, some of the original information may be gone. Keep a copy of the original first.</p>
<h2>Need to edit it too?</h2>
<p><a href="/">Zen Editor</a> opens Shift JIS files, lets you edit them, and saves them in the same encoding.</p>`,
    },
    count: {
      nav: 'Count words',
      title: 'Word and character counter (free, private, no sign-up) | Zen Editor',
      description:
        'Paste your text to count words, characters, characters without spaces, lines and reading time. Your text never leaves your device. Free, no sign-up.',
      heading: 'Word and character counter',
      lead: 'Paste your text or start typing. The counts update as you go.',
      body: `${countTool({ text: 'Text', placeholder: 'Paste your text here', clear: 'Clear' }, [
        ['words', 'Words'],
        ['characters', 'Characters'],
        ['withoutSpaces', 'Without spaces'],
        ['lines', 'Lines'],
        ['readingMinutes', 'Minutes to read'],
      ])}
<h2>How it counts</h2>
<ul>
  <li><strong>Words</strong> are separated by spaces or line breaks.</li>
  <li><strong>Characters</strong> include spaces but not line breaks. An emoji counts as one.</li>
  <li><strong>Minutes to read</strong> assumes 230 words per minute, rounded up.</li>
</ul>
<h2>Your text stays with you</h2>
<p>Counting happens on your device. The text is not stored or sent anywhere, and it is gone when you close the page.</p>
<h2>Count while you write</h2>
<p><a href="/">Zen Editor</a> shows the character count while you type and for any text you select. Drafts stay on your device, so you can pick up where you left off.</p>`,
    },
    diff: {
      nav: 'Compare text',
      title: 'Compare two texts online (free, private, no sign-up) | Zen Editor',
      description:
        'Paste two versions of a text or some code to see which lines were added or removed. Nothing is uploaded. Free, no sign-up.',
      heading: 'Compare two texts',
      lead: 'Paste the old and new versions to see which lines were removed and added.',
      body: `${diffTool({ before: 'Before', after: 'After', swap: 'Swap sides', result: 'Comparison' })}
<h2>Useful for</h2>
<ul>
  <li>Checking what changed between two versions of a contract</li>
  <li>Reviewing an editor’s corrections</li>
  <li>Finding changes in config files and code</li>
</ul>
<h2>Reading the result</h2>
<p>Lines marked “−” are only in the old version, and lines marked “+” are only in the new one. A line with a single changed character appears as one of each. Spaces count as differences.</p>
<h2>Nothing is uploaded</h2>
<p>The comparison runs on your device. What you paste is not stored or sent anywhere.</p>
<h2>Comparing files</h2>
<p>Open two files in <a href="/">Zen Editor</a> to see them side by side, with changes highlighted inside each line. You can fix and save them right there.</p>`,
    },
    about: {
      nav: 'About Zen Editor',
      title: 'About Zen Editor - a free text editor with no ads and no account',
      description:
        'A free text editor for notes, Markdown and code. Live preview, side-by-side diff and automatic encoding detection. No ads, no AI, no account, and it works offline.',
      heading: 'A text editor that opens, edits and saves',
      lead: 'Zen Editor is free and handles anything from quick notes to code. It has no ads, no AI and no account.',
      body: `<div class="actions">
  <a class="button" href="/">Use it in your browser</a>
  <a class="button secondary" href="${STORE_URL}">Get it from Microsoft Store</a>
</div>
<img class="shot" src="/screenshot-en.png" width="1280" height="720" alt="The Zen Editor window" />
<h2>What it does</h2>
<h3>Opens old files without garbling them</h3>
<p>UTF-8, UTF-16, Windows-1252, Shift JIS and EUC-JP are detected automatically. Saving keeps the original encoding and line endings.</p>
<h3>Shows Markdown while you write</h3>
<p>See the finished page next to your text, then export it to HTML or print it.</p>
<h3>Shows what changed</h3>
<p>Compare unsaved changes, or any two open files, side by side.</p>
<h3>Handles code</h3>
<p>Syntax highlighting for more than 80 languages, find and replace with regular expressions, and split view.</p>
<h2>What you write stays on your device</h2>
<p>Your text is stored only on your device and is never sent to a server. After the first visit, the editor also works offline.</p>
<h2>Where it runs</h2>
<div class="table-scroll"><table>
  <thead><tr><th scope="col">Device</th><th scope="col">How to use it</th></tr></thead>
  <tbody>
    <tr><td>Windows</td><td>Install it from <a href="${STORE_URL}">Microsoft Store</a>, or use it in a browser</td></tr>
    <tr><td>Mac, Linux and Chromebook</td><td>Use it in a browser. Some browsers can install it as an app</td></tr>
    <tr><td>iPhone, iPad and Android</td><td>Use it in a browser. Add it to your home screen to open it like an app</td></tr>
  </tbody>
</table></div>
<p>Chrome and Edge on a computer, and the Windows app, save files in place. Other browsers download a copy when you save.</p>`,
    },
  },
};

export const PAGES: SitePage[] = (['ja', 'en'] as const).flatMap((language) =>
  SITE_PAGE_IDS.map((id) => ({
    id,
    language,
    path: getPath(id, language),
    ...CONTENT[language][id],
  }))
);

const renderNav = (page: SitePage): string =>
  SITE_PAGE_IDS.map((id) => {
    const current = id === page.id ? ' aria-current="page"' : '';
    return `<a href="/${getPath(id, page.language)}"${current}>${CONTENT[page.language][id].nav}</a>`;
  }).join('');

const renderAlternates = (id: PageId): string =>
  (['ja', 'en'] as const)
    .map(
      (language) =>
        `<link rel="alternate" hreflang="${language}" href="${ORIGIN}/${getPath(id, language)}" />`
    )
    .concat(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}/${getPath(id, 'en')}" />`)
    .join('\n    ');

const renderSchema = (page: SitePage): string =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: page.id === 'about' ? 'Zen Editor' : page.heading,
    description: page.description,
    url: `${ORIGIN}/${page.path}`,
    inLanguage: page.language,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
  });

export const renderPage = (page: SitePage): string => {
  const isJapanese = page.language === 'ja';
  const other = isJapanese ? 'en' : 'ja';
  return `<!doctype html>
<html lang="${page.language}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${page.title}</title>
    <meta name="description" content="${page.description}" />
    <link rel="canonical" href="${ORIGIN}/${page.path}" />
    ${renderAlternates(page.id)}
    <link rel="icon" href="/icon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/icons/icon-192.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Zen Editor" />
    <meta property="og:url" content="${ORIGIN}/${page.path}" />
    <meta property="og:title" content="${page.heading}" />
    <meta property="og:description" content="${page.description}" />
    <meta property="og:image" content="${ORIGIN}/${isJapanese ? 'screenshot-wide' : 'screenshot-en'}.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="stylesheet" href="/site/site.css" />
    <script type="application/ld+json">${renderSchema(page)}</script>
  </head>
  <body>
    <header class="site-header">
      <div class="wrap">
        <a class="brand" href="/"><img src="/icon.svg" width="28" height="28" alt="" />Zen Editor</a>
        <nav aria-label="${isJapanese ? '道具' : 'Tools'}">${renderNav(page)}</nav>
      </div>
    </header>
    <main class="wrap">
      <h1>${page.heading}</h1>
      <p class="lead">${page.lead}</p>
      ${page.body}
    </main>
    <footer class="site-footer">
      <div class="wrap">
        <nav aria-label="${isJapanese ? 'サイト情報' : 'Site information'}">
          <a href="/">${isJapanese ? 'エディタを開く' : 'Open the editor'}</a>
          <a href="/privacy">${isJapanese ? 'プライバシー' : 'Privacy'}</a>
          <a href="${REPOSITORY_URL}">GitHub</a>
          <a href="/${getPath(page.id, other)}" hreflang="${other}" lang="${other}">${isJapanese ? 'English' : '日本語'}</a>
        </nav>
      </div>
    </footer>
    ${page.id === 'about' ? '' : `<script type="module" src="/site/${page.id}.ts"></script>`}
  </body>
</html>
`;
};

export const renderSitemap = (): string => {
  const urls = ['', ...PAGES.map((page) => page.path), 'privacy'];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${ORIGIN}/${url}</loc></url>`).join('\n')}
</urlset>
`;
};
