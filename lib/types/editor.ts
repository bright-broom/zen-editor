import type { FileEncoding, LineEnding } from '@/lib/utils/editor/encoding';
import { SYSTEM_FONT } from '@/lib/editor/fonts';
import { getPlatformLineEnding, isTouchPhone } from '@/lib/utils/platform';

export type WhitespaceMode = 'none' | 'boundary' | 'selection' | 'trailing' | 'all';

export interface EditorSettings {
  fontSize: number;
  fontFamily: string;
  lineHeight: number;
  tabSize: number;
  autoSaveToDisk: boolean;
  autoSaveInterval: number;
  defaultEncoding: FileEncoding;
  defaultLineEnding: LineEnding;
  wordWrap: boolean;
  showLineNumbers: boolean;
  showRuler: boolean;
  showWhitespace: WhitespaceMode;
  showFullWidthSpace: WhitespaceMode;
  theme: string;
  language: 'en' | 'ja';
}

const getPreferredLanguage = (): 'en' | 'ja' =>
  typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ja')
    ? 'ja'
    : 'en';

export const DEFAULT_EDITOR_SETTINGS: EditorSettings = {
  fontSize: 15,
  fontFamily: SYSTEM_FONT,
  lineHeight: 1.7,
  tabSize: 2,
  autoSaveToDisk: false,
  autoSaveInterval: 30,
  defaultEncoding: 'utf-8',
  defaultLineEnding: getPlatformLineEnding(),
  wordWrap: true,
  showLineNumbers: true,
  showRuler: false,
  showWhitespace: isTouchPhone() ? 'all' : 'boundary',
  showFullWidthSpace: 'all',
  theme: 'system',
  language: getPreferredLanguage(),
};
