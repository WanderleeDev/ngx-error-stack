import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgxErrorComponentBatchContract } from 'ngx-error-stack';

/**
 * Custom error component in batch mode: declares the `messages` input, so the
 * library injects ONE instance with every visible error. The component owns the
 * live region markup (`role="alert"` + `[id]="errorId()"`).
 */
@Component({
  selector: 'demo-batch-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="error-list" [id]="errorId()" role="alert">
      @for (message of messages(); track $index) {
        <li class="error-item" [id]="errorIds()[$index]">{{ message }}</li>
      }
    </ul>
  `,
})
export class DemoBatchErrorComponent implements NgxErrorComponentBatchContract {
  readonly errorId = input.required<string>();
  readonly errorIds = input.required<readonly string[]>();
  readonly messages = input.required<readonly string[]>();
}
