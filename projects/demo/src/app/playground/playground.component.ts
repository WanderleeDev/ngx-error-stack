import {
  Component,
  EnvironmentInjector,
  ViewContainerRef,
  createEnvironmentInjector,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  ErrorDisplayMode,
  ErrorDisplayStrategy,
  ErrorMessages,
  provideErrorStack,
} from 'ngx-error-stack';
import { DemoBatchErrorComponent } from './demo-batch-error.component';
import { DemoFormComponent } from './demo-form.component';
import { DemoZodFormComponent } from './demo-zod-form.component';

type DemoValidator = 'native' | 'zod';
type DemoErrorComponent = 'default' | 'batch';

/** Only custom keys: the rest of the messages come from the default catalog. */
const DEMO_CUSTOM_MESSAGES: ErrorMessages = {
  noDigit: () => 'La contraseña debe incluir al menos un número',
  acceptTerms: () => 'Debes aceptar los términos para continuar',
};

@Component({
  selector: 'demo-playground',
  template: `
    <div class="playground">
      <div class="playground-toolbar">
        <div class="control-group">
          <span class="control-label">Estrategia <code>showOn</code></span>
          <div class="pills" role="group" aria-label="Estrategia de visualización">
            @for (option of strategies; track option.value) {
              <button
                type="button"
                class="pill"
                [class.active]="strategy() === option.value"
                [attr.aria-pressed]="strategy() === option.value"
                (click)="strategy.set(option.value)"
              >
                {{ option.label }}
              </button>
            }
          </div>
        </div>

        <div class="control-group">
          <span class="control-label">Validación</span>
          <div class="pills" role="group" aria-label="Tipo de validación">
            <button
              type="button"
              class="pill"
              [class.active]="validator() === 'native'"
              [attr.aria-pressed]="validator() === 'native'"
              (click)="validator.set('native')"
            >
              Nativo
            </button>
            <button
              type="button"
              class="pill"
              [class.active]="validator() === 'zod'"
              [attr.aria-pressed]="validator() === 'zod'"
              (click)="validator.set('zod')"
            >
              Zod
            </button>
          </div>
        </div>

        <div class="control-group">
          <span class="control-label">Errores por campo</span>
          <div class="pills" role="group" aria-label="Errores por campo">
            <button
              type="button"
              class="pill"
              [class.active]="errorDisplay() === 'first'"
              [attr.aria-pressed]="errorDisplay() === 'first'"
              (click)="errorDisplay.set('first')"
            >
              first
            </button>
            <button
              type="button"
              class="pill"
              [class.active]="errorDisplay() === 'all'"
              [attr.aria-pressed]="errorDisplay() === 'all'"
              (click)="errorDisplay.set('all')"
            >
              all
            </button>
          </div>
        </div>

        <div class="control-group">
          <span class="control-label">Live region</span>
          <div class="pills" role="group" aria-label="Live region">
            <button
              type="button"
              class="pill"
              [class.active]="liveRegion() === 'container'"
              [attr.aria-pressed]="liveRegion() === 'container'"
              (click)="liveRegion.set('container')"
            >
              container
            </button>
            <button
              type="button"
              class="pill"
              [class.active]="liveRegion() === 'per-error'"
              [attr.aria-pressed]="liveRegion() === 'per-error'"
              (click)="liveRegion.set('per-error')"
            >
              per-error
            </button>
          </div>
        </div>

        <div class="control-group">
          <span class="control-label">Componente de error</span>
          <div class="pills" role="group" aria-label="Componente de error">
            <button
              type="button"
              class="pill"
              [class.active]="errorComponent() === 'default'"
              [attr.aria-pressed]="errorComponent() === 'default'"
              (click)="errorComponent.set('default')"
            >
              span (default)
            </button>
            <button
              type="button"
              class="pill"
              [class.active]="errorComponent() === 'batch'"
              [attr.aria-pressed]="errorComponent() === 'batch'"
              (click)="errorComponent.set('batch')"
            >
              custom batch
            </button>
          </div>
        </div>
      </div>

      <p class="playground-hint">
        Cada cambio recrea el formulario con un nuevo <code>EnvironmentInjector</code> y su propio
        <code>provideErrorStack()</code>. <strong>Nativo</strong> usa validadores de Signal Forms;
        <strong>Zod</strong> usa <code>validateStandardSchema()</code>. <code>Live region</code>
        aplica con <code>errorDisplay: 'all'</code> (container = un <code>role="alert"</code> con un
        hijo por error; per-error = un nodo por mensaje). <code>custom batch</code> usa un
        <code>errorComponent</code> que implementa <code>NgxErrorComponentBatchContract</code> y
        recibe todos los mensajes en una sola instancia (se ve como una tarjeta con contador, no
        como los spans por defecto). Los radios viven en un
        <code>&lt;fieldset&gt;</code>: el error y el ARIA van al grupo, no a cada input. Solo se
        configuran los mensajes custom (<code>noDigit</code>, <code>acceptTerms</code>): el resto se
        fusiona automáticamente con el catálogo default.
      </p>

      <div class="playground-stage">
        <ng-container #outlet />
      </div>
    </div>
  `,
})
export class PlaygroundComponent {
  private readonly outlet = viewChild.required('outlet', { read: ViewContainerRef });
  private readonly parentInjector = inject(EnvironmentInjector);

  protected readonly strategy = signal<ErrorDisplayStrategy>('touched-or-submit');
  protected readonly validator = signal<DemoValidator>('native');
  protected readonly errorDisplay = signal<ErrorDisplayMode>('first');
  protected readonly liveRegion = signal<'container' | 'per-error'>('container');
  protected readonly errorComponent = signal<DemoErrorComponent>('default');

  protected readonly strategies: readonly { value: ErrorDisplayStrategy; label: string }[] = [
    { value: 'touched-or-submit', label: 'touched-or-submit' },
    { value: 'touched', label: 'touched' },
    { value: 'dirty', label: 'dirty' },
    { value: 'submit', label: 'submit' },
    { value: 'immediate', label: 'immediate' },
  ];

  constructor() {
    effect((onCleanup) => {
      const strategy = this.strategy();
      const validator = this.validator();
      const errorDisplay = this.errorDisplay();
      const liveRegion = this.liveRegion();
      const errorComponent = this.errorComponent();

      const injector = createEnvironmentInjector(
        [
          provideErrorStack({
            showOn: strategy,
            errorDisplay,
            errorLiveRegion: errorDisplay === 'all' ? liveRegion : undefined,
            errorComponent: errorComponent === 'batch' ? DemoBatchErrorComponent : undefined,
            messages: DEMO_CUSTOM_MESSAGES,
            defaultErrorClass: 'demo-error',
          }),
        ],
        this.parentInjector,
      );

      const componentRef =
        validator === 'zod'
          ? this.outlet().createComponent(DemoZodFormComponent, {
              environmentInjector: injector,
            })
          : this.outlet().createComponent(DemoFormComponent, {
              environmentInjector: injector,
            });

      onCleanup(() => {
        componentRef.destroy();
        injector.destroy();
      });
    });
  }
}
