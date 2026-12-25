export const downloadAsFile = (
  content: string | Uint8Array,
  fileName: string,
  mimeType: string = 'text/plain'
): void => {
  const blob = new Blob([content as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
};
