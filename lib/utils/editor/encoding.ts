export const FILE_ENCODINGS = [
  'utf-8',
  'utf-8-bom',
  'utf-16le',
  'utf-16be',
  'shift-jis',
  'euc-jp',
  'windows-1252',
] as const;

export type FileEncoding = (typeof FILE_ENCODINGS)[number];

export const LINE_ENDINGS = ['lf', 'crlf', 'cr'] as const;

export type LineEnding = (typeof LINE_ENDINGS)[number];

export const ENCODING_LABELS: Record<FileEncoding, string> = {
  'utf-8': 'UTF-8',
  'utf-8-bom': 'UTF-8 (BOM)',
  'utf-16le': 'UTF-16 LE',
  'utf-16be': 'UTF-16 BE',
  'shift-jis': 'Shift JIS',
  'euc-jp': 'EUC-JP',
  'windows-1252': 'Windows-1252',
};

export const LINE_ENDING_LABELS: Record<LineEnding, string> = {
  lf: 'LF',
  crlf: 'CRLF',
  cr: 'CR',
};

const LINE_ENDING_CHARS: Record<LineEnding, string> = {
  lf: '\n',
  crlf: '\r\n',
  cr: '\r',
};

const DECODER_LABELS: Record<FileEncoding, string> = {
  'utf-8': 'utf-8',
  'utf-8-bom': 'utf-8',
  'utf-16le': 'utf-16le',
  'utf-16be': 'utf-16be',
  'shift-jis': 'shift_jis',
  'euc-jp': 'euc-jp',
  'windows-1252': 'windows-1252',
};

const BINARY_SNIFF_LENGTH = 8192;

export class BinaryFileError extends Error {
  constructor() {
    super('Binary file');
    this.name = 'BinaryFileError';
  }
}

const tryDecode = (bytes: Uint8Array, encoding: FileEncoding): string | null => {
  try {
    return new TextDecoder(DECODER_LABELS[encoding], { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
};

const countMatches = (text: string, pattern: RegExp): number => text.match(pattern)?.length ?? 0;

const scoreJapanese = (text: string): number =>
  countMatches(text, /[\u3040-\u30ff\u4e00-\u9fff]/g) - countMatches(text, /[\uff61-\uff9f]/g) * 2;

const startsWith = (bytes: Uint8Array, signature: number[]): boolean =>
  signature.every((value, index) => bytes[index] === value);

export const detectEncoding = (bytes: Uint8Array): FileEncoding => {
  if (startsWith(bytes, [0xef, 0xbb, 0xbf])) return 'utf-8-bom';
  if (startsWith(bytes, [0xff, 0xfe])) return 'utf-16le';
  if (startsWith(bytes, [0xfe, 0xff])) return 'utf-16be';
  if (bytes.subarray(0, BINARY_SNIFF_LENGTH).includes(0)) throw new BinaryFileError();
  if (tryDecode(bytes, 'utf-8') !== null) return 'utf-8';

  const candidates = (['shift-jis', 'euc-jp'] as const)
    .map((encoding) => ({ encoding, text: tryDecode(bytes, encoding) }))
    .filter((candidate) => candidate.text !== null)
    .map(({ encoding, text }) => ({ encoding, score: scoreJapanese(text ?? '') }))
    .sort((a, b) => b.score - a.score);

  return candidates.length > 0 && candidates[0].score > 0 ? candidates[0].encoding : 'windows-1252';
};

export const detectLineEnding = (text: string): LineEnding | null => {
  const crlf = countMatches(text, /\r\n/g);
  const lf = countMatches(text, /\n/g) - crlf;
  const cr = countMatches(text, /\r/g) - crlf;
  if (crlf + lf + cr === 0) return null;
  if (crlf >= lf && crlf >= cr) return 'crlf';
  return lf >= cr ? 'lf' : 'cr';
};

export const normalizeLineEndings = (text: string, lineEnding: LineEnding = 'lf'): string =>
  text.replace(/\r\n|\r|\n/g, LINE_ENDING_CHARS[lineEnding]);

export interface DecodedText {
  content: string;
  encoding: FileEncoding;
  lineEnding: LineEnding | null;
}

export const decodeText = (bytes: Uint8Array, forced?: FileEncoding): DecodedText => {
  const encoding = forced ?? detectEncoding(bytes);
  const text = new TextDecoder(DECODER_LABELS[encoding]).decode(bytes);
  return {
    content: normalizeLineEndings(text),
    encoding,
    lineEnding: detectLineEnding(text),
  };
};

type ReverseTable = Map<string, number[]>;

const reverseTables = new Map<FileEncoding, ReverseTable>();

const range = (start: number, end: number): number[] =>
  Array.from({ length: end - start + 1 }, (_, index) => start + index);

const getByteSequences = (encoding: FileEncoding): number[][] => {
  if (encoding === 'windows-1252') return range(0x80, 0xff).map((byte) => [byte]);

  if (encoding === 'shift-jis') {
    const leads = [...range(0x81, 0x9f), ...range(0xe0, 0xec), ...range(0xef, 0xfc)];
    const trails = [...range(0x40, 0x7e), ...range(0x80, 0xfc)];
    return [
      ...range(0xa1, 0xdf).map((byte) => [byte]),
      ...leads.flatMap((lead) => trails.map((trail) => [lead, trail])),
    ];
  }

  return [
    ...range(0xa1, 0xdf).map((byte) => [0x8e, byte]),
    ...range(0xa1, 0xfe).flatMap((lead) => range(0xa1, 0xfe).map((trail) => [lead, trail])),
  ];
};

const getReverseTable = (encoding: FileEncoding): ReverseTable => {
  const cached = reverseTables.get(encoding);
  if (cached) return cached;

  const decoder = new TextDecoder(DECODER_LABELS[encoding], { fatal: true });
  const table: ReverseTable = new Map();
  for (const sequence of getByteSequences(encoding)) {
    try {
      const char = decoder.decode(new Uint8Array(sequence));
      if (!table.has(char)) table.set(char, sequence);
    } catch {
      continue;
    }
  }

  if (encoding !== 'windows-1252') {
    const aliases: Array<[string, string]> = [
      ['\u2212', '\uff0d'],
      ['\u301c', '\uff5e'],
      ['\u2016', '\u2225'],
      ['\u2014', '\u2015'],
      ['\u00a2', '\uffe0'],
      ['\u00a3', '\uffe1'],
      ['\u00ac', '\uffe2'],
    ];
    for (const [from, to] of aliases) {
      const bytes = table.get(to);
      if (bytes && !table.has(from)) table.set(from, bytes);
    }
  }

  reverseTables.set(encoding, table);
  return table;
};

const encodeUtf16 = (text: string, littleEndian: boolean): Uint8Array => {
  const bytes = new Uint8Array(2 + text.length * 2);
  const view = new DataView(bytes.buffer);
  view.setUint16(0, 0xfeff, littleEndian);
  for (let index = 0; index < text.length; index++) {
    view.setUint16(2 + index * 2, text.charCodeAt(index), littleEndian);
  }
  return bytes;
};

const encodeWithTable = (text: string, encoding: FileEncoding): EncodedText => {
  const table = getReverseTable(encoding);
  const bytes: number[] = [];
  const unencodable = new Set<string>();
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    const sequence = code < 0x80 ? [code] : table.get(char);
    if (sequence) {
      bytes.push(...sequence);
    } else {
      unencodable.add(char);
      bytes.push(0x3f);
    }
  }
  return { bytes: Uint8Array.from(bytes), unencodable: [...unencodable] };
};

export interface EncodedText {
  bytes: Uint8Array;
  unencodable: string[];
}

export const encodeText = (
  content: string,
  encoding: FileEncoding,
  lineEnding: LineEnding
): EncodedText => {
  const text = normalizeLineEndings(content, lineEnding);

  switch (encoding) {
    case 'utf-8':
      return { bytes: new TextEncoder().encode(text), unencodable: [] };
    case 'utf-8-bom':
      return { bytes: new TextEncoder().encode(`\ufeff${text}`), unencodable: [] };
    case 'utf-16le':
      return { bytes: encodeUtf16(text, true), unencodable: [] };
    case 'utf-16be':
      return { bytes: encodeUtf16(text, false), unencodable: [] };
    default:
      return encodeWithTable(text, encoding);
  }
};
