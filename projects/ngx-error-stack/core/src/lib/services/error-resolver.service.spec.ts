import { TestBed } from '@angular/core/testing';
import {
  NGX_DEFAULT_ERROR_MESSAGES,
  SignalValidationError,
} from '../models/error-stack.models';
import { NGX_ERROR_STACK_CONFIG, provideErrorStack } from '../tokens/error-stack.token';
import { ErrorResolverService } from './error-resolver.service';

function error(kind: string, params: Record<string, unknown> = {}): SignalValidationError {
  return { kind, ...params } as SignalValidationError;
}

function standardSchemaError(
  code: string,
  message: string,
  path: readonly unknown[] = ['field'],
): SignalValidationError {
  return {
    kind: 'standardSchema',
    message,
    issue: { code, message, path },
  };
}

describe('ErrorResolverService', () => {
  describe('with the default configuration', () => {
    let resolver: ErrorResolverService;

    beforeEach(() => {
      TestBed.configureTestingModule({});
      resolver = TestBed.inject(ErrorResolverService);
    });

    it('resolves built-in validators with the default catalog', () => {
      expect(resolver.resolve(error('required'))).toBe('This field is required');
      expect(resolver.resolve(error('email'))).toBe('Please enter a valid email address');
      expect(resolver.resolve(error('pattern'))).toBe('Invalid format');
      expect(resolver.resolve(error('parse'))).toBe('Please enter a valid value');
    });

    it('interpolates validator parameters into the message', () => {
      expect(resolver.resolve(error('minLength', { minLength: 8 }))).toBe(
        'Minimum length is 8 characters',
      );
      expect(resolver.resolve(error('maxLength', { maxLength: 20 }))).toBe(
        'Maximum length is 20 characters',
      );
      expect(resolver.resolve(error('min', { min: 18 }))).toBe('Value must be at least 18');
      expect(resolver.resolve(error('max', { max: 99 }))).toBe('Value must be at most 99');
    });

    it('prefers the explicit message defined in the Signal Forms schema', () => {
      expect(resolver.resolve({ kind: 'required', message: 'We need your email' })).toBe(
        'We need your email',
      );
      expect(
        resolver.resolve({ kind: 'server', message: 'This email is already registered' }),
      ).toBe('This email is already registered');
    });

    it('ignores blank explicit messages and falls back to the catalog', () => {
      expect(resolver.resolve({ kind: 'required', message: '   ' })).toBe('This field is required');
    });

    it('uses the Standard Schema issue message by default', () => {
      expect(resolver.resolve(standardSchemaError('too_small', 'Too short'))).toBe('Too short');
    });

    it('falls back to a safe message for unknown validator kinds', () => {
      expect(resolver.resolve(error('taken'))).toBe('Invalid field (taken)');
    });

    it('resolves all errors preserving the order returned by Signal Forms', () => {
      const resolved = resolver.resolveAll([
        error('minLength', { minLength: 8 }),
        error('required'),
        error('email'),
      ]);

      expect(resolved.map((entry) => entry.kind)).toEqual(['minLength', 'required', 'email']);
      expect(resolved.map((entry) => entry.message)).toEqual([
        'Minimum length is 8 characters',
        'This field is required',
        'Please enter a valid email address',
      ]);
      expect(resolved[0].error).toEqual(error('minLength', { minLength: 8 }));
    });
  });

  describe('with provideErrorStack()', () => {
    it('merges custom messages with the default catalog', () => {
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            messages: {
              required: () => 'Campo obligatorio',
              taken: ({ value }) => `${value} is already taken`,
            },
          }),
        ],
      });
      const resolver = TestBed.inject(ErrorResolverService);

      expect(resolver.resolve(error('required'))).toBe('Campo obligatorio');
      expect(resolver.resolve(error('email'))).toBe('Please enter a valid email address');
      expect(resolver.resolve(error('taken', { value: 'ada@example.com' }))).toBe(
        'ada@example.com is already taken',
      );
    });

    it('uses messages.standardSchema before the issue message and falls back safely', () => {
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            messages: {
              standardSchema: (error) => {
                const issue = (error as { issue?: { code?: string; message?: string } }).issue;
                if (issue?.code === 'too_small') return `Too small: ${issue.message}`;
                if (issue?.code === 'broken') throw new Error('formatter failed');
                return '   ';
              },
            },
          }),
        ],
      });
      const resolver = TestBed.inject(ErrorResolverService);

      expect(resolver.resolve(standardSchemaError('too_small', 'minimum 3'))).toBe(
        'Too small: minimum 3',
      );
      expect(resolver.resolve(standardSchemaError('broken', 'fallback message'))).toBe(
        'fallback message',
      );
      expect(resolver.resolve(standardSchemaError('custom', 'keep issue message'))).toBe(
        'keep issue message',
      );
    });

    it('falls back safely when a custom formatter throws or returns a blank string', () => {
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            messages: {
              broken: () => {
                throw new Error('formatter failed');
              },
              blank: () => '   ',
            },
          }),
        ],
      });
      const resolver = TestBed.inject(ErrorResolverService);

      expect(resolver.resolve(error('broken'))).toBe('Invalid field (broken)');
      expect(resolver.resolve(error('blank'))).toBe('Invalid field (blank)');
    });

    it('resolves configuration defaults while applying overrides', () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ showOn: 'submit' })],
      });
      const config = TestBed.inject(NGX_ERROR_STACK_CONFIG);

      expect(config.showOn).toBe('submit');
      expect(config.focusFirstInvalidOnSubmit).toBe(true);
      expect(config.defaultErrorClass).toBe('ngx-error-message');
      expect(config.errorComponent).toBeNull();
      expect(config.errorDisplay).toBe('first');
      expect(config.messages).toEqual(NGX_DEFAULT_ERROR_MESSAGES);
    });
  });
});
