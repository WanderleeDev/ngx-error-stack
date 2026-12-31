import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ErrorSummaryItem } from 'ngx-error-stack';

/**
 * Live example that consumes `ngxErrorForm.visibleErrors()` — every visible
 * error of the form, across fields, rendered by the application.
 */
@Component({
  selector: 'demo-error-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="error-summary" aria-label="Resumen de errores visibles">
      <div class="error-summary-head">
        <div>
          <h3>visibleErrors()</h3>
          <p class="error-summary-sub">Todos los errores del formulario, consumidos por ti</p>
        </div>
        <span class="error-summary-count" [class.has-errors]="errors().length > 0">
          {{ errors().length }}
        </span>
      </div>

      @if (errors().length === 0) {
        <p class="error-summary-empty">
          Sin errores visibles. Envía el formulario o toca un campo.
        </p>
      } @else {
        <ul class="error-summary-list">
          @for (error of errors(); track error.errorId) {
            <li>
              <button type="button" class="error-summary-item" (click)="error.focus()">
                <span class="error-summary-main">
                  @if (error.label) {
                    <span class="error-summary-label">{{ error.label }}</span>
                  }
                  <span class="error-summary-message">{{ error.message }}</span>
                </span>
                <span class="error-summary-meta">
                  <code>{{ error.kind }}</code>
                  <code>{{ error.errorId }}</code>
                </span>
              </button>
            </li>
          }
        </ul>
        <p class="error-summary-hint">
          Cada botón llama a <code>error.focus()</code> para saltar al control.
        </p>
      }
    </section>
  `,
})
export class DemoErrorSummaryComponent {
  readonly errors = input.required<readonly ErrorSummaryItem[]>();
}
