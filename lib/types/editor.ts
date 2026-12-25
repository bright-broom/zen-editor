import type { FileEncoding, LineEnding } from '@/lib/utils/editor/encoding';
import { getPlatformLineEnding } from '@/lib/utils/platform';

/**
 * Configuration settings for the editor.
 */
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
  showWhitespace: 'none' | 'boundary' | 'selection' | 'trailing' | 'all';
  showFullWidthSpace: 'none' | 'boundary' | 'selection' | 'trailing' | 'all';
  theme: 'system' | 'light' | 'dark' | string;
  language: 'en' | 'ja';
}

const getPreferredLanguage = (): 'en' | 'ja' =>
  typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ja')
    ? 'ja'
    : 'en';

/**
 * Default editor settings
 */
export const DEFAULT_EDITOR_SETTINGS: EditorSettings = {
  fontSize: 14,
  fontFamily: 'monospace',
  lineHeight: 1.5,
  tabSize: 2,
  autoSaveToDisk: false,
  autoSaveInterval: 30,
  defaultEncoding: 'utf-8',
  defaultLineEnding: getPlatformLineEnding(),
  wordWrap: true,
  showLineNumbers: true,
  showRuler: true,
  showWhitespace: 'all',
  showFullWidthSpace: 'all',
  theme: 'system',
  language: getPreferredLanguage(),
};
