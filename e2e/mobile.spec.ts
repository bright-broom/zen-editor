import { expect, test, type Page } from '@playwright/test';
import { acceptDialogs, chooseOnSave, expectDiskText, setUpDisk, watchErrors } from './helpers';

const textarea = (page: Page) => page.getByRole('textbox', { name: '本文' });
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });

const openKeyboard = async (page: Page) => {
  await textarea(page).tap();
  await page.setViewportSize({ width: page.viewportSize()?.width ?? 0, height: 440 });
  await expect(page.getByRole('toolbar', { name: '入力補助' })).toBeVisible();
};

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = watchErrors(page);
  await page.goto('/');
  await textarea(page).waitFor();
});

test.afterEach(() => expect(errors).toEqual([]));

test('入力してワンタップで保存できる', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari には保存先を選ぶ機能がない');
  await setUpDisk(page, {});
  await chooseOnSave(page, 'phone.txt');
  await textarea(page).tap();
  await page.keyboard.insertText('買い物\n玉ねぎ');
  await expect(page.getByText('6 文字')).toBeVisible();
  await page.waitForTimeout(2500);
  await button(page, '保存').tap();
  await expectDiskText(page, 'phone.txt', '買い物\n玉ねぎ');
  await expect(page.getByRole('img', { name: '未保存' })).toBeHidden();
});

test('ボタンを長く押しても文字が選択されない', async ({ page }) => {
  const selectable = await page.getByRole('button').evaluateAll((buttons) =>
    buttons
      .filter((button) => {
        const style = getComputedStyle(button);
        return (style.userSelect || style.webkitUserSelect) !== 'none';
      })
      .map((button) => button.textContent)
  );
  expect(selectable).toEqual([]);
});

test('保存先を選べない端末ではダウンロードになる', async ({ page }) => {
  await page.evaluate(() => Object.assign(window, { showSaveFilePicker: undefined }));
  await textarea(page).tap();
  await page.keyboard.type('memo');
  const download = page.waitForEvent('download');
  await Promise.all([
    expect(page.getByText('ダウンロードしました').first()).toBeVisible(),
    button(page, '保存').tap(),
  ]);
  expect((await download).suggestedFilename()).toBe('untitled.txt');
});

test('キーボードの上から記号の入力、字下げ、取り消しができる', async ({ page }) => {
  await openKeyboard(page);
  await expect(button(page, '新規ファイル')).toBeHidden();
  await button(page, '# を入力').tap();
  await page.keyboard.type('title');
  await expect(textarea(page)).toHaveValue('# title');
  await expect(textarea(page)).toBeFocused();
  await button(page, '字下げ').tap();
  await expect(textarea(page)).toHaveValue('  # title');
  await button(page, '元に戻す').tap();
  await expect(textarea(page)).toHaveValue('# title');
  await page.keyboard.press('End');
  await button(page, '「」 を入力').tap();
  await page.keyboard.type('x');
  await expect(textarea(page)).toHaveValue('# title「x」');
  await button(page, 'キーボードを閉じる').tap();
  await expect(textarea(page)).not.toBeFocused();
});

test('検索と置換ができ、一度で取り消せる', async ({ page }) => {
  await textarea(page).tap();
  await page.keyboard.insertText(`${'行\n'.repeat(80)}猫と猫`);
  await button(page, '検索').tap();
  await page.getByRole('combobox', { name: '検索' }).fill('猫');
  await expect(page.getByRole('search')).toContainText('1 / 2');
  await expect(page.locator('.search-match-active')).toBeInViewport();
  await button(page, '置換欄の表示').tap();
  await page.getByRole('textbox', { name: '置換後の文字' }).fill('犬');
  await button(page, 'すべて置換').tap();
  await expect(textarea(page)).toHaveValue(/犬と犬$/);
  await button(page, '元に戻す').tap();
  await expect(textarea(page)).toHaveValue(/猫と猫$/);
});

test('ファイルを切り替え、名前を変え、閉じられる', async ({ page }) => {
  acceptDialogs(page, 'list.md');
  await textarea(page).tap();
  await page.keyboard.type('first');
  await button(page, '新規ファイル').tap();
  await expect(textarea(page)).toHaveValue('');
  await textarea(page).tap();
  await page.keyboard.type('second');
  await button(page, /ファイル一覧（2）を開く$/).tap();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /first$/ })
    .tap();
  await expect(textarea(page)).toHaveValue('first');
  await button(page, /ファイル一覧（2）を開く$/).tap();
  await button(page, '「untitled.txt」のメニュー').tap();
  await page.getByRole('menuitem', { name: '名前を変更' }).tap();
  await expect(page.getByRole('dialog').getByText('list.md')).toBeVisible();
  await button(page, '「untitled-2.txt」のメニュー').tap();
  await page.getByRole('menuitem', { name: '閉じる', exact: true }).tap();
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(1);
});

test('プレビュー、集中モード、設定が画面に収まる', async ({ page }) => {
  await textarea(page).tap();
  await page.keyboard.insertText('# 見出し');
  await button(page, 'Markdown プレビュー').tap();
  await expect(page.getByRole('heading', { name: '見出し', exact: true })).toBeVisible();
  await expect(textarea(page)).toBeHidden();
  await button(page, '編集に戻る').tap();
  await expect(textarea(page)).toHaveValue('# 見出し');
  await button(page, 'その他の操作').tap();
  await button(page, '集中モード').tap();
  await expect(button(page, '保存')).toBeHidden();
  await button(page, '集中モードを終わる').tap();
  await button(page, 'その他の操作').tap();
  await button(page, '設定').tap();
  await page.getByLabel('文字の大きさ').fill('24');
  await expect(textarea(page)).toHaveCSS('font-size', '24px');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBe(0);
});

test('再読み込みと画面の回転で内容が消えない', async ({ page }) => {
  await textarea(page).tap();
  await page.keyboard.type('keep me');
  await page.setViewportSize({ width: 839, height: 412 });
  await expect(textarea(page)).toHaveValue('keep me');
  await page.reload();
  await expect(textarea(page)).toHaveValue('keep me');
});

test('半角と全角のスペースに印が付き、設定で消せる', async ({ page }) => {
  const countMarks = (kind: string) =>
    page
      .locator(`.native-space-${kind}`)
      .evaluate((path) => (path.getAttribute('d') ?? '').split('M').length - 1);
  await textarea(page).tap();
  await page.keyboard.insertText('a b  c　d\n　e');
  await expect.poll(() => countMarks('dots')).toBe(3);
  await expect.poll(() => countMarks('boxes')).toBe(2);
  await page.keyboard.type(' ');
  await expect.poll(() => countMarks('dots')).toBe(4);
  await button(page, 'その他の操作').tap();
  await button(page, '設定').tap();
  await page.getByLabel('半角スペースの印').selectOption('none');
  await page.getByLabel('全角スペースの印').selectOption('trailing');
  await expect.poll(() => countMarks('dots')).toBe(0);
  await expect.poll(() => countMarks('boxes')).toBe(0);
});

test('長い文書を送っても、見えている行のスペースに印が付く', async ({ page }) => {
  await textarea(page).tap();
  await page.keyboard.insertText(`${'a b\n\n'.repeat(1500)}終 わ　り`);
  const isMarkVisible = () =>
    page.locator('.native-space-boxes').evaluate((path) => {
      const { top, bottom, width } = path.getBoundingClientRect();
      return width > 0 && top > 0 && bottom < window.innerHeight;
    });
  await page.locator('.native-editor').evaluate((element) => {
    element.parentElement?.scrollTo(0, 0);
  });
  await expect.poll(isMarkVisible).toBe(false);
  await page.locator('.native-editor').evaluate((element) => {
    const scroller = element.parentElement;
    scroller?.scrollTo(0, scroller.scrollHeight);
  });
  await expect.poll(isMarkVisible).toBe(true);
});

test('以前の版の設定が残っていても、半角スペースに印が付く', async ({ page }) => {
  await page.evaluate(() =>
    localStorage.setItem(
      'zen-editor-settings',
      JSON.stringify({
        state: { settings: { showWhitespace: 'boundary', fontSize: 20 } },
        version: 0,
      })
    )
  );
  await page.reload();
  await expect(textarea(page)).toHaveCSS('font-size', '20px');
  await textarea(page).tap();
  await page.keyboard.insertText('a b');
  await expect(page.locator('.native-space-dots')).toHaveAttribute('d', /^M/);
});
