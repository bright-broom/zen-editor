export interface DiffRow {
  type: 'same' | 'removed' | 'added';
  text: string;
  oldLine?: number;
  newLine?: number;
}

const MAX_CELLS = 25_000_000;

export const diffLines = (before: string, after: string): DiffRow[] | null => {
  const a = before.split('\n');
  const b = after.split('\n');
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const height = endA - start;
  const width = endB - start;
  if ((height + 1) * (width + 1) > MAX_CELLS) return null;

  const stride = width + 1;
  const lengths = new Uint32Array((height + 1) * stride);
  for (let i = height - 1; i >= 0; i--) {
    for (let j = width - 1; j >= 0; j--) {
      lengths[i * stride + j] =
        a[start + i] === b[start + j]
          ? lengths[(i + 1) * stride + j + 1] + 1
          : Math.max(lengths[(i + 1) * stride + j], lengths[i * stride + j + 1]);
    }
  }

  const rows: DiffRow[] = [];
  const addSame = (i: number, j: number) =>
    rows.push({ type: 'same', text: a[i], oldLine: i + 1, newLine: j + 1 });

  for (let index = 0; index < start; index++) addSame(index, index);
  let i = 0;
  let j = 0;
  while (i < height || j < width) {
    if (i < height && j < width && a[start + i] === b[start + j]) {
      addSame(start + i++, start + j++);
    } else if (
      i < height &&
      (j === width || lengths[(i + 1) * stride + j] >= lengths[i * stride + j + 1])
    ) {
      rows.push({ type: 'removed', text: a[start + i], oldLine: start + i + 1 });
      i++;
    } else {
      rows.push({ type: 'added', text: b[start + j], newLine: start + j + 1 });
      j++;
    }
  }
  for (let index = 0; endA + index < a.length; index++) addSame(endA + index, endB + index);
  return rows;
};
