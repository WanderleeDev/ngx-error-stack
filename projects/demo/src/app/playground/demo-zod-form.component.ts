import { Component, computed, signal, viewChild } from '@angular/core';
import { FormField, FormRoot, form, validateStandardSchema } from '@angular/forms/signals';
import { NgxErrorControlDirective, NgxErrorFormDirective } from 'ngx-error-stack';
import { DemoErrorSummaryComponent } from './demo-error-summary.component';
import { z } from 'zod';

interface DemoZodModel {
  name: string;
  email: string;
  password: string;
  plan: string;
  acceptTerms: boolean;
}

const EMPTY_MODEL: DemoZodModel = { name: '', email: '', password: '', plan: '', acceptTerms: false };

const SIGNUP_SCHEMA = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  email: z
    .string()
    .min(1, 'El email es obligatorio')
    .email('Introduce un correo electrónico válido'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .regex(/\d/, 'La contraseña debe incluir al menos un número'),
  plan: z.string().refine((value) => value === 'basic' || value === 'pro', 'Elige un plan para continuar'),
  acceptTerms: z.boolean().refine((value) => value, 'Debes aceptar los términos para continuar'),
});

@Component({
  selector: 'demo-zod-form',
  imports: [
    FormRoot,
    FormField,
    NgxErrorFormDirective,
    NgxErrorControlDirective,
    DemoErrorSummaryComponent,
  ],
  templateUrl: './demo-zod-form.component.html',
})
export class DemoZodFormComponent {
  private readonly errForm = viewChild.required(NgxErrorFormDirective);

  protected readonly model = signal<DemoZodModel>({ ...EMPTY_MODEL });
  protected readonly saved = signal(false);

  protected readonly signupForm = form(
    this.model,
    (path) => {
      validateStandardSchema(path, SIGNUP_SCHEMA);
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
    const state = this.signupForm();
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

  protected readonly showSuccess = computed(() => this.saved() && this.signupForm().valid());

  protected reset(): void {
    this.signupForm().reset({ ...EMPTY_MODEL });
    this.errForm().resetSubmission();
    this.saved.set(false);
  }
}
