/**
 * Resolves a human-readable label for a control using, in order:
 * `aria-label`, `aria-labelledby`, `<label for="...">`, a wrapping `<label>`.
 */
export function resolveControlLabel(element: HTMLElement): string | null {
  const ariaLabel = element.getAttribute('aria-label')?.trim();
  if (ariaLabel) return ariaLabel;

  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy) {
    const doc = element.ownerDocument;
    const text = labelledBy
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => doc.getElementById(id)?.textContent?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
    if (text) return text;
  }

  const directLegend = Array.from(element.children).find(
    (child) => child.tagName.toLowerCase() === 'legend',
  );
  const legendText = directLegend?.textContent?.trim();
  if (legendText) return legendText;

  const id = element.id;
  if (id) {
    const doc = element.ownerDocument;
    for (const label of Array.from(doc.querySelectorAll('label'))) {
      if (label.getAttribute('for') !== id) continue;
      const text = label.textContent?.trim();
      if (text) return text;
    }
  }

  const wrappingLabel = element.closest('label');
  const wrappingText = wrappingLabel?.textContent?.trim();
  if (wrappingText) return wrappingText;

  return null;
}
