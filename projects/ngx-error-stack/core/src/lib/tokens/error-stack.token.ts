import {
  EnvironmentProviders,
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';
import {
  ErrorMessages,
  ErrorStackConfig,
  NGX_DEFAULT_ERROR_MESSAGES,
} from '../models/error-stack.models';
import { ErrorResolverService } from '../services/error-resolver.service';

/** Fully resolved configuration used internally by the library. */
export type ResolvedErrorStackConfig = Required<ErrorStackConfig>;

export const DEFAULT_ERROR_STACK_CONFIG: ResolvedErrorStackConfig = {
  showOn: 'touched-or-submit',
  focusFirstInvalidOnSubmit: true,
  defaultErrorClass: 'ngx-error-message',
  messages: NGX_DEFAULT_ERROR_MESSAGES,
  errorDisplay: 'first',
  errorComponent: null,
  errorLiveRegion: 'per-error',
  submitAnnouncement: true,
};

/**
 * Configuration token registered by `provideErrorStack()`.
 * It intentionally has no `providedIn: 'root'` factory so an injector created
 * closer to the consumer (e.g. `createEnvironmentInjector`) can override it.
 */
export const NGX_ERROR_STACK_CONFIG = new InjectionToken<ResolvedErrorStackConfig>(
  'NGX_ERROR_STACK_CONFIG',
);

/**
 * Reads the registered configuration, falling back to `DEFAULT_ERROR_STACK_CONFIG`
 * when `provideErrorStack()` was not called. Must be called in an injection context.
 */
export function injectErrorStackConfig(): ResolvedErrorStackConfig {
  return inject(NGX_ERROR_STACK_CONFIG, { optional: true }) ?? DEFAULT_ERROR_STACK_CONFIG;
}

/**
 * Registers the `ngx-error-stack` configuration for the application.
 *
 * ```ts
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     provideErrorStack({ showOn: 'touched-or-submit' }),
 *   ],
 * };
 * ```
 */
export function provideErrorStack(config: ErrorStackConfig = {}): EnvironmentProviders {
  const mergedMessages: ErrorMessages = {
    ...DEFAULT_ERROR_STACK_CONFIG.messages,
    ...(config.messages ?? {}),
  };

  const resolvedErrorDisplay = config.errorDisplay ?? DEFAULT_ERROR_STACK_CONFIG.errorDisplay;

  const resolved: ResolvedErrorStackConfig = {
    showOn: config.showOn ?? DEFAULT_ERROR_STACK_CONFIG.showOn,
    focusFirstInvalidOnSubmit:
      config.focusFirstInvalidOnSubmit ?? DEFAULT_ERROR_STACK_CONFIG.focusFirstInvalidOnSubmit,
    defaultErrorClass: config.defaultErrorClass ?? DEFAULT_ERROR_STACK_CONFIG.defaultErrorClass,
    messages: mergedMessages,
    errorDisplay: resolvedErrorDisplay,
    errorComponent: config.errorComponent ?? null,
    // Container by default when every error is displayed: several concurrent
    // `role="alert"` nodes are unreliable for screen readers.
    errorLiveRegion:
      config.errorLiveRegion ??
      (resolvedErrorDisplay === 'all' ? 'container' : 'per-error'),
    submitAnnouncement:
      config.submitAnnouncement ?? DEFAULT_ERROR_STACK_CONFIG.submitAnnouncement,
  };

  return makeEnvironmentProviders([
    {
      provide: NGX_ERROR_STACK_CONFIG,
      useValue: resolved,
    },
    {
      provide: ErrorResolverService,
      useClass: ErrorResolverService,
    },
  ]);
}
