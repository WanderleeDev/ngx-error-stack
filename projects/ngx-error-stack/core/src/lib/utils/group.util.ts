const GROUP_SELECTOR = 'fieldset, [role="radiogroup"], [role="group"]';
const GROUP_CONTROL_WITH_DIRECTIVE_SELECTOR =
  'input[type="radio"][ngxErrorControl], input[type="checkbox"][ngxErrorControl]';

/** Whether the element is a native radio or checkbox input. */
export function isGroupControl(element: HTMLElement): boolean {
  if (element.tagName.toLowerCase() !== 'input') return false;
  const type = (element.getAttribute('type') ?? '').toLowerCase();
  return type === 'radio' || type === 'checkbox';
}

/**
 * For native radios/checkboxes inside a group container (`fieldset`,
 * `[role="radiogroup"]` or `[role="group"]`), returns the group element that
 * owns the group-level ARIA and the error node. Only the first group control
 * carrying `ngxErrorControl` in DOM order owns it; the rest are passive.
 *
 * Returns `null` when the element is not a group control, is not inside a
 * group container, or is not the group owner.
 */
export function resolveGroupOwner(host: HTMLElement): HTMLElement | null {
  if (!isGroupControl(host)) return null;
  const group = host.closest<HTMLElement>(GROUP_SELECTOR);
  if (!group) return null;
  const first = group.querySelector<HTMLElement>(GROUP_CONTROL_WITH_DIRECTIVE_SELECTOR);
  return first === host ? group : null;
}

/**
 * Whether the element is a radio/checkbox inside a group container but is not
 * the owner: another control in the group already renders the errors and wires
 * the group ARIA.
 */
export function isPassiveGroupControl(host: HTMLElement): boolean {
  return isGroupControl(host) && host.closest(GROUP_SELECTOR) !== null && resolveGroupOwner(host) === null;
}
