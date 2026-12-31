import {
  DestroyRef,
  Directive,
  ElementRef,
  Renderer2,
  ViewContainerRef,
  afterEveryRender,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { FORM_FIELD } from '@angular/forms/signals';
import {
  ErrorResolverService,
  FieldLike,
  FieldStateLike,
  NgxErrorControlError,
  NgxErrorDomController,
  NgxErrorFormDirective,
  findFocusableElement,
  injectErrorStackConfig,
  isFocusedWithin,
  isPassiveGroupControl,
  resolveGroupOwner,
  shouldDisplayError,
  toFieldState,
} from 'ngx-error-stack/core';

/**
 * Zero-HTML error directive: injects the error node right after the host control
 * and wires `aria-invalid` + `aria-describedby` automatically.
 *
 * ```html
 * <input [formField]="loginForm.email" ngxErrorControl />
 * <input [ngxErrorControl]="loginForm.email" />
 * ```
 */
@Directive({
  selector: '[ngxErrorControl]',
  standalone: true,
  exportAs: 'ngxErrorControl',
})
export class NgxErrorControlDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly config = injectErrorStackConfig();
  private readonly resolver = inject(ErrorResolverService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formDirective = inject(NgxErrorFormDirective, { optional: true });
  private readonly formField = inject(FORM_FIELD, { optional: true });

  /**
   * Explicit field (`loginForm.email` or `loginForm.email()`).
   * When omitted, the field is read from the `[formField]` binding on the same element.
   */
  readonly field = input<FieldLike | '' | undefined>(undefined, { alias: 'ngxErrorControl' });

  /** Optional submit flag; falls back to the ancestor `ngxErrorForm` directive. */
  readonly submitted = input<boolean | undefined>(undefined);

  /**
   * For native radios/checkboxes inside a group container (`fieldset`,
   * `[role="radiogroup"]`, `[role="group"]`) the group owns the ARIA and the
   * error node; other controls in the same group stay passive.
   */
  private readonly groupOwner = resolveGroupOwner(this.host.nativeElement);
  private readonly passiveGroupControl = isPassiveGroupControl(this.host.nativeElement);

  private readonly dom: NgxErrorDomController | null = null;

  private get target(): HTMLElement {
    return this.groupOwner ?? this.host.nativeElement;
  }

  private readonly state = computed<FieldStateLike | null>(() => {
    const explicit = this.field();
    if (explicit && typeof explicit !== 'string') {
      return toFieldState(explicit);
    }
    return this.readFormFieldState();
  });

  /**
   * Signal Forms throws NG0950 when `FormField.state()` is read before the
   * `[formField]` input has received its value — which happens when a binding
   * that reads form state (e.g. an error summary above the fields) evaluates
   * first, including during SSR prerender. Until the input is available there
   * is no field state and therefore no errors to show, so `null` is safe. The
   * read still registers the input as a dependency, so this computed re-runs
   * (and succeeds) as soon as the value arrives.
   */
  private readFormFieldState(): FieldStateLike | null {
    try {
      return this.formField?.state() ?? null;
    } catch {
      return null;
    }
  }

  private readonly isSubmitted = computed(
    () => this.submitted() ?? this.formDirective?.submitted() ?? false,
  );

  /** All visible errors for this control (independent of `errorDisplay`). */
  private readonly visibleErrors = computed<readonly NgxErrorControlError[]>(() => {
    const dom = this.dom;
    const state = this.state();
    if (!dom || !state) return [];
    if (!shouldDisplayError(state, this.config.showOn, this.isSubmitted())) return [];

    const errors = state.errors();
    if (!errors.length) return [];

    return this.resolver.resolveAll(errors).map((entry, index) => ({
      errorId: dom.errorIdForIndex(index),
      kind: entry.kind,
      message: entry.message,
    }));
  });

  private readonly errorTexts = computed<readonly string[]>(() => {
    const errors = this.visibleErrors();
    const displayed = this.config.errorDisplay === 'all' ? errors : errors.slice(0, 1);
    return displayed.map((error) => error.message);
  });

  constructor() {
    if (this.passiveGroupControl) {
      // Another control in the same group already renders the errors and
      // wires the group ARIA.
      return;
    }

    const target = this.target;
    this.dom = new NgxErrorDomController(
      target,
      this.renderer,
      this.config.defaultErrorClass,
      undefined,
      this.config.errorComponent
        ? {
            viewContainerRef: this.viewContainerRef,
            component: this.config.errorComponent,
          }
        : undefined,
      this.config.errorDisplay === 'all' ? 'container' : 'per-error',
    );

    if (this.formDirective) {
      const unregister = this.formDirective.registerControl({
        element: target,
        isInvalid: () => this.state()?.invalid() ?? false,
        focus: () => this.focusHost(),
        getVisibleErrors: () => this.visibleErrors(),
      });
      this.destroyRef.onDestroy(unregister);
    }

    effect(() => this.dom?.render(this.errorTexts()));
    effect(() => this.dom?.applyAriaRequired(this.state()?.required?.() ?? false));
    afterEveryRender(() => this.dom?.syncAria());

    this.destroyRef.onDestroy(() => this.dom?.destroy());
  }

  private focusHost(): void {
    const host = this.target;
    const formField = this.formField;

    if (formField && typeof formField.focus === 'function') {
      formField.focus();
      if (isFocusedWithin(host)) return;
    }

    host.focus({ preventScroll: true });
    if (isFocusedWithin(host)) return;

    findFocusableElement(host)?.focus({ preventScroll: true });
  }
}
