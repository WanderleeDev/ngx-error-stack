import { NgxErrorComponentType } from './error-component.models';

/** Strategy that controls when validation errors become visible in the UI. */
export type ErrorDisplayStrategy =
  'touched' | 'dirty' | 'touched-or-submit' | 'submit' | 'immediate';

/** How many validation errors are rendered inline for a single field. */
export type ErrorDisplayMode = 'first' | 'all';

/**
 * Formatter for a validation error message.
 * Receives the full Signal Forms error object, so validator parameters
 * (e.g. `minLength`, `max`, `pattern`) can be interpolated.
 */
export type ErrorMessageFn<T = Record<string, any>> = (params: T) => string;

/** Catalog of message formatters keyed by validator `kind` (`required`, `email`, `minLength`, ...). */
export type ErrorMessages = Record<string, ErrorMessageFn>;

export interface ErrorStackConfig {
  /** Cuándo mostrar los errores en la UI. Por defecto: 'touched-or-submit' */
  showOn?: ErrorDisplayStrategy;
  /** Hacer scroll y foco al primer input inválido al enviar el form. Por defecto: true */
  focusFirstInvalidOnSubmit?: boolean;
  /** Clases CSS por defecto para mensajes auto-inyectados (ej. Tailwind v4) */
  defaultErrorClass?: string;
  /** Catálogo global de mensajes por clave de validador (required, email, minLength, etc.) */
  messages?: ErrorMessages;
  /** Cuántos errores mostrar por campo: solo el primero (por defecto) o todos. */
  errorDisplay?: ErrorDisplayMode;
  /**
   * Componente propio para renderizar el mensaje de error. Sustituye al
   * `<span>` por defecto de `[ngxErrorControl]`, manteniendo el ARIA del
   * control, el timing y el foco automático.
   */
  errorComponent?: NgxErrorComponentType | null;
  /**
   * Cómo se anuncian varios errores visibles para lectores de pantalla.
   * - `'per-error'`: un nodo `role="alert"` por mensaje, cada uno con su
   *   propio id en `aria-describedby` (útil para linkear errores individuales
   *   desde un resumen).
   * - `'container'`: un único nodo `role="alert"` que contiene todos los
   *   mensajes; los lectores lo anuncian como un solo bloque y `aria-describedby`
   *   apunta a un solo id.
   * Si no se configura, con `errorDisplay: 'all'` se usa `'container'` y con
   * `'first'`, `'per-error'`. Solo afecta a los nodos por defecto, no a un
   * `errorComponent` custom.
   */
  errorLiveRegion?: 'per-error' | 'container';
  /**
   * Anuncio para lectores de pantalla tras enviar un formulario con errores
   * visibles. La librería inyecta una región `role="status"` oculta dentro del
   * `<form ngxErrorForm>` y escribe el número de errores al hacer submit.
   * - `true` (default): mensaje incorporado (`The form has N errors`).
   * - función: devuelve tu propio texto a partir del número de errores
   *   (ideal para i18n).
   * - `false`: desactiva la región live.
   */
  submitAnnouncement?: boolean | ((errorCount: number) => string);
}

/** Minimal structural shape of a Standard Schema issue attached by Signal Forms. */
export interface StandardSchemaIssueLike {
  readonly code?: string;
  readonly message?: string;
  readonly path?: readonly unknown[];
}

/**
 * Minimal structural shape of a Signal Forms validation error.
 * Angular's `ValidationError` (with `kind` and optional `message`) satisfies it,
 * and extra validator parameters (`minLength`, `max`, ...) are still available
 * at runtime to message formatters. Errors produced by
 * `validateStandardSchema()` also carry an `issue` object.
 */
export interface SignalValidationError {
  readonly kind: string;
  readonly message?: string;
  readonly issue?: StandardSchemaIssueLike;
}

/** A validation error paired with its resolved message. */
export interface ResolvedError {
  readonly error: SignalValidationError;
  readonly kind: string;
  readonly message: string;
}

/**
 * A currently visible error exposed by `ngxErrorForm.visibleErrors()` so
 * applications can build their own error summary or custom UI.
 */
export interface ErrorSummaryItem {
  /** Id of the inline error node (or its deterministic id if not rendered inline). */
  readonly errorId: string;
  /** Id of the associated control, when it has one. */
  readonly controlId: string | null;
  /** Validator `kind` (`required`, `email`, `standardSchema`, ...). */
  readonly kind: string;
  /** Resolved error message. */
  readonly message: string;
  /** Accessible label of the control, when it can be resolved. */
  readonly label: string | null;
  /** Focuses the associated control. */
  focus(): void;
}

/**
 * Minimal structural shape of a Signal Forms field state.
 * Angular's `FieldState` satisfies it, and so does a `FieldTree`
 * (a `FieldTree` is a callable that returns the `FieldState`).
 */
export interface FieldStateLike {
  invalid: () => boolean;
  touched: () => boolean;
  dirty: () => boolean;
  errors: () => readonly SignalValidationError[];
  /** Whether the field has a `required` validator (`FieldState.required` in Signal Forms). */
  required?: () => boolean;
}

/** A Signal Forms `FieldTree` (callable) or an already-resolved `FieldState`. */
export type FieldLike = FieldStateLike | (() => FieldStateLike);

/** Normalizes a `FieldTree` or `FieldState` into a `FieldStateLike`. */
export function toFieldState(field: FieldLike): FieldStateLike {
  return typeof field === 'function' ? field() : field;
}

/** Returns whether an error should be visible for the given state, strategy and submit flag. */
export function shouldDisplayError(
  state: Pick<FieldStateLike, 'invalid' | 'touched' | 'dirty'>,
  strategy: ErrorDisplayStrategy,
  submitted: boolean,
): boolean {
  if (!state.invalid()) return false;

  switch (strategy) {
    case 'immediate':
      return true;
    case 'touched':
      return state.touched();
    case 'dirty':
      return state.dirty();
    case 'submit':
      return submitted;
    case 'touched-or-submit':
    default:
      return state.touched() || submitted;
  }
}

/** Default message catalog. Override any entry through `provideErrorStack({ messages })`. */
export const NGX_DEFAULT_ERROR_MESSAGES: ErrorMessages = {
  required: () => 'This field is required',
  email: () => 'Please enter a valid email address',
  minLength: ({ minLength }) => `Minimum length is ${minLength} characters`,
  maxLength: ({ maxLength }) => `Maximum length is ${maxLength} characters`,
  min: ({ min }) => `Value must be at least ${min}`,
  max: ({ max }) => `Value must be at most ${max}`,
  pattern: () => 'Invalid format',
  parse: () => 'Please enter a valid value',
};
