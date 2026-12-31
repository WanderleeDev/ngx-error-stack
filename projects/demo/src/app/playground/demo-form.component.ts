import { Component, computed, inject, signal, viewChild } from '@angular/core';
import {
  FormField,
  FormRoot,
  email,
  form,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';
import { NgxErrorControlDirective, NgxErrorFormDirective } from 'ngx-error-stack';
import { DemoErrorSummaryComponent } from './demo-error-summary.component';

interface DemoModel {
  name: string;
  email: string;
  password: string;
  plan: string;
  acceptTerms: boolean;
}

const EMPTY_MODEL: DemoModel = { name: '', email: '', password: '', plan: '', acceptTerms: false };

@Component({
  selector: 'demo-form',
  imports: [
    FormRoot,
    FormField,
    NgxErrorFormDirective,
    NgxErrorControlDirective,
    DemoErrorSummaryComponent,
  ],
  templateUrl: './demo-form.component.html',
})
export class DemoFormComponent {
  private readonly errForm = viewChild.required(NgxErrorFormDirective);

  protected readonly model = signal<DemoModel>({ ...EMPTY_MODEL });
  protected readonly saved = signal(false);

  protected readonly registerForm = form(
    this.model,
    (path) => {
      required(path.name);
      minLength(path.name, 3);

      required(path.email);
      email(path.email);

      required(path.password);
      minLength(path.password, 8);
      validate(path.password, ({ value }) =>
        value().length > 0 && !/\d/.test(value()) ? { kind: 'noDigit' } : undefined,
      );

      required(path.plan, { message: 'Elige un plan para continuar' });

      validate(path.acceptTerms, ({ value }) => (value() ? undefined : { kind: 'acceptTerms' }));
    },
    {
      submission: {
        action: async () => {
          this.saved.set(true);
          return undefined;
        },
      },
    },
  );

  protected readonly formState = computed(() => {
    const state = this.registerForm();
    return {
      valid: state.valid(),
      invalid: state.invalid(),
      touched: state.touched(),
      dirty: state.dirty(),
      submitted: this.errForm().submitted(),
    };
  });

  protected readonly modelJson = computed(() => JSON.stringify(this.model(), null, 2));

  protected readonly visibleErrors = computed(() => this.errForm().visibleErrors());

  protected readonly showSuccess = computed(() => this.saved() && this.registerForm().valid());

  protected reset(): void {
    this.registerForm().reset({ ...EMPTY_MODEL });
    this.errForm().resetSubmission();
    this.saved.set(false);
  }
}
