import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFocusTrap } from '@/hooks/core/use-focus-trap';

const Dialog = () => {
  const ref = useFocusTrap<HTMLDivElement>();
  return (
    <div ref={ref} tabIndex={-1}>
      <button type="button">first</button>
      <button type="button">last</button>
    </div>
  );
};

describe('useFocusTrap', () => {
  it('Tab の移動がダイアログ内で一巡する', () => {
    render(<Dialog />);
    const first = screen.getByText('first');
    const last = screen.getByText('last');

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('閉じると元の要素にフォーカスを戻す', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();

    const { unmount } = render(<Dialog />);
    expect(document.activeElement).not.toBe(opener);
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});
