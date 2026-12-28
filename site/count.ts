import { countText, type TextCounts } from './count-text';
import { getElement } from './dom';

const input = getElement<HTMLTextAreaElement>('text');

const update = (): void => {
  const counts = countText(input.value);
  for (const element of document.querySelectorAll<HTMLElement>('[data-count]')) {
    element.textContent = counts[element.dataset.count as keyof TextCounts].toLocaleString();
  }
};

input.addEventListener('input', update);
getElement('clear').addEventListener('click', () => {
  input.value = '';
  update();
  input.focus();
});
update();
