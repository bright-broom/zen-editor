export const FILE_SECURITY = {
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  // oxlint-disable-next-line no-control-regex
  FORBIDDEN_FILENAME_CHARS: /[<>:"/\\|?*\x00-\x1f]/g,
} as const;

type FileValidation =
  | { valid: true; sanitizedName: string }
  | { valid: false; errorKey: 'error.fileTooLarge' };

export const validateFile = (file: File): FileValidation => {
  if (file.size > FILE_SECURITY.MAX_FILE_SIZE) {
    return { valid: false, errorKey: 'error.fileTooLarge' };
  }
  const sanitizedName = file.name.replace(FILE_SECURITY.FORBIDDEN_FILENAME_CHARS, '_').trim();
  return { valid: true, sanitizedName: sanitizedName || 'untitled.txt' };
};

export const sanitizeText = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
