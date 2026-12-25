const KEEP_FOCUS_ATTRIBUTE = 'data-keep-focus';

export const shouldFocusEditor = (): boolean =>
  !document.activeElement?.closest(`[${KEEP_FOCUS_ATTRIBUTE}], [role="dialog"], [role="menu"]`);
