export type NgAddShowOn = 'touched' | 'dirty' | 'touched-or-submit' | 'submit' | 'immediate';

export interface Schema {
  /** Default strategy that controls when validation errors become visible. */
  showOn?: NgAddShowOn;
}
