import { describe, it, expect } from 'vitest';
import { buildHtmlDocument, renderMarkdown } from '@/lib/utils/editor/markdown';

describe('renderMarkdown', () => {
  it('GFM の表を描画する', () => {
    expect(renderMarkdown('| a | b |\n| - | - |\n| 1 | 2 |')).toContain('<table>');
  });

  it('スクリプトとイベント属性を取り除く', () => {
    const html = renderMarkdown(
      '<script>alert(1)</script><img src=x onerror=alert(1)>\n\n[x](javascript:alert(1))'
    );
    expect(html).not.toMatch(/<script|onerror|javascript:/);
  });

  it('外部リンクを安全に開く', () => {
    expect(renderMarkdown('[a](https://example.com)')).toContain('rel="noopener noreferrer"');
  });

  it('front matter を表示しない', () => {
    expect(renderMarkdown('---\ntitle: a\n---\n\n本文')).toBe('<p>本文</p>\n');
  });
});

describe('buildHtmlDocument', () => {
  it('Markdown 以外はエスケープして出力する', () => {
    expect(buildHtmlDocument('a.txt', '<b>', 'ja')).toContain('&lt;b&gt;');
  });
});
