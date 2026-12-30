import { Directive, ElementRef, Renderer2, computed, inject, input, signal } from '@angular/core';
import { ErrorSummaryItem } from '../models/error-stack.models';
import { injectErrorStackConfig } from '../tokens/error-stack.token';
import { findFocusableElement, isFocusedWithin } from '../utils/focus.util';
import { resolveControlLabel } from '../utils/label.util';

const DEFAULT_SUBMIT_ANNOUNCEMENT = (errorCount: number): string =>
  errorCount === 1 ? 'The form has 1 error' : `The form has ${errorCount} errors`;

const VISUALLY_HIDDEN_STYLES: Readonly<Record<string, string>> = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: '0',
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  'white-space': 'nowrap',
  border: '0',
};

/** A currently visible error exposed by a registered control. */
export interface NgxErrorControlError {
  readonly errorId: string;
  readonly kind: string;
  readonly message: string;
}

/**
 * Minimal contract a control exposes to `ngxErrorForm` so the form can focus
 * the first invalid control in DOM order on submit and expose visible errors.
 */
export interface NgxErrorControlRef {
  readonly element: HTMLElement;
  isInvalid(): boolean;
  focus(): void;
  /** @internal */
  getVisibleErrors(): readonly NgxErrorControlError[];
}

/**
 * Tracks the submit state of a form and, on submit, moves focus (and scrolls)
 * to the first invalid control.
 *
 * ```html
 * <form [formRoot]="loginForm" ngxErrorForm #errForm="ngxErrorForm">
 *   ...
 * </form>
 * ```
 */
@Directive({
  selector: 'form[ngxErrorForm]',
  standalone: true,
  exportAs: 'ngxErrorForm',
  host: {
    '(submit)': 'onSubmit($event)',
    '(reset)': 'onReset()',
  },
})
export class NgxErrorFormDirective {
  private readonly host = inject<ElementRef<HTMLFormElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly config = injectErrorStackConfig();
  private readonly controls = signal<readonly NgxErrorControlRef[]>([]);

  /**
   * Hidden polite live region that announces how many errors are visible
   * after a submit. Created up front (empty) so screen readers announce the
   * text change; disabled with `submitAnnouncement: false`.
   */
  private readonly liveRegion: HTMLElement | null;

  /** Whether the form has been submitted since the last `resetSubmission()`. */
  readonly submitted = signal(false);

  /**
   * All currently visible errors in DOM order, preserving the error order
   * returned by Signal Forms for each field.
   * Use it to build your own error summary or custom UI; `errorDisplay`
   * only controls the inline rendering, not this list.
   */
  readonly visibleErrors = computed<readonly ErrorSummaryItem[]>(() => {
    this.submitted();
    const controls = [...this.controls()].sort(compareByDomOrder);
    const items: ErrorSummaryItem[] = [];

    for (const control of controls) {
      const errors = control.getVisibleErrors();
      if (!errors.length) continue;

      const label = resolveControlLabel(control.element);
      const controlId = control.element.id || null;

      for (const error of errors) {
        items.push({
          errorId: error.errorId,
          controlId,
          kind: error.kind,
          message: error.message,
          label,
          focus: () => control.focus(),
        });
      }
    }

    return items;
  });

  /** Whether there is at least one currently visible error (same criteria as `visibleErrors()`). */
  readonly hasErrors = computed(() => this.visibleErrors().length > 0);

  /**
   * Prevents the browser's native form submission (page reload) on submit.
   * Works alongside `[formRoot]` (which also calls `preventDefault()`) and on
   * plain `<form ngxErrorForm>` elements. Set it to `false` to keep the native
   * submit behavior.
   */
  readonly preventDefault = input(true);

  constructor() {
    if (this.config.submitAnnouncement === false) {
      this.liveRegion = null;
      return;
    }
    const region = this.renderer.createElement('div') as HTMLElement;
    this.renderer.setAttribute(region, 'role', 'status');
    this.renderer.setAttribute(region, 'aria-live', 'polite');
    this.renderer.setAttribute(region, 'aria-atomic', 'true');
    for (const [property, value] of Object.entries(VISUALLY_HIDDEN_STYLES)) {
      this.renderer.setStyle(region, property, value);
    }
    this.renderer.appendChild(this.host.nativeElement, region);
    this.liveRegion = region;
  }

  /**
   * Registers a control so submit can focus the first invalid one.
   * @internal
   */
  registerControl(control: NgxErrorControlRef): () => void {
    this.controls.update((controls) => [...controls, control]);
    return () => this.controls.update((controls) => controls.filter((item) => item !== control));
  }

  onSubmit(event?: Event): void {
    if (this.preventDefault()) {
      event?.preventDefault();
    }

    this.submitted.set(true);

    queueMicrotask(() => {
      if (this.config.focusFirstInvalidOnSubmit) {
        this.focusFirstInvalid();
      }
      this.announceSubmitErrors();
    });
  }

  /** Clears the submitted state. Called automatically on the native `reset` event. */
  resetSubmission(): void {
    this.submitted.set(false);
    if (this.liveRegion) {
      this.renderer.setProperty(this.liveRegion, 'textContent', '');
    }
  }

  private announceSubmitErrors(): void {
    const region = this.liveRegion;
    if (!region) return;

    const errorCount = this.visibleErrors().length;
    const announcement = this.config.submitAnnouncement;
    const message =
      errorCount === 0
        ? ''
        : typeof announcement === 'function'
          ? announcement(errorCount)
          : DEFAULT_SUBMIT_ANNOUNCEMENT(errorCount);
    this.renderer.setProperty(region, 'textContent', message);
  }

  /** @internal */
  onReset(): void {
    this.resetSubmission();
  }

  private focusFirstInvalid(): void {
    const registered = [...this.controls()]
      .filter((control) => control.isInvalid())
      .sort(compareByDomOrder);

    for (const control of registered) {
      if (this.tryFocusControl(control)) {
        this.scrollTo(control.element);
        return;
      }
    }

    // Fallback for controls that are not managed by ngxErrorControl.
    const fallbackCandidates = Array.from(
      this.host.nativeElement.querySelectorAll<HTMLElement>(
        '[aria-invalid="true"], .ng-invalid',
      ),
    );

    for (const candidate of fallbackCandidates) {
      const target = findFocusableElement(candidate);
      if (!target) continue;

      target.focus({ preventScroll: true });
      if (isFocusedWithin(target)) {
        this.scrollTo(target);
        return;
      }
    }
  }

  private tryFocusControl(control: NgxErrorControlRef): boolean {
    try {
      control.focus();
    } catch {
      // Fall through to the focusable-descendant lookup below.
    }
    if (isFocusedWithin(control.element)) return true;

    const fallback = findFocusableElement(control.element);
    if (!fallback) return false;

    fallback.focus({ preventScroll: true });
    return isFocusedWithin(control.element);
  }

  private scrollTo(element: HTMLElement): void {
    // `behavior: 'auto'` defers to the CSS `scroll-behavior` of the scrolling
    // box, so applications decide the animation (and reduced-motion handling)
    // from their stylesheet.
    element.scrollIntoView?.({ behavior: 'auto', block: 'center' });
  }
}

function compareByDomOrder(a: NgxErrorControlRef, b: NgxErrorControlRef): number {
  if (a.element === b.element) return 0;
  return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}
