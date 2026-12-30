import { Injectable } from '@angular/core';
import { ResolvedError, SignalValidationError } from '../models/error-stack.models';
import { injectErrorStackConfig } from '../tokens/error-stack.token';

export type { SignalValidationError } from '../models/error-stack.models';

function isNonBlank(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Resolves the message to display for a Signal Forms validation error.
 *
 * Priority:
 * 1. For `standardSchema` errors, a configured `messages.standardSchema`
 *    formatter (lets applications centralize Zod/Valibot messages by issue code).
 * 2. Explicit `message` defined in the Signal Forms schema.
 * 3. Global catalog configured through `provideErrorStack({ messages })`.
 * 4. Safe fallback (`Invalid field (<kind>)`).
 */
@Injectable({ providedIn: 'root' })
export class ErrorResolverService {
  private readonly config = injectErrorStackConfig();

  resolve(error: SignalValidationError): string {
    // Standard Schema errors (Zod, Valibot, ...) always carry the library's own
    // message. An explicit catalog formatter lets apps centralize/translate them.
    if (error.kind === 'standardSchema') {
      const message = this.format('standardSchema', error);
      if (message) return message;
    }

    // 1. Prioridad: mensaje definido directamente en el esquema de Signal Forms
    if (isNonBlank(error.message)) {
      return error.message;
    }

    // 2. Fallback: diccionario global configurado en provideErrorStack()
    const message = this.format(error.kind, error);
    if (message) return message;

    // 3. Fallback final seguro
    return `Invalid field (${error.kind})`;
  }

  /**
   * Resolves all errors for a field, preserving the order returned by
   * Signal Forms (validator registration order, or the schema's issue order
   * for Standard Schema validators).
   */
  resolveAll(errors: readonly SignalValidationError[]): readonly ResolvedError[] {
    return errors.map((error) => ({
      error,
      kind: error.kind,
      message: this.resolve(error),
    }));
  }

  private format(kind: string, error: SignalValidationError): string | null {
    const formatter = this.config.messages[kind];
    if (!formatter) return null;

    try {
      const message = formatter(error as unknown as Record<string, any>);
      return isNonBlank(message) ? message : null;
    } catch {
      // A failing formatter must never break error rendering.
      return null;
    }
  }
}
