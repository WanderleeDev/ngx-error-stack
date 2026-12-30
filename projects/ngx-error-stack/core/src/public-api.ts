/*
 * Public API Surface of ngx-error-stack/core
 *
 * Framework-agnostic pieces shared by the Signal Forms entry point
 * (`ngx-error-stack`). It does NOT import `@angular/forms/signals`, so the
 * configuration, resolver, form directive and DOM controller stay decoupled
 * from the forms implementation.
 */

export * from './lib/models/error-component.models';
export * from './lib/models/error-stack.models';
export * from './lib/tokens/error-stack.token';
export * from './lib/services/error-resolver.service';
export * from './lib/directives/error-form.directive';
export * from './lib/utils/error-dom.controller';
export * from './lib/utils/focus.util';
export * from './lib/utils/group.util';
export * from './lib/utils/label.util';
