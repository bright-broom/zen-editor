import { describe, it, expect } from 'vitest';
import {
  BinaryFileError,
  FILE_ENCODINGS,
  decodeText,
  detectEncoding,
  encodeText,
} from '@/lib/utils/editor/encoding';

const JAPANESE = '日本語のメモ帳です。カタカナ、漢字、記号①～∥\nソ表能ポ\n';

describe('encoding', () => {
  it.each(FILE_ENCODINGS.filter((encoding) => encoding !== 'windows-1252'))(
    '%s で日本語を往復できる',
    (encoding) => {
      const { bytes, unencodable } = encodeText(JAPANESE, encoding, 'crlf');
      expect(unencodable).toEqual([]);
      expect(decodeText(bytes)).toEqual({ content: JAPANESE, encoding, lineEnding: 'crlf' });
    }
  );

  it('Shift JIS のバイト列が仕様どおりになる', () => {
    expect([...encodeText('あソ①ｱ', 'shift-jis', 'lf').bytes]).toEqual([
      0x82, 0xa0, 0x83, 0x5c, 0x87, 0x40, 0xb1,
    ]);
  });

  it('Windows-1252 を判別して往復できる', () => {
    const { bytes } = encodeText('café naïve', 'windows-1252', 'lf');
    expect(decodeText(bytes)).toMatchObject({ content: 'café naïve', encoding: 'windows-1252' });
  });

  it('保存できない文字を報告する', () => {
    expect(encodeText('寿司🍣', 'shift-jis', 'lf').unencodable).toEqual(['🍣']);
  });

  it('バイナリファイルを拒否する', () => {
    expect(() => detectEncoding(new Uint8Array([0x50, 0x4b, 0x03, 0x00]))).toThrow(BinaryFileError);
  });

  it('改行のないファイルでは改行コードを推測しない', () => {
    expect(decodeText(new TextEncoder().encode('abc')).lineEnding).toBeNull();
  });
});
