export type NgAddShowOn = 'touched' | 'dirty' | 'touched-or-submit' | 'submit' | 'immediate';
export type NgAddErrorDisplay = 'first' | 'all';

export interface Schema {
  /** Default strategy that controls when validation errors become visible. */
  showOn?: NgAddShowOn;
  /** How many validation errors are rendered per field. */
  errorDisplay?: NgAddErrorDisplay;
  /** CSS class(es) applied to auto-injected error nodes (space-separated). */
  defaultErrorClass?: string;
}
