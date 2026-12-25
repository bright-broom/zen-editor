import { expect, test, type Page } from '@playwright/test';
import {
  acceptDialogs,
  chooseOnOpen,
  chooseOnSave,
  expectDiskText,
  readDisk,
  setUpDisk,
  watchErrors,
} from './helpers';

const pane = (page: Page, index = 0) => page.locator('main section').nth(index);
const editor = (page: Page, index = 0) => pane(page, index).locator('.view-lines');
const tabs = (page: Page) => page.getByRole('tab');
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });

const getText = async (page: Page, index = 0): Promise<string> => {
  const lines = await pane(page, index)
    .locator('.view-line')
    .evaluateAll((elements) =>
      elements
        .map((element) => ({
          top: parseFloat((element as HTMLElement).style.top),
          text: (element.textContent ?? '').replace(/\u00a0/g, ' '),
        }))
        .sort((a, b) => a.top - b.top)
        .map((line) => line.text)
    );
  return lines.join('\n').replace(/·/g, ' ');
};

const expectText = (page: Page, text: string, index = 0) =>
  expect.poll(() => getText(page, index)).toBe(text);

const runCommand = async (page: Page, name: string) => {
  await page.keyboard.press('Control+p');
  await page.getByRole('dialog').getByRole('textbox').fill(name);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeHidden();
};

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = watchErrors(page);
  await page.goto('/');
  await editor(page).waitFor();
  await editor(page).click();
});

test.afterEach(() => expect(errors).toEqual([]));

test.describe('保存', () => {
  test('新しいファイルを保存し、2 回目からは同じ場所に上書きする', async ({ page }) => {
    await setUpDisk(page, {});
    await chooseOnSave(page, 'memo.txt');
    await page.keyboard.type('hello');
    await expect(page.getByRole('img', { name: '未保存' })).toBeVisible();
    await page.keyboard.press('Control+s');
    await expectDiskText(page, 'memo.txt', 'hello');
    await expect(page.getByRole('img', { name: '未保存' })).toBeHidden();
    await expect(tabs(page)).toHaveText(['memo.txt']);

    await chooseOnSave(page, 'wrong.txt');
    await page.keyboard.type(' world');
    await button(page, '保存').click();
    await expectDiskText(page, 'memo.txt', 'hello world');
  });

  test('Shift JIS と CRLF を保ったまま上書きする', async ({ page }) => {
    const bytes = [0x83, 0x5c, 0x95, 0x5c, 0x0d, 0x0a, 0x82, 0xa0];
    await setUpDisk(page, { 'sjis.txt': bytes });
    await chooseOnOpen(page, 'sjis.txt');
    await page.keyboard.press('Control+o');
    await expectText(page, 'ソ表\nあ');
    await expect(button(page, '文字コード: Shift JIS')).toBeVisible();
    await expect(button(page, '改行コード: CRLF')).toBeVisible();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('X');
    await page.keyboard.press('Control+s');
    await expect.poll(() => readDisk(page, 'sjis.txt')).toEqual([...bytes, 0x58]);
  });

  test('保存できない文字は、確認のうえ UTF-8 で保存する', async ({ page }) => {
    const messages = acceptDialogs(page);
    await setUpDisk(page, { 'a.txt': 'x' });
    await chooseOnSave(page, 'emoji.txt');
    await page.keyboard.insertText('寿司🍣');
    await button(page, /^文字コード/).click();
    await page.getByRole('menuitem', { name: 'Shift JIS' }).click();
    await page.keyboard.press('Control+s');
    await expectDiskText(page, 'emoji.txt', '寿司🍣');
    expect(messages[0]).toContain('🍣');
    await expect(button(page, '文字コード: UTF-8')).toBeVisible();
  });

  test('別のアプリで変更されたファイルは確認なしに上書きしない', async ({ page }) => {
    await setUpDisk(page, { 'shared.txt': 'one' });
    await chooseOnOpen(page, 'shared.txt');
    await page.keyboard.press('Control+o');
    await expectText(page, 'one');
    await page.waitForTimeout(50);
    await setUpDisk(page, { 'shared.txt': 'outside' });
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.keyboard.type('mine');
    await page.keyboard.press('Control+s');
    await page.waitForTimeout(300);
    await expectDiskText(page, 'shared.txt', 'outside');
  });

  test('自動保存が一定間隔で上書きする', async ({ page }) => {
    await setUpDisk(page, { 'auto.txt': 'a' });
    await chooseOnOpen(page, 'auto.txt');
    await page.keyboard.press('Control+o');
    await expectText(page, 'a');
    await page.keyboard.press('Control+,');
    await page.getByLabel('自動で上書き保存').click();
    await page.getByLabel('保存の間隔').fill('5');
    await page.keyboard.press('Escape');
    await editor(page).click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('b');
    await expect.poll(() => readDisk(page, 'auto.txt'), { timeout: 9000 }).toEqual([0x61, 0x62]);
    await expect(page.getByRole('img', { name: '未保存' })).toBeHidden();
  });

  test('HTML として書き出す', async ({ page }) => {
    await page.keyboard.insertText('a < b');
    const download = page.waitForEvent('download');
    await runCommand(page, 'HTML');
    const file = await download;
    expect(file.suggestedFilename()).toBe('untitled.html');
    const stream = await file.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).toString()).toContain('a &lt; b');
  });

  test('印刷用の文書を組み立てて印刷を呼び出す', async ({ page }) => {
    await page.evaluate(() => {
      new MutationObserver((records) => {
        for (const node of records.flatMap((record) => [...record.addedNodes])) {
          if (!(node instanceof HTMLIFrameElement)) continue;
          node.addEventListener(
            'load',
            () => {
              const frame = node.contentWindow;
              if (frame) frame.print = () => {};
              document.body.dataset.printed = frame?.document.body.textContent?.trim();
            },
            true
          );
        }
      }).observe(document.body, { childList: true });
    });
    await page.keyboard.type('print me');
    await runCommand(page, '印刷');
    await expect(page.locator('body')).toHaveAttribute('data-printed', 'print me');
  });
});

test.describe('ファイルとタブ', () => {
  test('ドロップして開き、テキスト以外は断る', async ({ page }) => {
    const drop = (name: string, bytes: number[]) =>
      page.evaluate(
        ([fileName, content]) => {
          const transfer = new DataTransfer();
          transfer.items.add(new File([new Uint8Array(content)], fileName));
          document
            .querySelector('main')
            ?.dispatchEvent(
              new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer })
            );
        },
        [name, bytes] as const
      );
    await drop('dropped.md', [0x23, 0x20, 0x61]);
    await expect(tabs(page)).toHaveText(['dropped.md']);
    await expectText(page, '# a');
    await drop('image.png', [0x89, 0x50, 0, 0]);
    await expect(page.getByText('テキストファイルではないため開けません').first()).toBeVisible();
    await expect(tabs(page)).toHaveCount(1);
  });

  test('ツールバーから新規作成してもすぐ入力でき、取り消しは他のタブに及ばない', async ({
    page,
  }) => {
    await page.keyboard.type('first');
    await button(page, '新規ファイル').click();
    await expect(tabs(page)).toHaveCount(2);
    await page.keyboard.type('second');
    await expectText(page, 'second');
    await tabs(page).first().click();
    await expectText(page, 'first');
    await tabs(page).last().click();
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await expectText(page, '');
    await tabs(page).first().click();
    await expectText(page, 'first');
  });

  test('カーソル位置と文字数がタブごとに切り替わる', async ({ page }) => {
    const status = page.getByRole('contentinfo');
    await page.keyboard.insertText('一\n二\n三四');
    await expect(status).toContainText('4 文字');
    await expect(status).toContainText('3 行 3 列');
    await page.keyboard.press('Control+n');
    await expect(status).toContainText('1 行 1 列');
    await expect(status).toContainText('0 文字');
  });

  test('名前の変更、複製、並べ替え、まとめて閉じる', async ({ page }) => {
    acceptDialogs(page, 'script.js');
    await page.keyboard.type('const a = 1');
    await tabs(page).first().dblclick();
    await expect(tabs(page)).toHaveText(['script.js']);
    await expect(page.getByRole('contentinfo')).toContainText('javascript');
    await tabs(page).first().click({ button: 'right' });
    await page.getByRole('menuitem', { name: '複製' }).click();
    await expect(tabs(page)).toHaveText(['script.js', 'script のコピー.js']);
    await tabs(page).last().dragTo(tabs(page).first());
    await expect(tabs(page)).toHaveText(['script のコピー.js', 'script.js']);
    await tabs(page).last().click({ button: 'right' });
    await page.getByRole('menuitem', { name: '左側を閉じる（1）' }).click();
    await expect(tabs(page)).toHaveText(['script.js']);
  });

  test('未保存のファイルを閉じる前に確認する', async ({ page }) => {
    await page.keyboard.type('draft');
    page.once('dialog', (dialog) => dialog.dismiss());
    await button(page, '「untitled.txt」を閉じる').click();
    await expectText(page, 'draft');
    page.once('dialog', (dialog) => dialog.accept());
    await button(page, '「untitled.txt」を閉じる').click();
    await expectText(page, '');
    await expect(tabs(page)).toHaveCount(1);
  });
});

test.describe('編集中の内容の保管', () => {
  test('入力直後に再読み込みしても最後の文字まで残る', async ({ page }) => {
    await page.keyboard.type('last words');
    await page.reload();
    await expectText(page, 'last words');
    await expect(page.getByRole('img', { name: '未保存' })).toBeVisible();
  });

  test('再読み込み後も、同じファイルに上書き保存できる', async ({ page }) => {
    await setUpDisk(page, { 'again.txt': 'one' });
    await chooseOnOpen(page, 'again.txt');
    await page.keyboard.press('Control+o');
    await expectText(page, 'one');
    await page.waitForTimeout(700);
    await page.reload();
    await expectText(page, 'one');
    await editor(page).click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('!');
    await page.keyboard.press('Control+s');
    await expectDiskText(page, 'again.txt', 'one!');
  });

  test('5MB を超えるファイルも再読み込みで残る', async ({ page }) => {
    await page.evaluate(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(['あ'.repeat(2_500_000)], 'big.txt'));
      document
        .querySelector('main')
        ?.dispatchEvent(
          new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer })
        );
    });
    await expect(tabs(page)).toHaveText(['big.txt']);
    await page.waitForTimeout(1500);
    await page.reload();
    await expect(tabs(page)).toHaveText(['big.txt']);
    await expect(page.getByRole('contentinfo')).toContainText('2,500,000 文字');
  });

  test('以前の版で保管した内容を引き継ぐ', async ({ page }) => {
    await page.waitForTimeout(700);
    await page.evaluate(async () => {
      const names = (await indexedDB.databases()).map(({ name }) => name ?? '');
      localStorage.setItem(
        'zen-editor-files',
        JSON.stringify({
          state: {
            files: [
              {
                id: 'old',
                name: 'old.txt',
                content: 'edited',
                originalContent: 'saved',
                path: '',
                lastModified: 1,
                isDirty: true,
              },
            ],
            activeFileId: 'old',
          },
          version: 0,
        })
      );
      sessionStorage.setItem('databases', JSON.stringify(names));
    });
    await page.goto('/robots.txt');
    await page.evaluate(async () => {
      const names = JSON.parse(sessionStorage.getItem('databases') ?? '[]') as string[];
      await Promise.all(
        names.map(
          (name) =>
            new Promise((resolve) => {
              indexedDB.deleteDatabase(name).onsuccess = resolve;
            })
        )
      );
    });
    await page.goto('/');
    await expect(tabs(page)).toHaveText(['old.txt']);
    await expectText(page, 'edited');
    await expect(page.getByRole('img', { name: '未保存' })).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('zen-editor-files')))
      .toBeNull();
  });

  test('2 つ目のタブでは引き継がれないことを知らせ、1 つ目を壊さない', async ({
    page,
    context,
  }) => {
    await page.keyboard.type('main');
    await page.waitForTimeout(700);
    const second = await context.newPage();
    await second.goto('/');
    await expect(second.getByText('別のタブでも開いています').first()).toBeVisible();
    await editor(second).click();
    await second.keyboard.type('other');
    await second.close();
    await page.reload();
    await expectText(page, 'main');
  });
});

test.describe('検索と置換', () => {
  test('検索中も本文で改行でき、選んだ文字を壊さない', async ({ page }) => {
    await page.keyboard.type('foo bar foo');
    await page.keyboard.press('Control+f');
    await page.keyboard.type('foo');
    await expect(page.getByRole('search')).toContainText('1 / 2');
    await editor(page).click();
    await page.keyboard.press('Control+End');
    await page.keyboard.press('Enter');
    await page.keyboard.type('zz');
    await expectText(page, 'foo bar foo\nzz');
  });

  test('本文を書き換えたあとでも正しい場所を置換する', async ({ page }) => {
    await page.keyboard.type('foo foo');
    await page.keyboard.press('Control+h');
    await page.getByRole('combobox', { name: '検索' }).fill('foo');
    await expect(page.getByRole('search')).toContainText('1 / 2');
    await editor(page).click();
    await page.keyboard.press('Control+Home');
    await page.keyboard.type('XXXXX');
    await page.getByRole('textbox', { name: '置換後の文字' }).fill('bar');
    await button(page, '置換').click();
    await expectText(page, 'XXXXXbar foo');
    await button(page, '置換').click();
    await expectText(page, 'XXXXXbar bar');
  });

  test('正規表現で複数行と参照を扱い、一度で取り消せる', async ({ page }) => {
    await page.keyboard.insertText('a=1\nb=2');
    await page.keyboard.press('Control+h');
    await page.keyboard.press('Alt+r');
    await page.getByRole('combobox', { name: '検索' }).fill('(\\w)=(\\d)');
    await page.getByRole('textbox', { name: '置換後の文字' }).fill('$2:$1');
    await expect(page.getByRole('search')).toContainText('1 / 2');
    await button(page, 'すべて置換').focus();
    await page.keyboard.press('Enter');
    await expectText(page, '1:a\n2:b');
    await button(page, '元に戻す').click();
    await expectText(page, 'a=1\nb=2');
    await page.getByRole('combobox', { name: '検索' }).fill('1\\nb');
    await expect(page.getByRole('search')).toContainText('1 / 1');
    await page.getByRole('combobox', { name: '検索' }).fill('(');
    await expect(page.getByRole('search')).toContainText('正規表現の書き方が正しくありません');
  });

  test('前後へ循環し、一覧から選べて、閉じると印が消える', async ({ page }) => {
    await page.keyboard.insertText('x1\nx2\nx3');
    await page.keyboard.press('Control+Home');
    await page.keyboard.press('Control+f');
    await page.keyboard.type('x');
    const search = page.getByRole('search');
    await expect(search).toContainText('1 / 3');
    await page.keyboard.press('Shift+Enter');
    await expect(search).toContainText('3 / 3');
    await page.keyboard.press('Enter');
    await expect(search).toContainText('1 / 3');
    await page.keyboard.press('F3');
    await expect(search).toContainText('2 / 3');
    await page.keyboard.press('Shift+F3');
    await expect(search).toContainText('1 / 3');
    await button(page, '一覧').click();
    await search.getByRole('listitem').nth(1).getByRole('button').click();
    await expect(search).toContainText('2 / 3');
    await expect(page.getByRole('contentinfo')).toContainText('2 行');
    await button(page, '閉じる').click();
    await expect(page.locator('.search-match, .search-match-active')).toHaveCount(0);
  });
});

test.describe('画面分割', () => {
  test('左右で同じ文書を編集でき、操作した側のファイルを保存する', async ({ page }) => {
    await setUpDisk(page, { 'left.txt': 'left', 'right.txt': 'right' });
    await chooseOnOpen(page, 'left.txt', 'right.txt');
    await page.keyboard.press('Control+o');
    await expect(tabs(page)).toHaveText(['left.txt', 'right.txt']);
    await tabs(page).first().click();
    await page.keyboard.press('Control+\\');
    await expect(page.locator('main section')).toHaveCount(2);
    await expect(tabs(page)).toHaveCount(2);
    await editor(page, 1).click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('!');
    await expectText(page, 'left!', 0);

    await tabs(page).last().click();
    await expectText(page, 'left!', 0);
    await expectText(page, 'right', 1);
    await editor(page, 0).click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('?');
    await page.keyboard.press('Control+s');
    await expectDiskText(page, 'left.txt', 'left!?');
    await expectDiskText(page, 'right.txt', 'right');

    await button(page, '元に戻す').click();
    await expect.poll(() => getText(page, 0)).not.toContain('?');
    await expectText(page, 'right', 1);

    await runCommand(page, '分割を閉じる');
    await expect(page.locator('main section')).toHaveCount(1);
    await expect.poll(() => getText(page)).toContain('left');
    await page.keyboard.press('Control+f');
    await page.keyboard.type('left');
    await expect(page.getByRole('search')).toContainText('1 / 1');
  });

  test('境界線を動かせる', async ({ page }) => {
    await page.keyboard.press('Control+\\');
    const separator = page.getByRole('separator', { name: '分割位置' });
    const before = await separator.boundingBox();
    await page.mouse.move((before?.x ?? 0) + 0.5, 400);
    await page.mouse.down();
    await page.mouse.move(400, 400, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => Math.round((await separator.boundingBox())?.x ?? 0)).toBe(400);
  });
});

test.describe('表示と設定', () => {
  test('プレビューは編集に追従し、危険な HTML を取り除く', async ({ page }) => {
    await page.keyboard.insertText(
      '# 見出し\n\n<img src=x onerror="alert(1)">\n\n| a |\n| - |\n| 1 |'
    );
    await page.keyboard.press('Alt+p');
    const preview = page.getByRole('region', { name: 'Markdown プレビュー' });
    await expect(preview.getByRole('heading', { name: '見出し' })).toBeVisible();
    await expect(preview.getByRole('cell', { name: '1' })).toBeVisible();
    await expect(preview.locator('[onerror]')).toHaveCount(0);
    await page.keyboard.press('Control+End');
    await page.keyboard.insertText('\n\n追記');
    await expect(preview.getByText('追記')).toBeVisible();
    await page.keyboard.press('Alt+p');
    await expect(preview).toBeHidden();
  });

  test('保存前との差分を表示する', async ({ page }) => {
    await page.keyboard.type('new line');
    await page.keyboard.press('Alt+d');
    await expect(page.locator('.monaco-diff-editor .line-insert').first()).toBeAttached();
    await page.keyboard.press('Escape');
    await expect(page.locator('.monaco-diff-editor')).toHaveCount(0);
    await expectText(page, 'new line');
  });

  test('設定がすぐ反映され、再読み込み後も残る', async ({ page }) => {
    await page.keyboard.insertText('あ　い');
    await expect(page.locator('.fullwidth-space')).toHaveCount(1);
    await page.keyboard.press('Control+,');
    await page.getByLabel('ルーラー').click();
    await expect(page.locator('.column-ruler')).toBeVisible();
    await page.getByLabel('行番号').click();
    await expect(page.locator('.line-numbers')).toHaveCount(0);
    await page.getByLabel('全角スペースの印').selectOption('none');
    await page.getByLabel('文字の大きさ').fill('20');
    await page.keyboard.press('Escape');
    await editor(page).click();
    await page.keyboard.type('x');
    await page.waitForTimeout(300);
    await expect(page.locator('.fullwidth-space')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.column-ruler')).toBeVisible();
    await expect(page.locator('.view-lines')).toHaveCSS('font-size', '20px');
    await page.keyboard.press('Control+,');
    await button(page, '初期設定に戻す').click();
    await expect(page.locator('.column-ruler')).toBeHidden();
  });

  test('配色と表示言語を切り替える', async ({ page }) => {
    await page.keyboard.press('Control+,');
    await page.getByLabel('基本').selectOption('dark');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await button(page, 'チェリーブロッサム').click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.locator('.monaco-editor').first()).toHaveCSS(
      'background-color',
      'rgb(254, 247, 249)'
    );
    await page.getByLabel('表示言語').selectOption('en');
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('行へ移動、字下げ、集中モード', async ({ page }) => {
    await page.keyboard.insertText('1\n2\n3');
    await page.keyboard.press('Control+g');
    await page.keyboard.type('2');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('contentinfo')).toContainText('2 行 1 列');
    await button(page, '字下げ').click();
    await expectText(page, '1\n  2\n3');
    await button(page, '字下げを戻す').click();
    await expectText(page, '1\n2\n3');
    await page.keyboard.press('Alt+z');
    await expect(page.getByRole('toolbar')).toBeHidden();
    await page.keyboard.type('!');
    await button(page, '集中モードを終わる').click();
    await expect(page.getByRole('toolbar', { name: 'ツールバー' })).toBeVisible();
    await expect.poll(() => getText(page)).toContain('!');
  });
});

test('オフラインでも起動し、外部へ通信しない', async ({ page, context, baseURL }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL ?? '') && !/^(data|blob):/.test(request.url())) {
      external.push(request.url());
    }
  });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.reload();
  await editor(page).click();
  await page.keyboard.type('offline');
  await expectText(page, 'offline');
  await page.keyboard.press('Alt+d');
  await expect(page.locator('.monaco-diff-editor').first()).toBeVisible();
  expect(external).toEqual([]);
});
