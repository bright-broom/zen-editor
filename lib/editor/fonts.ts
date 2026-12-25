const SYSTEM_FONT_STACK =
  '"Cascadia Mono", Consolas, Menlo, "BIZ UDGothic", "Hiragino Kaku Gothic ProN", Meiryo, monospace';

export const SYSTEM_FONT = 'monospace';

export const NATIVE_MIN_FONT_SIZE = 16;

export const FONT_FAMILIES = [
  'Consolas',
  'Courier New',
  'MS Gothic',
  'MS Mincho',
  'Meiryo',
  'Yu Gothic',
  'BIZ UDGothic',
  'Menlo',
  'Monaco',
  'SF Mono',
  'Hiragino Kaku Gothic ProN',
  'Hiragino Mincho ProN',
  'Source Code Pro',
  'Fira Code',
  'JetBrains Mono',
  'Cascadia Code',
  'IBM Plex Mono',
  'Hack',
  'Roboto Mono',
  'DejaVu Sans Mono',
  'Ubuntu Mono',
  'Noto Sans Mono CJK JP',
];

export const resolveFontFamily = (fontFamily: string): string =>
  fontFamily === SYSTEM_FONT ? SYSTEM_FONT_STACK : `"${fontFamily}", ${SYSTEM_FONT_STACK}`;
