import {
  BinaryFileError,
  ENCODING_LABELS,
  LINE_ENDING_LABELS,
  decodeText,
  encodeText,
  type FileEncoding,
  type LineEnding,
} from '@/lib/utils/editor/encoding';
import { downloadAsFile } from '@/lib/utils/editor/file-download';
import { getElement, isJapanese } from './dom';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const PREVIEW_LENGTH = 20_000;

const input = getElement<HTMLInputElement>('file');
const drop = getElement('drop');
const output = getElement('output');
const status = getElement('status');
const preview = getElement<HTMLTextAreaElement>('preview');
const source = getElement<HTMLSelectElement>('source');
const target = getElement<HTMLSelectElement>('target');

let current: { name: string; bytes: Uint8Array; content: string; lineEnding: LineEnding } | null =
  null;

const showError = (message: string): void => {
  current = null;
  output.hidden = true;
  status.textContent = message;
};

const read = (name: string, bytes: Uint8Array, forced?: FileEncoding): void => {
  try {
    const decoded = decodeText(bytes, forced);
    const lineEnding = decoded.lineEnding ?? 'crlf';
    current = { name, bytes, content: decoded.content, lineEnding };
    source.value = decoded.encoding;
    preview.value = decoded.content.slice(0, PREVIEW_LENGTH);
    status.textContent = isJapanese
      ? `${name}：${ENCODING_LABELS[decoded.encoding]}（改行 ${LINE_ENDING_LABELS[lineEnding]}）`
      : `${name}: ${ENCODING_LABELS[decoded.encoding]} (${LINE_ENDING_LABELS[lineEnding]} line endings)`;
    output.hidden = false;
  } catch (error) {
    if (!(error instanceof BinaryFileError)) throw error;
    showError(
      isJapanese
        ? 'テキストファイルではないため、読み込めません'
        : 'This does not look like a text file'
    );
  }
};

const open = async (file: File | undefined): Promise<void> => {
  if (!file) return;
  if (file.size > MAX_FILE_SIZE) {
    showError(
      isJapanese ? 'ファイルが大きすぎます（最大 10MB）' : 'The file is too large (10 MB max)'
    );
    return;
  }
  read(file.name, new Uint8Array(await file.arrayBuffer()));
};

input.addEventListener('change', () => {
  void open(input.files?.[0]);
  input.value = '';
});
for (const type of ['dragover', 'dragleave', 'drop'] as const) {
  document.addEventListener(type, (event) => {
    event.preventDefault();
    drop.classList.toggle('is-over', type === 'dragover');
    if (type === 'drop') void open(event.dataTransfer?.files[0]);
  });
}
source.addEventListener('change', () => {
  if (current) read(current.name, current.bytes, source.value as FileEncoding);
});
getElement('sample').addEventListener('click', () => {
  const text = '顧客番号,氏名,都道府県\n10021,高橋 健一,東京都\n10022,渡辺 美咲,神奈川県\n';
  read('sample.csv', encodeText(text, 'shift-jis', 'crlf').bytes);
});
getElement('download').addEventListener('click', () => {
  if (!current) return;
  const { bytes, unencodable } = encodeText(
    current.content,
    target.value as FileEncoding,
    current.lineEnding
  );
  if (unencodable.length > 0) {
    const chars = unencodable.slice(0, 10).join(' ');
    status.textContent = isJapanese
      ? `${ENCODING_LABELS[target.value as FileEncoding]} では保存できない文字があります：${chars}`
      : `These characters do not exist in ${ENCODING_LABELS[target.value as FileEncoding]}: ${chars}`;
    return;
  }
  downloadAsFile(bytes, current.name);
});
