import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgxErrorComponentBatchContract } from 'ngx-error-stack';

/**
 * Custom error component in batch mode: declares the `messages` input, so the
 * library injects ONE instance with every visible error. The component owns the
 * live region markup (`role="alert"` + `[id]="errorId()"`) and the look: a
 * distinct card with a counter, so it is obvious it is not the built-in span.
 */
@Component({
  selector: 'demo-batch-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="batch-errors" [id]="errorId()" role="alert">
      <div class="batch-errors-head" aria-hidden="true">
        <span class="batch-errors-icon">!</span>
        <span class="batch-errors-title">Revisa este campo</span>
        <span class="batch-errors-tag">custom · batch</span>
        <span class="batch-errors-count">{{ messages().length }}</span>
      </div>
      <ul class="batch-errors-list">
        @for (message of messages(); track $index) {
          <li class="batch-errors-item" [id]="errorIds()[$index]">{{ message }}</li>
        }
      </ul>
    </div>
  `,
})
export class DemoBatchErrorComponent implements NgxErrorComponentBatchContract {
  readonly errorId = input.required<string>();
  readonly errorIds = input.required<readonly string[]>();
  readonly messages = input.required<readonly string[]>();
}
