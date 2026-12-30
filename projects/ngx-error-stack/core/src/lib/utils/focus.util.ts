/** Selector for elements that can receive focus programmatically. */
export const NGX_FOCUSABLE_SELECTOR = [
  'input:not([type="hidden"]):not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'button:not([disabled])',
  'a[href]',
  '[tabindex]',
  '[contenteditable="true"]',
].join(', ');

/** Returns whether the document focus is on `element` or one of its descendants. */
export function isFocusedWithin(element: HTMLElement): boolean {
  const active = element.ownerDocument?.activeElement;
  return active === element || (!!active && element.contains(active));
}

/**
 * Returns `root` if it is focusable, otherwise its first focusable descendant.
 */
export function findFocusableElement(root: HTMLElement): HTMLElement | null {
  if (root.matches(NGX_FOCUSABLE_SELECTOR)) return root;
  return root.querySelector<HTMLElement>(NGX_FOCUSABLE_SELECTOR);
}
