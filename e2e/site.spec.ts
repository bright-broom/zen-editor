import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

const PATHS = ['encoding', 'count', 'diff', 'about'].flatMap((id) => [`/${id}/`, `/en/${id}/`]);

for (const path of PATHS) {
  test(`${path} loads without errors or sideways scrolling`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://zen-editor.brightbroom.dpdns.org${path}`
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBe(0);
    expect(errors).toEqual([]);
  });
}

test('a Shift JIS file is detected and saved as UTF-8', async ({ page }) => {
  await page.goto('/encoding/');
  await page.locator('#file').setInputFiles({
    name: 'memo.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from([0x83, 0x65, 0x83, 0x58, 0x83, 0x67, 0x0d, 0x0a]),
  });
  await expect(page.locator('#status')).toHaveText('memo.txt：Shift JIS（改行 CRLF）');
  await expect(page.locator('#preview')).toHaveValue('テスト\n');
  const download = page.waitForEvent('download');
  await page.locator('#download').click();
  expect(await readFile(await (await download).path(), 'utf8')).toBe('テスト\r\n');
});

test('characters that the chosen encoding lacks are reported', async ({ page }) => {
  await page.goto('/encoding/');
  await page.locator('#file').setInputFiles({
    name: 'memo.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('絵文字😀'),
  });
  await page.locator('#target').selectOption('shift-jis');
  await page.locator('#download').click();
  await expect(page.locator('#status')).toContainText('😀');
});

test('text is counted while typing', async ({ page }) => {
  await page.goto('/count/');
  await page.locator('#text').fill('吾輩は 猫である\n名前はまだない');
  await expect(page.locator('[data-count="characters"]')).toHaveText('15');
  await expect(page.locator('[data-count="withoutSpaces"]')).toHaveText('14');
  await page.locator('#clear').click();
  await expect(page.locator('[data-count="characters"]')).toHaveText('0');
});

test('two texts are compared', async ({ page }) => {
  await page.goto('/diff/');
  await page.locator('#before').fill('一\n二\n三');
  await page.locator('#after').fill('一\n2\n三');
  await expect(page.locator('#summary')).toHaveText('消えた行 1、増えた行 1');
  await expect(page.locator('del')).toHaveText('二');
  await expect(page.locator('ins')).toHaveText('2');
});
