import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FormField, FormRoot, form, minLength, required, validate } from '@angular/forms/signals';
import {
  ErrorSummaryItem,
  NgxErrorComponentType,
  NgxErrorFormDirective,
  provideErrorStack,
} from 'ngx-error-stack/core';
import { NgxErrorControlDirective } from './directives/error-control.directive';

async function submit(fixture: ComponentFixture<unknown>): Promise<Event> {
  const formElement: HTMLFormElement = fixture.nativeElement.querySelector('form');
  const event = new Event('submit', { bubbles: true, cancelable: true });
  formElement.dispatchEvent(event);
  await fixture.whenStable();
  await Promise.resolve();
  return event;
}

function formDirective(fixture: ComponentFixture<unknown>): NgxErrorFormDirective {
  return fixture.debugElement
    .query(By.directive(NgxErrorFormDirective))
    .injector.get(NgxErrorFormDirective);
}

function alerts(fixture: ComponentFixture<unknown>): HTMLElement[] {
  return Array.from(fixture.nativeElement.querySelectorAll('span[role="alert"]')) as HTMLElement[];
}

// ---------------------------------------------------------------------------
// Hosts
// ---------------------------------------------------------------------------

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="loginForm" ngxErrorForm #errForm="ngxErrorForm">
      <label for="email">Email</label>
      <input id="email" [formField]="loginForm.email" ngxErrorControl />
      <button type="submit">Submit</button>
    </form>
  `,
})
class SingleFieldHostComponent {
  readonly model = signal({ email: '' });
  readonly errForm = viewChild.required(NgxErrorFormDirective);
  readonly loginForm = form(
    this.model,
    (path) => {
      required(path.email);
    },
    { submission: { action: async () => undefined } },
  );
}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="profileForm" ngxErrorForm>
      <label for="email">Email</label>
      <input id="email" [formField]="profileForm.email" ngxErrorControl />
      <button type="submit">Submit</button>
    </form>
  `,
})
class ThreeErrorsHostComponent {
  readonly model = signal({ email: 'abc' });
  readonly profileForm = form(this.model, (path) => {
    minLength(path.email, 8);
    validate(path.email, ({ value }) =>
      !/\d/.test(value()) ? { kind: 'noDigit' } : undefined,
    );
    validate(path.email, ({ value }) =>
      /[A-Z]/.test(value()) ? undefined : { kind: 'noUpper' },
    );
  });
}

@Component({
  selector: 'test-no-inputs-error',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Deliberately does NOT implement NgxErrorComponentContract: no message/errorId inputs.
  template: `<span class="broken">!</span>`,
})
class NoInputsErrorComponent {}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective, NoInputsErrorComponent],
  template: `
    <form [formRoot]="loginForm" ngxErrorForm>
      <input id="email" [formField]="loginForm.email" ngxErrorControl />
    </form>
  `,
})
class BrokenCustomComponentHostComponent {
  readonly model = signal({ email: '' });
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  // Error summary BEFORE the fields: the classic "summary on top" layout that
  // used to trigger NG0950 while the [formField] input was still unset.
  template: `
    <form [formRoot]="loginForm" ngxErrorForm #errForm="ngxErrorForm">
      @if (errForm.hasErrors()) {
        <p id="summary">Fix {{ errForm.visibleErrors().length }} errors</p>
      }
      <label for="email">Email</label>
      <input id="email" [formField]="loginForm.email" ngxErrorControl />
      <button type="submit">Submit</button>
    </form>
  `,
})
class SummaryBeforeFieldsHostComponent {
  readonly model = signal({ email: '' });
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form ngxErrorForm>
      <fieldset id="plan-group">
        <legend>Plan</legend>
        <label><input type="radio" value="a" [formField]="profileForm.plan" ngxErrorControl />A</label>
        <label><input type="radio" value="b" [formField]="profileForm.plan" ngxErrorControl />B</label>
        <label><input type="radio" value="c" [formField]="profileForm.plan" ngxErrorControl />C</label>
      </fieldset>
    </form>
  `,
})
class RadioFieldsetHostComponent {
  readonly model = signal({ plan: '' });
  readonly profileForm = form(this.model, (path) => {
    required(path.plan);
  });
}

@Component({
  imports: [FormField, NgxErrorControlDirective],
  // Radios with NO fieldset / role=radiogroup ancestor.
  template: `
    <div>
      <label><input type="radio" value="a" [formField]="profileForm.plan" ngxErrorControl />A</label>
      <label><input type="radio" value="b" [formField]="profileForm.plan" ngxErrorControl />B</label>
    </div>
  `,
})
class RadioNoGroupHostComponent {
  readonly model = signal({ plan: '' });
  readonly profileForm = form(this.model, (path) => {
    required(path.plan);
  });
}

@Component({
  imports: [FormField, NgxErrorControlDirective],
  // ngxErrorControl WITHOUT any ancestor ngxErrorForm.
  template: `
    <label for="email">Email</label>
    <input id="email" [formField]="loginForm.email" ngxErrorControl />
  `,
})
class NoFormDirectiveHostComponent {
  readonly model = signal({ email: '' });
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="treeA" ngxErrorForm #a="ngxErrorForm">
      <label for="a-email">A email</label>
      <input id="a-email" [formField]="treeA.email" ngxErrorControl />
    </form>
    <form [formRoot]="treeB" ngxErrorForm #b="ngxErrorForm">
      <label for="b-email">B email</label>
      <input id="b-email" [formField]="treeB.email" ngxErrorControl />
    </form>
  `,
})
class TwoFormsHostComponent {
  readonly modelA = signal({ email: '' });
  readonly modelB = signal({ email: '' });
  readonly formA = viewChild.required('a', { read: NgxErrorFormDirective });
  readonly formB = viewChild.required('b', { read: NgxErrorFormDirective });
  readonly treeA = form(
    this.modelA,
    (path) => {
      required(path.email);
    },
    { submission: { action: async () => undefined } },
  );
  readonly treeB = form(
    this.modelB,
    (path) => {
      required(path.email);
    },
    { submission: { action: async () => undefined } },
  );
}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="loginForm" ngxErrorForm>
      @if (show()) {
        <label for="email">Email</label>
        <input id="email" [formField]="loginForm.email" ngxErrorControl />
      }
    </form>
  `,
})
class ToggleFieldHostComponent {
  readonly show = signal(true);
  readonly model = signal({ email: '' });
  readonly errForm = viewChild.required(NgxErrorFormDirective);
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  // Control with NO id and NO label at all -> controlId must be null.
  template: `
    <form [formRoot]="loginForm" ngxErrorForm>
      <input [formField]="loginForm.email" ngxErrorControl />
    </form>
  `,
})
class NoIdNoLabelHostComponent {
  readonly model = signal({ email: '' });
  readonly errForm = viewChild.required(NgxErrorFormDirective);
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

const MANY_KEYS = Array.from({ length: 30 }, (_, i) => `f${i}`);

@Component({
  imports: [FormField, NgxErrorControlDirective],
  template: `
    @for (key of keys; track key) {
      <input [id]="key" [formField]="$any(byKey(key))" ngxErrorControl />
    }
  `,
})
class ManyFieldsHostComponent {
  readonly keys = MANY_KEYS;
  readonly model = signal(Object.fromEntries(MANY_KEYS.map((key) => [key, ''])) as Record<string, string>);
  readonly manyForm = form(this.model, (path) => {
    for (const key of MANY_KEYS) {
      required((path as unknown as Record<string, never>)[key]);
    }
  });

  byKey(key: string): unknown {
    return (this.manyForm as unknown as Record<string, unknown>)[key];
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('QA edge cases', () => {
  let scrollIntoView: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView'];
  });

  afterEach(() => {
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  describe('1. config extremes via provideErrorStack', () => {
    it('provideErrorStack({}) falls back to sane defaults', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack({})] });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      fixture.componentInstance.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const error = alerts(fixture)[0];
      expect(error?.textContent).toBe('This field is required');
      expect(error?.classList.contains('ngx-error-message')).toBe(true);
    });

    it('showOn: immediate shows errors without any interaction', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack({ showOn: 'immediate' })] });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      fixture.detectChanges();

      expect(alerts(fixture)).toHaveLength(1);
      expect(fixture.nativeElement.querySelector('#email').getAttribute('aria-invalid')).toBe('true');
    });

    it('showOn: submit hides errors until the form is submitted', async () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ showOn: 'submit', focusFirstInvalidOnSubmit: false })],
      });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      fixture.detectChanges();

      fixture.componentInstance.loginForm.email().markAsTouched();
      fixture.detectChanges();
      expect(alerts(fixture)).toHaveLength(0);

      await submit(fixture);
      expect(alerts(fixture)).toHaveLength(1);
    });

    it('defaultErrorClass: "" renders an error node with no classes', () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ defaultErrorClass: '' })],
      });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      fixture.componentInstance.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const error = alerts(fixture)[0];
      expect(error).toBeDefined();
      expect(error.classList.length).toBe(0);
    });

    it('defaultErrorClass: "a b c" applies all classes', () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ defaultErrorClass: 'a b c' })],
      });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      fixture.componentInstance.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const error = alerts(fixture)[0];
      expect(['a', 'b', 'c'].every((c) => error.classList.contains(c))).toBe(true);
    });

    it('submitAnnouncement returning "" leaves the live region empty without crashing', async () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ submitAnnouncement: () => '', focusFirstInvalidOnSubmit: false })],
      });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      fixture.detectChanges();

      await submit(fixture);
      const region = fixture.nativeElement.querySelector('form [role="status"]');
      expect(region).not.toBeNull();
      expect(region.textContent).toBe('');
    });

    it('messages: {} + unknown kinds fall back to the safe "Invalid field (kind)" message', () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ messages: {}, errorDisplay: 'all' })],
      });
      const fixture = TestBed.createComponent(ThreeErrorsHostComponent);
      fixture.componentInstance.profileForm.email().markAsTouched();
      fixture.detectChanges();

      const container = alerts(fixture)[0];
      expect(alerts(fixture)).toHaveLength(1);
      const texts = Array.from(container.children).map((child) => child.textContent);
      expect(texts).toEqual([
        'Minimum length is 8 characters',
        'Invalid field (noDigit)',
        'Invalid field (noUpper)',
      ]);
    });

    it('messages with only unknown kind keys do not affect known kinds', () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ messages: { totallyUnknownKind: () => 'never used' } })],
      });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      fixture.componentInstance.loginForm.email().markAsTouched();
      fixture.detectChanges();

      expect(alerts(fixture)[0].textContent).toBe('This field is required');
    });
  });

  describe('2. errorDisplay: all with 3 simultaneous errors', () => {
    function setup(): ComponentFixture<ThreeErrorsHostComponent> {
      TestBed.configureTestingModule({ providers: [provideErrorStack({ errorDisplay: 'all' })] });
      const fixture = TestBed.createComponent(ThreeErrorsHostComponent);
      fixture.componentInstance.profileForm.email().markAsTouched();
      fixture.detectChanges();
      return fixture;
    }

    it('renders one container node with 3 children and a single describedby id', () => {
      const fixture = setup();
      const containers = alerts(fixture);

      expect(containers).toHaveLength(1);
      expect(containers[0].children).toHaveLength(3);
      expect(fixture.nativeElement.querySelector('#email').getAttribute('aria-describedby')).toBe(
        containers[0].id,
      );
    });

    it('exposes 3 distinct errorIds through visibleErrors()', () => {
      const fixture = setup();
      const items = formDirective(fixture).visibleErrors();
      const containerId = alerts(fixture)[0].id;

      expect(items.map((item) => item.kind)).toEqual(['minLength', 'noDigit', 'noUpper']);

      expect(items).toHaveLength(3);
      const ids = items.map((item) => item.errorId);
      expect(new Set(ids).size).toBe(3);
      // First error id is the container id; the others are its deterministic 1-based suffixed ids.
      expect(ids[0]).toBe(containerId);
    });
  });

  describe('3. custom error component that declares no inputs (contract violated)', () => {
    // Regressed in QA: a custom errorComponent without the required
    // `message`/`errorId` inputs used to throw NG0303 out of change detection
    // and leave an orphan node in the DOM. The controller now validates the
    // declared inputs via reflectComponentType() and degrades to the default
    // `<span role="alert">` nodes with a console.warn.
    it('falls back to the default error span with a console.warn instead of crashing', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            errorComponent: NoInputsErrorComponent as unknown as NgxErrorComponentType,
          }),
        ],
      });
      const fixture = TestBed.createComponent(BrokenCustomComponentHostComponent);
      fixture.detectChanges();

      let renderError: unknown = null;
      try {
        fixture.componentInstance.loginForm.email().markAsTouched();
        fixture.detectChanges();
      } catch (error) {
        renderError = error;
      }

      expect(renderError).toBeNull();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('does not declare the required inputs'));
      warn.mockRestore();

      // The default error node takes over: visible, with message and ARIA.
      const alert = fixture.nativeElement.querySelector('span[role="alert"]');
      expect(alert).not.toBeNull();
      expect(alert.getAttribute('id')).toMatch(/^ngx-error-\d+$/);
      expect(alert.textContent).toContain('This field is required');
      // No orphan instance of the contract-violating component was created.
      expect(fixture.nativeElement.querySelector('test-no-inputs-error')).toBeNull();
    });
  });

  describe('3b. summary binding placed before the fields (NG0950 regression)', () => {
    // Regressed in QA on Angular 22: a binding reading hasErrors() /
    // visibleErrors() BEFORE the fields evaluated FormField.state() while the
    // [formField] input was still unset, throwing NG0950 in CSR and silently
    // prerendering empty HTML in SSR. The directive now falls back to null
    // until the input is ready (and re-runs once it arrives).
    it('renders the error node and the summary without throwing', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack({ showOn: 'immediate' })] });
      const fixture = TestBed.createComponent(SummaryBeforeFieldsHostComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(alerts(fixture)).toHaveLength(1);
      expect(alerts(fixture)[0].textContent).toContain('This field is required');

      const summary = fixture.nativeElement.querySelector('#summary');
      expect(summary?.textContent).toContain('1');
    });
  });

  describe('4. radio groups', () => {
    it('fieldset group with 3 radios: exactly one error node, ARIA on the group only', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack({ showOn: 'immediate' })] });
      const fixture = TestBed.createComponent(RadioFieldsetHostComponent);
      fixture.detectChanges();

      const group = fixture.nativeElement.querySelector('#plan-group');
      const radios = Array.from(
        fixture.nativeElement.querySelectorAll('input[type="radio"]'),
      ) as HTMLInputElement[];

      expect(alerts(fixture)).toHaveLength(1);
      expect(group.getAttribute('aria-describedby')).toBe(alerts(fixture)[0].id);
      expect(group.getAttribute('aria-invalid')).toBe('true');
      expect(radios.every((r) => !r.hasAttribute('aria-invalid'))).toBe(true);
      expect(radios.every((r) => !r.hasAttribute('aria-describedby'))).toBe(true);

      const errors = formDirective(fixture).visibleErrors();
      expect(errors).toHaveLength(1);
    });

    it('radios WITHOUT fieldset/role group: captures actual per-radio behavior without crashing', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack({ showOn: 'immediate' })] });
      const fixture = TestBed.createComponent(RadioNoGroupHostComponent);
      fixture.detectChanges();

      const radios = Array.from(
        fixture.nativeElement.querySelectorAll('input[type="radio"]'),
      ) as HTMLInputElement[];
      const nodes = alerts(fixture);

      // No group container -> every radio becomes its own owner and repeats the
      // field-level error. No crash, ids unique, no duplicates of the same id.
      const ids = nodes.map((n) => n.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(radios.every((r) => r.hasAttribute('aria-describedby'))).toBe(true);
      // Documented requirement: a group container is needed to deduplicate.
      expect(nodes.length).toBe(radios.length);
    });
  });

  describe('5. ngxErrorControl without ancestor ngxErrorForm', () => {
    it('shows errors per showOn without throwing (no submit tracking)', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(NoFormDirectiveHostComponent);
      expect(() => fixture.detectChanges()).not.toThrow();

      expect(alerts(fixture)).toHaveLength(0);
      fixture.componentInstance.loginForm.email().markAsTouched();
      fixture.detectChanges();

      expect(alerts(fixture)).toHaveLength(1);
      expect(fixture.nativeElement.querySelector('#email').getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('6. two ngxErrorForm forms in one component', () => {
    it('keeps submit state and visibleErrors fully isolated', async () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ focusFirstInvalidOnSubmit: false })],
      });
      const fixture = TestBed.createComponent(TwoFormsHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();

      const a = host.formA();
      const b = host.formB();
      expect(a.submitted()).toBe(false);
      expect(b.submitted()).toBe(false);

      // Only mark form A's field as touched: only A can show errors.
      host.treeA.email().markAsTouched();
      fixture.detectChanges();
      expect(a.visibleErrors()).toHaveLength(1);
      expect(b.visibleErrors()).toHaveLength(0);

      await submit(fixture);
      expect(a.submitted()).toBe(true);
      expect(b.submitted()).toBe(false);

      a.resetSubmission();
      expect(a.submitted()).toBe(false);
      expect(b.submitted()).toBe(false);
    });
  });

  describe('7. control removed mid-flight with a visible error', () => {
    it('destroys cleanly, empties visibleErrors and leaves no orphan nodes', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(ToggleFieldHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();

      host.loginForm.email().markAsTouched();
      fixture.detectChanges();
      expect(host.errForm().visibleErrors()).toHaveLength(1);
      expect(alerts(fixture)).toHaveLength(1);

      host.show.set(false);
      expect(() => fixture.detectChanges()).not.toThrow();

      expect(alerts(fixture)).toHaveLength(0);
      expect(host.errForm().visibleErrors()).toEqual([]);
      expect(fixture.nativeElement.querySelector('input')).toBeNull();
    });

    it('re-created field gets a fresh unique id after toggling back on', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(ToggleFieldHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();
      const firstId = alerts(fixture)[0].id;

      host.show.set(false);
      fixture.detectChanges();
      host.show.set(true);
      fixture.detectChanges();

      const secondId = alerts(fixture)[0].id;
      expect(secondId).not.toBe(firstId);
      expect(new Set([firstId, secondId]).size).toBe(2);
    });
  });

  describe('8. resetSubmission() abuse', () => {
    it('called twice: no throw, state stays clean', async () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ focusFirstInvalidOnSubmit: false })],
      });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      const directive = fixture.componentInstance.errForm;
      fixture.detectChanges();

      await submit(fixture);
      expect(directive().submitted()).toBe(true);

      expect(() => directive().resetSubmission()).not.toThrow();
      expect(() => directive().resetSubmission()).not.toThrow();
      expect(directive().submitted()).toBe(false);
    });

    it('called without any submit: no throw', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      const directive = fixture.componentInstance.errForm;
      fixture.detectChanges();

      expect(() => directive().resetSubmission()).not.toThrow();
      expect(directive().submitted()).toBe(false);
    });
  });

  describe('9. ErrorSummaryItem.focus() with null controlId', () => {
    it('does not throw when the control has no id and no label', () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ focusFirstInvalidOnSubmit: false })],
      });
      const fixture = TestBed.createComponent(NoIdNoLabelHostComponent);
      fixture.detectChanges();
      fixture.componentInstance.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const items = fixture.componentInstance.errForm().visibleErrors();
      expect(items).toHaveLength(1);
      const item: ErrorSummaryItem = items[0];
      expect(item.controlId).toBeNull();
      expect(item.label).toBeNull();

      expect(() => item.focus()).not.toThrow();
      // Falls back to focusing the host input itself.
      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('input'));
    });
  });

  describe('10. message formatter that throws', () => {
    it('degrades to the safe fallback instead of crashing', () => {
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            messages: {
              required: () => {
                throw new Error('boom');
              },
            },
          }),
        ],
      });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      expect(() => {
        fixture.componentInstance.loginForm.email().markAsTouched();
        fixture.detectChanges();
      }).not.toThrow();

      expect(alerts(fixture)[0].textContent).toBe('Invalid field (required)');
      expect(fixture.nativeElement.querySelector('#email').getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('11. rapid state churn', () => {
    it('survives 200 invalid/valid toggles without throwing and keeps ids consistent', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack({ showOn: 'immediate' })] });
      const fixture = TestBed.createComponent(SingleFieldHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();

      const seenIds = new Set<string>();
      for (let i = 0; i < 200; i++) {
        host.model.set({ email: i % 2 === 0 ? '' : `valid-${i}@example.com` });
        fixture.detectChanges();
        const ids = alerts(fixture).map((n) => n.id);
        ids.forEach((id) => seenIds.add(id));
        expect(new Set(ids).size).toBe(ids.length);
        const input = fixture.nativeElement.querySelector('#email');
        expect(input.getAttribute('aria-invalid')).toBe(i % 2 === 0 ? 'true' : null);
      }

      // Only ever one id per controller instance across the whole churn.
      expect(seenIds.size).toBe(1);
    });
  });

  describe('12. id uniqueness across many fields', () => {
    it('30 invalid fields get 30 distinct, stable ids across re-renders', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack({ showOn: 'immediate' })] });
      const fixture = TestBed.createComponent(ManyFieldsHostComponent);
      fixture.detectChanges();

      const renderedIds = () =>
        (
          Array.from(fixture.nativeElement.querySelectorAll('span[role="alert"]')) as HTMLElement[]
        ).map((n) => n.id);

      const firstPass = renderedIds();
      expect(firstPass).toHaveLength(30);
      expect(new Set(firstPass).size).toBe(30);

      // Force several extra change-detection rounds: ids must be identical.
      fixture.detectChanges();
      fixture.detectChanges();
      expect(renderedIds()).toEqual(firstPass);
    });
  });
});
