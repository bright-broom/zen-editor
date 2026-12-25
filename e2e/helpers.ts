import { expect, type Page } from '@playwright/test';

interface TestWindow extends Window {
  disk: Record<string, FileSystemFileHandle>;
  pickToOpen: string[];
  pickToSave: string;
}

export const setUpDisk = async (page: Page, files: Record<string, number[] | string>) => {
  await page.evaluate(async (contents) => {
    const target = window as unknown as TestWindow;
    const directory = await navigator.storage.getDirectory();
    target.disk ??= {};
    for (const [name, content] of Object.entries(contents)) {
      const handle = await directory.getFileHandle(name, { create: true });
      const writable = await handle.createWritable();
      await writable.write(typeof content === 'string' ? content : new Uint8Array(content));
      await writable.close();
      target.disk[name] = handle;
    }
    Object.assign(window, {
      showOpenFilePicker: async () => target.pickToOpen.map((name) => target.disk[name]),
      showSaveFilePicker: async () => directory.getFileHandle(target.pickToSave, { create: true }),
    });
  }, files);
};

export const chooseOnOpen = (page: Page, ...names: string[]) =>
  page.evaluate((value) => {
    (window as unknown as TestWindow).pickToOpen = value;
  }, names);

export const chooseOnSave = (page: Page, name: string) =>
  page.evaluate((value) => {
    (window as unknown as TestWindow).pickToSave = value;
  }, name);

export const readDisk = (page: Page, name: string): Promise<number[]> =>
  page.evaluate(async (fileName) => {
    const directory = await navigator.storage.getDirectory();
    try {
      const file = await (await directory.getFileHandle(fileName)).getFile();
      return [...new Uint8Array(await file.arrayBuffer())];
    } catch {
      return [];
    }
  }, name);

const readDiskText = async (page: Page, name: string): Promise<string> =>
  new TextDecoder().decode(new Uint8Array(await readDisk(page, name)));

export const expectDiskText = (page: Page, name: string, text: string) =>
  expect.poll(() => readDiskText(page, name)).toBe(text);

export const acceptDialogs = (page: Page, answer?: string): string[] => {
  const messages: string[] = [];
  page.on('dialog', (dialog) => {
    messages.push(dialog.message());
    void dialog.accept(answer);
  });
  return messages;
};

export const watchErrors = (page: Page): string[] => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
};
