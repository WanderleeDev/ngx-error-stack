export const INSTALL_COMMAND = 'ng add ngx-error-stack';

export const SNIPPETS = {
  config: `import { ApplicationConfig } from '@angular/core';
import { provideErrorStack } from 'ngx-error-stack';

export const appConfig: ApplicationConfig = {
  providers: [
    provideErrorStack({
      showOn: 'touched-or-submit',
      errorDisplay: 'all', // 'first' (default) | 'all'
      defaultErrorClass: 'text-sm text-red-600',
      // Solo los mensajes que quieres cambiar; el resto usa el catálogo default
      messages: {
        taken: ({ value }) => \`\${value} ya está registrado\`,
      },
    }),
  ],
};`,

  form: `import { Component, signal } from '@angular/core';
import { FormField, FormRoot, email, form, minLength, required } from '@angular/forms/signals';
import { NgxErrorControlDirective, NgxErrorFormDirective } from 'ngx-error-stack';

@Component({
  selector: 'app-register',
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: \`
    <form [formRoot]="registerForm" ngxErrorForm #errForm="ngxErrorForm">
      <input [formField]="registerForm.email" ngxErrorControl />
      <input type="password" [formField]="registerForm.password" ngxErrorControl />
      <button type="submit">Crear cuenta</button>
    </form>
  \`,
})
export class RegisterComponent {
  readonly model = signal({ email: '', password: '' });
  readonly registerForm = form(
    this.model,
    (path) => {
      required(path.email);
      email(path.email);
      required(path.password);
      minLength(path.password, 8);
    },
    { submission: { action: async () => undefined } },
  );
}`,

  messages: `// Los mensajes custom se fusionan automáticamente con el catálogo default:
provideErrorStack({
  messages: {
    required: () => 'Campo obligatorio',
    minLength: ({ minLength }) => \`Mínimo \${minLength} caracteres\`,
    taken: ({ value }) => \`\${value} ya está registrado\`,
  },
});

// Un mensaje explícito en el esquema tiene prioridad sobre el catálogo:
required(path.email, { message: 'Necesitamos tu email para crear la cuenta' });`,

  zod: `import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, validateStandardSchema } from '@angular/forms/signals';
import { NgxErrorControlDirective, NgxErrorFormDirective } from 'ngx-error-stack';
import { z } from 'zod';

const signupSchema = z.object({
  email: z.string().min(1, 'El email es obligatorio').email('Introduce un correo válido'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .regex(/\\d/, 'La contraseña debe incluir un número'),
});

@Component({
  selector: 'app-signup',
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: \`
    <form [formRoot]="signupForm" ngxErrorForm #errForm="ngxErrorForm">
      <input id="email" [formField]="signupForm.email" ngxErrorControl />
      <input id="password" type="password" [formField]="signupForm.password" ngxErrorControl />
    </form>
  \`,
})
export class SignupComponent {
  readonly model = signal({ email: '', password: '' });
  readonly signupForm = form(this.model, (path) => {
    validateStandardSchema(path, signupSchema);
  });
}

// Un campo puede acumular varios issues de Zod; se muestran en el orden de Zod:
provideErrorStack({
  errorDisplay: 'all',
});`,

  i18n: `import { provideErrorStack } from 'ngx-error-stack';

// @angular/localize (compilación): traduce solo las claves que uses.
provideErrorStack({
  messages: {
    required: () => $localize\`:@@errors.required:This field is required\`,
    minLength: ({ minLength }) =>
      $localize\`:@@errors.minLength:Minimum length is \${minLength}:minLength: characters\`,
  },
});

// i18n en runtime (Transloco, ngx-translate, ...):
// el formatter se evalúa dentro de un computed y reacciona a sus signals.
provideErrorStack({
  messages: {
    required: () => translate('errors.required'),
  },
});`,

  summary: `<!-- Tú decides cómo renderizar el resumen: visibleErrors() te da los datos -->
<form [formRoot]="signupForm" ngxErrorForm #errForm="ngxErrorForm">
  ...
</form>

@if (errForm.hasErrors()) {
  <ul aria-label="Errores del formulario">
    @for (error of errForm.visibleErrors(); track error.errorId) {
      <li>
        <button type="button" (click)="error.focus()">
          {{ error.label ? error.label + ': ' : '' }}{{ error.message }}
        </button>
      </li>
    }
  </ul>
}`,

  customError: `// 1. Implementa el contrato del componente de error
import { Component, input } from '@angular/core';
import { NgxErrorComponentContract } from 'ngx-error-stack';

@Component({
  selector: 'app-bubble-error',
  template: \`<p class="bubble" [id]="errorId()" role="alert">{{ message() }}</p>\`,
})
export class BubbleErrorComponent implements NgxErrorComponentContract {
  readonly message = input.required<string>();
  readonly errorId = input.required<string>();
}

// 2. Regístralo en la configuración global
provideErrorStack({
  showOn: 'touched-or-submit',
  errorComponent: BubbleErrorComponent,
});

// 3. Sigue usando ngxErrorControl igual que antes
// <input [formField]="loginForm.email" ngxErrorControl />`,

  a11y: `import { provideErrorStack } from 'ngx-error-stack';

// La librería se encarga del ARIA y de los anuncios; tú solo configuras opciones:
provideErrorStack({
  errorDisplay: 'all',
  // 'container' (default con 'all'): un role="alert" con un hijo por error.
  // 'per-error': un nodo role="alert" por mensaje (ids individuales).
  errorLiveRegion: 'container',
  // Anuncio tras submit: true (default), false, o tu propio texto (i18n).
  submitAnnouncement: (count) =>
    count === 1 ? 'El formulario tiene 1 error' : \`El formulario tiene \${count} errores\`,
});

// Además, automáticamente:
// - aria-required="true" en campos con validador required.
// - Radios/checkboxes dentro de un <fieldset> (o role="radiogroup" / role="group"):
//   un único error y el ARIA (aria-invalid, aria-describedby) en el grupo.`,

  batchError: `// Modo batch: si tu componente declara el input "messages", la librería
// inyecta UNA sola instancia con todos los errores visibles.
import { Component, input } from '@angular/core';
import { NgxErrorComponentBatchContract } from 'ngx-error-stack';

@Component({
  selector: 'app-error-list',
  template: \`
    <ul [id]="errorId()" role="alert">
      @for (message of messages(); track $index) {
        <li [id]="errorIds()[$index]">{{ message }}</li>
      }
    </ul>
  \`,
})
export class ErrorListComponent implements NgxErrorComponentBatchContract {
  readonly errorId = input.required<string>();               // id del contenedor → aria-describedby
  readonly errorIds = input.required<readonly string[]>();   // ngx-error-7-1, ngx-error-7-2, ...
  readonly messages = input.required<readonly string[]>();   // todos los mensajes visibles
}

provideErrorStack({
  errorDisplay: 'all',
  errorComponent: ErrorListComponent, // detectado por el input messages
});

// El componente debe poner [id]="errorId()" y role="alert" en su template.`,
} as const;
