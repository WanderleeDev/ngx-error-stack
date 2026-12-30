import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideErrorStack } from 'ngx-error-stack';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideErrorStack({
      showOn: 'touched-or-submit',
      defaultErrorClass: 'demo-error',
    }),
  ],
};
