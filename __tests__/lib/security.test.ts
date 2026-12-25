import { describe, it, expect } from 'vitest';
import { FILE_SECURITY, sanitizeText, validateFile } from '@/lib/utils';

describe('FILE_SECURITY', () => {
  it('should have correct max file size (10MB)', () => {
    expect(FILE_SECURITY.MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
  });
});

describe('validateFile', () => {
  it('accepts text files regardless of their extension', () => {
    for (const name of [
      'memo.txt',
      'server.log',
      'data.csv',
      'run.ps1',
      '.gitignore',
      'Makefile',
    ]) {
      expect(validateFile(new File(['a'], name)).valid).toBe(true);
    }
  });

  it('rejects files over the size limit', () => {
    const file = new File(['a'], 'big.txt');
    Object.defineProperty(file, 'size', { value: FILE_SECURITY.MAX_FILE_SIZE + 1 });
    expect(validateFile(file)).toMatchObject({ valid: false, errorKey: 'error.fileTooLarge' });
  });
});

describe('sanitizeText', () => {
  it('should escape HTML special characters', () => {
    expect(sanitizeText('<script>')).toBe('&lt;script&gt;');
    expect(sanitizeText('&')).toBe('&amp;');
    expect(sanitizeText('"')).toBe('&quot;');
    expect(sanitizeText("'")).toBe('&#x27;');
  });

  it('should handle complex XSS payloads', () => {
    const xss = '<script>alert("xss")</script>';
    const sanitized = sanitizeText(xss);
    expect(sanitized).not.toContain('<');
    expect(sanitized).not.toContain('>');
    expect(sanitized).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  });

  it('should preserve normal text', () => {
    expect(sanitizeText('Hello World')).toBe('Hello World');
  });

  it('should handle empty strings', () => {
    expect(sanitizeText('')).toBe('');
  });
});
