import { diffLines, type DiffRow } from './diff-lines';
import { getElement, isJapanese } from './dom';

const before = getElement<HTMLTextAreaElement>('before');
const after = getElement<HTMLTextAreaElement>('after');
const summary = getElement('summary');
const result = getElement('result');

const MARKS: Record<DiffRow['type'], string> = { same: ' ', removed: '−', added: '+' };

const describe = (rows: DiffRow[] | null): string => {
  if (!before.value && !after.value) return '';
  if (!rows) {
    return isJapanese
      ? '文章が長すぎるため、ここでは比較できません。エディタの差分表示をお使いください。'
      : 'This text is too long to compare here. Use the diff view in the editor instead.';
  }
  const removed = rows.filter((row) => row.type === 'removed').length;
  const added = rows.filter((row) => row.type === 'added').length;
  if (removed + added === 0) return isJapanese ? '違いはありません' : 'The texts are identical';
  return isJapanese
    ? `消えた行 ${removed}、増えた行 ${added}`
    : `${removed} removed, ${added} added`;
};

const createRow = (row: DiffRow): HTMLElement => {
  const element = document.createElement('div');
  element.className = `diff-row diff-${row.type}`;
  for (const value of [row.oldLine ?? '', row.newLine ?? '', MARKS[row.type]]) {
    const cell = document.createElement('span');
    cell.textContent = String(value);
    element.append(cell);
  }
  const text = document.createElement(
    row.type === 'removed' ? 'del' : row.type === 'added' ? 'ins' : 'span'
  );
  text.textContent = row.text;
  element.append(text);
  return element;
};

let timer: ReturnType<typeof setTimeout> | undefined;

const update = (): void => {
  const isEmpty = !before.value && !after.value;
  const rows = isEmpty ? [] : diffLines(before.value, after.value);
  summary.textContent = describe(rows);
  result.replaceChildren(...(rows ?? []).map(createRow));
  result.hidden = !rows?.length;
};

for (const input of [before, after]) {
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(update, 150);
  });
}
getElement('swap').addEventListener('click', () => {
  [before.value, after.value] = [after.value, before.value];
  update();
});
update();
