import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, FormRoot, email, form, minLength, required, validate } from '@angular/forms/signals';
import {
  NgxErrorComponentBatchContract,
  NgxErrorComponentContract,
  NgxErrorFormDirective,
  provideErrorStack,
} from 'ngx-error-stack/core';
import { By } from '@angular/platform-browser';
import { NgxErrorControlDirective } from './error-control.directive';

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="loginForm" ngxErrorForm>
      <input id="email" [formField]="loginForm.email" ngxErrorControl />
      <button type="submit">Submit</button>
    </form>
  `,
})
class AutoHostComponent {
  readonly model = signal({ email: '' });
  readonly loginForm = form(
    this.model,
    (path) => {
      required(path.email, { message: 'Email is required' });
    },
    { submission: { action: async () => undefined } },
  );
}

@Component({
  imports: [FormField, NgxErrorControlDirective],
  template: `
    <input
      id="email"
      aria-describedby="hint email-help"
      aria-invalid="false"
      [formField]="loginForm.email"
      ngxErrorControl
    />
  `,
})
class ExistingAriaHostComponent {
  readonly model = signal({ email: '' });
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [FormField, NgxErrorControlDirective],
  template: `
    <input
      id="email"
      [attr.aria-describedby]="hintId()"
      [formField]="loginForm.email"
      ngxErrorControl
    />
  `,
})
class DynamicAriaHostComponent {
  readonly hintId = signal('hint-1');
  readonly model = signal({ email: '' });
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [NgxErrorControlDirective],
  template: ` <input id="email" [ngxErrorControl]="loginForm.email" [submitted]="submitted()" /> `,
})
class ExplicitFieldHostComponent {
  readonly submitted = signal(false);
  readonly model = signal({ email: '' });
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [FormField, NgxErrorControlDirective],
  template: `
    @if (show()) {
      <div class="wrapper">
        <input id="email" [formField]="loginForm.email" ngxErrorControl />
      </div>
    }
  `,
})
class ConditionalHostComponent {
  readonly show = signal(true);
  readonly model = signal({ email: '' });
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [FormField, NgxErrorControlDirective],
  template: `
    <input
      id="email"
      [attr.aria-required]="requiredAria()"
      data-original="false"
      [formField]="loginForm.email"
      ngxErrorControl
    />
  `,
})
class RequiredAriaHostComponent {
  readonly requiredAria = signal<string | null>('false');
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
        <label>
          <input type="radio" value="basic" [formField]="profileForm.plan" ngxErrorControl />
          Básico
        </label>
        <label>
          <input type="radio" value="pro" [formField]="profileForm.plan" ngxErrorControl />
          Pro
        </label>
      </fieldset>
    </form>
  `,
})
class RadioGroupHostComponent {
  readonly model = signal({ plan: '' });
  readonly profileForm = form(this.model, (path) => {
    required(path.plan, { message: 'Elige un plan' });
  });
}

let customErrorInstances = 0;

@Component({
  selector: 'test-bubble-error',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="bubble" [id]="errorId()" role="alert">{{ message() }}</p>`,
})
class TestBubbleErrorComponent implements NgxErrorComponentContract {
  readonly message = input.required<string>();
  readonly errorId = input.required<string>();

  constructor() {
    customErrorInstances++;
    inject(DestroyRef).onDestroy(() => customErrorInstances--);
  }
}

let batchErrorInstances = 0;

@Component({
  selector: 'test-batch-errors',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="error-list" [id]="errorId()" role="alert">
      @for (message of messages(); track $index) {
        <li [id]="errorIds()[$index]">{{ message }}</li>
      }
    </ul>
  `,
})
class TestBatchErrorComponent implements NgxErrorComponentBatchContract {
  readonly errorId = input.required<string>();
  readonly errorIds = input.required<readonly string[]>();
  readonly messages = input.required<readonly string[]>();

  constructor() {
    batchErrorInstances++;
    inject(DestroyRef).onDestroy(() => batchErrorInstances--);
  }
}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="loginForm" ngxErrorForm>
      <input
        id="email"
        aria-describedby="hint"
        aria-invalid="false"
        [formField]="loginForm.email"
        ngxErrorControl
      />
      <input id="password" [formField]="loginForm.password" ngxErrorControl />
    </form>
  `,
})
class CustomErrorHostComponent {
  readonly model = signal({ email: '', password: '' });
  readonly loginForm = form(
    this.model,
    (path) => {
      required(path.email, { message: 'Email is required' });
      email(path.email, { message: 'Invalid email' });
      required(path.password, { message: 'Password is required' });
    },
    { submission: { action: async () => undefined } },
  );
}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="profileForm" ngxErrorForm>
      <label for="password">Password</label>
      <input id="password" [formField]="profileForm.password" ngxErrorControl />
    </form>
  `,
})
class MultiErrorHostComponent {
  readonly model = signal({ password: 'abc' });
  readonly profileForm = form(this.model, (path) => {
    minLength(path.password, 8);
    validate(path.password, ({ value }) =>
      value().length > 0 && !/\d/.test(value()) ? { kind: 'noDigit' } : undefined,
    );
  });
}

function inputElement(fixture: ComponentFixture<unknown>): HTMLInputElement {
  return fixture.nativeElement.querySelector('input');
}

function customErrors(fixture: ComponentFixture<unknown>): HTMLElement[] {
  return Array.from(fixture.nativeElement.querySelectorAll('test-bubble-error'));
}

function customErrorText(host: HTMLElement | undefined): HTMLElement | null {
  return host?.querySelector('[role="alert"]') ?? null;
}

function injectedError(fixture: ComponentFixture<unknown>): HTMLElement | null {
  return fixture.nativeElement.querySelector('span[role="alert"]');
}

describe('NgxErrorControlDirective', () => {
  describe('with automatic [formField] detection', () => {
    let fixture: ComponentFixture<AutoHostComponent>;
    let host: AutoHostComponent;

    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      fixture = TestBed.createComponent(AutoHostComponent);
      host = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('injects nothing while the field is pristine', () => {
      expect(injectedError(fixture)).toBeNull();
      expect(inputElement(fixture).hasAttribute('aria-invalid')).toBe(false);
      expect(inputElement(fixture).hasAttribute('aria-describedby')).toBe(false);
    });

    it('injects an accessible error node right after the input when touched', () => {
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const el = inputElement(fixture);
      const error = injectedError(fixture);
      expect(error).not.toBeNull();
      expect(el.nextElementSibling).toBe(error);
      expect(error?.textContent).toBe('Email is required');
      expect(error?.classList.contains('ngx-error-message')).toBe(true);
      expect(error?.getAttribute('aria-live')).toBeNull();
      expect(error?.id).toMatch(/^ngx-error-\d+$/);
    });

    it('wires aria-invalid and aria-describedby to the injected node', () => {
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const el = inputElement(fixture);
      const error = injectedError(fixture);
      expect(el.getAttribute('aria-invalid')).toBe('true');
      expect(el.getAttribute('aria-describedby')).toBe(error?.id);
    });

    it('shows the error after submitting the form without touching the field', async () => {
      const formElement: HTMLFormElement = fixture.nativeElement.querySelector('form');
      formElement.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(injectedError(fixture)?.textContent).toBe('Email is required');
      expect(inputElement(fixture).getAttribute('aria-invalid')).toBe('true');
    });

    it('removes the node and restores ARIA state when the value becomes valid', () => {
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();
      expect(injectedError(fixture)).not.toBeNull();

      host.model.set({ email: 'ada@example.com' });
      fixture.detectChanges();

      expect(injectedError(fixture)).toBeNull();
      expect(inputElement(fixture).hasAttribute('aria-invalid')).toBe(false);
      expect(inputElement(fixture).hasAttribute('aria-describedby')).toBe(false);
    });
  });

  describe('ARIA preservation', () => {
    let fixture: ComponentFixture<ExistingAriaHostComponent>;
    let host: ExistingAriaHostComponent;

    beforeEach(() => {
      TestBed.configureTestingModule({});
      fixture = TestBed.createComponent(ExistingAriaHostComponent);
      host = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('keeps existing aria-describedby tokens and restores them when hidden', () => {
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const error = injectedError(fixture);
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(`hint email-help ${error?.id}`);
      expect(inputElement(fixture).getAttribute('aria-invalid')).toBe('true');

      host.model.set({ email: 'ada@example.com' });
      fixture.detectChanges();

      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe('hint email-help');
      expect(inputElement(fixture).getAttribute('aria-invalid')).toBe('false');
    });
  });

  describe('dynamic ARIA bindings', () => {
    it('preserves application bindings while the error is visible and after it hides', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(DynamicAriaHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();

      host.loginForm.email().markAsTouched();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const error = injectedError(fixture);
      expect(error).not.toBeNull();
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(`hint-1 ${error?.id}`);

      host.hintId.set('hint-2');
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(`hint-2 ${error?.id}`);

      host.model.set({ email: 'ada@example.com' });
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(injectedError(fixture)).toBeNull();
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe('hint-2');
    });
  });

  describe('configuration', () => {
    it('applies custom defaultErrorClass values', () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ defaultErrorClass: 'text-red-500 text-sm' })],
      });
      const fixture = TestBed.createComponent(AutoHostComponent);
      fixture.componentInstance.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const error = injectedError(fixture);
      expect(error?.classList.contains('text-red-500')).toBe(true);
      expect(error?.classList.contains('text-sm')).toBe(true);
      expect(error?.classList.contains('ngx-error-message')).toBe(false);
    });

    it('accepts an explicit field binding without [formField]', () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ showOn: 'submit' })],
      });
      const fixture = TestBed.createComponent(ExplicitFieldHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();
      expect(injectedError(fixture)).toBeNull();

      host.submitted.set(true);
      fixture.detectChanges();

      expect(injectedError(fixture)?.textContent).toBe('This field is required');
      expect(inputElement(fixture).getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('with a custom error component', () => {
    let fixture: ComponentFixture<CustomErrorHostComponent>;
    let host: CustomErrorHostComponent;

    beforeEach(() => {
      customErrorInstances = 0;
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ errorComponent: TestBubbleErrorComponent })],
      });
      fixture = TestBed.createComponent(CustomErrorHostComponent);
      host = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('renders the custom component right after the input instead of the default span', () => {
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const inputEl = inputElement(fixture);
      const [customHost] = customErrors(fixture);
      const messageEl = customErrorText(customHost);

      expect(customHost).toBeDefined();
      expect(inputEl.nextElementSibling).toBe(customHost);
      expect(fixture.nativeElement.querySelector('span[role="alert"]')).toBeNull();
      expect(messageEl?.textContent).toBe('Email is required');
      expect(messageEl?.getAttribute('role')).toBe('alert');
      expect(messageEl?.getAttribute('aria-live')).toBeNull();
      expect(messageEl?.id).toMatch(/^ngx-error-\d+$/);
      expect(customHost.classList.contains('ngx-error-message')).toBe(false);
      expect(customErrorInstances).toBe(1);
    });

    it('keeps full ARIA wiring on the host control and restores it when hidden', () => {
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const inputEl = inputElement(fixture);
      const messageEl = customErrorText(customErrors(fixture)[0])!;

      expect(inputEl.getAttribute('aria-invalid')).toBe('true');
      expect(inputEl.getAttribute('aria-describedby')).toBe(`hint ${messageEl.id}`);

      host.model.set({ email: 'ada@example.com', password: '' });
      fixture.detectChanges();

      expect(customErrors(fixture)).toHaveLength(0);
      expect(customErrorInstances).toBe(0);
      expect(inputEl.getAttribute('aria-invalid')).toBe('false');
      expect(inputEl.getAttribute('aria-describedby')).toBe('hint');

      host.model.set({ email: '', password: '' });
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();

      const reShown = customErrorText(customErrors(fixture)[0])!;
      expect(reShown.textContent).toBe('Email is required');
      expect(inputEl.getAttribute('aria-invalid')).toBe('true');
      expect(inputEl.getAttribute('aria-describedby')).toBe(`hint ${reShown.id}`);
      expect(customErrorInstances).toBe(1);
    });

    it('updates the message in place when the validation error changes', () => {
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();
      const messageEl = customErrorText(customErrors(fixture)[0])!;
      expect(messageEl.textContent).toBe('Email is required');
      expect(customErrorInstances).toBe(1);

      host.model.set({ email: 'not-an-email', password: '' });
      fixture.detectChanges();

      const updated = customErrorText(customErrors(fixture)[0])!;
      expect(updated).toBe(messageEl);
      expect(updated.textContent).toBe('Invalid email');
      expect(customErrorInstances).toBe(1);
    });

    it('renders independent custom errors with unique ids per field', () => {
      host.loginForm.email().markAsTouched();
      host.loginForm.password().markAsTouched();
      fixture.detectChanges();

      const hosts = customErrors(fixture);
      expect(hosts).toHaveLength(2);
      const emailError = customErrorText(hosts[0])!;
      const passwordError = customErrorText(hosts[1])!;
      expect(emailError.textContent).toBe('Email is required');
      expect(passwordError.textContent).toBe('Password is required');
      expect(emailError.id).not.toBe(passwordError.id);
      expect(customErrorInstances).toBe(2);

      const [emailInput, passwordInput] = Array.from(
        fixture.nativeElement.querySelectorAll('input'),
      ) as HTMLInputElement[];
      expect(emailInput.getAttribute('aria-describedby')).toBe(`hint ${emailError.id}`);
      expect(passwordInput.getAttribute('aria-describedby')).toBe(passwordError.id);
    });

    it('destroys the custom component when the host control is destroyed', () => {
      const conditionalFixture = TestBed.createComponent(ConditionalHostComponent);
      conditionalFixture.componentInstance.loginForm.email().markAsTouched();
      conditionalFixture.detectChanges();
      expect(customErrors(conditionalFixture)).toHaveLength(1);
      expect(customErrorInstances).toBe(1);

      conditionalFixture.componentInstance.show.set(false);
      conditionalFixture.detectChanges();

      expect(customErrors(conditionalFixture)).toHaveLength(0);
      expect(customErrorInstances).toBe(0);
    });
  });

  describe('multi-error display and priority', () => {
    function setup(providers: Parameters<typeof provideErrorStack>[0] = {}): ComponentFixture<MultiErrorHostComponent> {
      TestBed.configureTestingModule({ providers: [provideErrorStack(providers)] });
      const fixture = TestBed.createComponent(MultiErrorHostComponent);
      fixture.componentInstance.profileForm.password().markAsTouched();
      fixture.detectChanges();
      return fixture;
    }

    function errorSpans(fixture: ComponentFixture<unknown>): HTMLElement[] {
      return Array.from(fixture.nativeElement.querySelectorAll('span[role="alert"]'));
    }

    it('shows only the first error by default', () => {
      const fixture = setup();
      const spans = errorSpans(fixture);

      expect(spans.map((span) => span.textContent)).toEqual([
        'Minimum length is 8 characters',
      ]);
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(spans[0].id);
    });

    it('shows every error with errorDisplay: all in a single container live region by default', () => {
      const fixture = setup({
        errorDisplay: 'all',
        messages: { noDigit: () => 'La contraseña debe incluir al menos un número' },
      });

      const containers = errorSpans(fixture);
      expect(containers).toHaveLength(1);

      const messages = Array.from(containers[0].children) as HTMLElement[];
      expect(messages.map((node) => node.textContent)).toEqual([
        'Minimum length is 8 characters',
        'La contraseña debe incluir al menos un número',
      ]);
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(containers[0].id);
    });

    it('renders one role=alert node per message with errorLiveRegion: per-error', () => {
      const fixture = setup({
        errorDisplay: 'all',
        errorLiveRegion: 'per-error',
        messages: { noDigit: () => 'La contraseña debe incluir al menos un número' },
      });
      const spans = errorSpans(fixture);
      const input = inputElement(fixture);

      expect(spans.map((span) => span.textContent)).toEqual([
        'Minimum length is 8 characters',
        'La contraseña debe incluir al menos un número',
      ]);
      expect(spans[0].id).not.toBe(spans[1].id);
      expect(input.getAttribute('aria-describedby')).toBe(`${spans[0].id} ${spans[1].id}`);
      expect(spans[0].nextElementSibling).toBe(spans[1]);
      expect(spans[1].nextElementSibling).toBeNull();
    });

    it('keeps the container in sync when one of several errors disappears', () => {
      const fixture = setup({
        errorDisplay: 'all',
        messages: { noDigit: () => 'No digit' },
      });
      const container = errorSpans(fixture)[0];
      expect(container.children).toHaveLength(2);

      fixture.componentInstance.model.set({ password: 'abcdefgh' });
      fixture.detectChanges();

      expect(errorSpans(fixture)).toHaveLength(1);
      expect(errorSpans(fixture)[0]).toBe(container);
      expect(container.children).toHaveLength(1);
      expect(container.children[0].textContent).toBe('No digit');
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(container.id);
    });

    it('renders one custom error component per message with errorDisplay: all', () => {
      customErrorInstances = 0;
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            errorDisplay: 'all',
            errorComponent: TestBubbleErrorComponent,
            messages: { noDigit: () => 'No digit' },
          }),
        ],
      });
      const fixture = TestBed.createComponent(MultiErrorHostComponent);
      fixture.componentInstance.profileForm.password().markAsTouched();
      fixture.detectChanges();

      const hosts = customErrors(fixture);
      expect(hosts).toHaveLength(2);
      expect(hosts.map((host) => customErrorText(host)?.textContent)).toEqual([
        'Minimum length is 8 characters',
        'No digit',
      ]);
      const ids = hosts.map((host) => customErrorText(host)!.id);
      expect(new Set(ids).size).toBe(2);
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(ids.join(' '));
      expect(customErrorInstances).toBe(2);

      fixture.componentInstance.model.set({ password: 'abcdefgh' });
      fixture.detectChanges();

      expect(customErrors(fixture)).toHaveLength(1);
      expect(customErrorInstances).toBe(1);
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(ids[0]);
    });
  });

  describe('custom error component batch mode', () => {
    function setup(): ComponentFixture<MultiErrorHostComponent> {
      batchErrorInstances = 0;
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            errorDisplay: 'all',
            errorComponent: TestBatchErrorComponent,
            messages: { noDigit: () => 'No digit' },
          }),
        ],
      });
      const fixture = TestBed.createComponent(MultiErrorHostComponent);
      fixture.componentInstance.profileForm.password().markAsTouched();
      fixture.detectChanges();
      return fixture;
    }

    it('renders one instance with all messages, unique ids and a single aria-describedby id', () => {
      const fixture = setup();

      expect(batchErrorInstances).toBe(1);
      const hosts = fixture.nativeElement.querySelectorAll('test-batch-errors');
      expect(hosts).toHaveLength(1);

      const list = hosts[0].querySelector('ul') as HTMLElement;
      expect(list.getAttribute('role')).toBe('alert');
      const items = Array.from(list.querySelectorAll('li')) as HTMLElement[];
      expect(items.map((item) => item.textContent)).toEqual([
        'Minimum length is 8 characters',
        'No digit',
      ]);

      // Container id and item ids never collide (container + 1-based suffixes).
      const ids = items.map((item) => item.id);
      expect(ids).toEqual([`${list.id}-1`, `${list.id}-2`]);
      expect(new Set([list.id, ...ids]).size).toBe(3);
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(list.id);

      // visibleErrors() exposes the same ids the component renders on each <li>.
      const form = fixture.debugElement
        .query(By.directive(NgxErrorFormDirective))
        .injector.get(NgxErrorFormDirective);
      expect(form.visibleErrors().map((error) => error.errorId)).toEqual(ids);
    });

    it('updates messages in the same instance and destroys it when errors hide', () => {
      const fixture = setup();
      const host = fixture.nativeElement.querySelector('test-batch-errors') as HTMLElement;
      const list = host.querySelector('ul') as HTMLElement;

      fixture.componentInstance.model.set({ password: 'abcdefgh' });
      fixture.detectChanges();

      expect(batchErrorInstances).toBe(1);
      expect(fixture.nativeElement.querySelector('test-batch-errors')).toBe(host);
      const items = Array.from(list.querySelectorAll('li')) as HTMLElement[];
      expect(items.map((item) => item.textContent)).toEqual(['No digit']);
      expect(items[0].id).toBe(`${list.id}-1`);
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(list.id);

      fixture.componentInstance.model.set({ password: 'abcdefgh1' });
      fixture.detectChanges();

      expect(batchErrorInstances).toBe(0);
      expect(fixture.nativeElement.querySelector('test-batch-errors')).toBeNull();
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBeNull();
    });
  });

  describe('container live region', () => {
    function setup(
      providers: Parameters<typeof provideErrorStack>[0],
    ): ComponentFixture<MultiErrorHostComponent> {
      TestBed.configureTestingModule({ providers: [provideErrorStack(providers)] });
      const fixture = TestBed.createComponent(MultiErrorHostComponent);
      fixture.componentInstance.profileForm.password().markAsTouched();
      fixture.detectChanges();
      return fixture;
    }

    it('renders a single role=alert container with one child per message', () => {
      const fixture = setup({
        errorDisplay: 'all',
        errorLiveRegion: 'container',
        messages: { noDigit: () => 'No digit' },
      });

      const containers = fixture.nativeElement.querySelectorAll('span[role="alert"]');
      expect(containers).toHaveLength(1);

      const container = containers[0];
      const messages = Array.from(container.children) as HTMLElement[];
      expect(messages.map((node) => node.textContent)).toEqual([
        'Minimum length is 8 characters',
        'No digit',
      ]);
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBe(container.id);
    });

    it('updates container children when errors change and cleans up on hide', () => {
      const fixture = setup({
        errorDisplay: 'all',
        errorLiveRegion: 'container',
        messages: { noDigit: () => 'No digit' },
      });

      const container = fixture.nativeElement.querySelector('span[role="alert"]');
      expect(container.children).toHaveLength(2);

      fixture.componentInstance.model.set({ password: 'abcdefgh' });
      fixture.detectChanges();

      const updated = fixture.nativeElement.querySelector('span[role="alert"]');
      expect(updated).toBe(container);
      expect(container.children).toHaveLength(1);
      expect(container.children[0].textContent).toBe('No digit');

      fixture.componentInstance.model.set({ password: 'abcdefgh1' });
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('span[role="alert"]')).toBeNull();
      expect(inputElement(fixture).getAttribute('aria-describedby')).toBeNull();
    });
  });

  describe('aria-required', () => {
    it('sets aria-required while the field has a required validator', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(AutoHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('#email') as HTMLInputElement;
      expect(input.getAttribute('aria-required')).toBe('true');

      host.model.set({ email: 'ada@example.com' });
      fixture.detectChanges();

      expect(input.getAttribute('aria-required')).toBe('true');
    });

    it('re-applies aria-required over application bindings while the field is required', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(RequiredAriaHostComponent);
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('#email') as HTMLInputElement;
      expect(input.getAttribute('aria-required')).toBe('true');
      expect(input.getAttribute('data-original')).toBe('false');

      fixture.componentInstance.requiredAria.set('false');
      fixture.detectChanges();

      expect(input.getAttribute('aria-required')).toBe('true');
    });
  });

  describe('radio group', () => {
    it('renders one error node after the fieldset and wires ARIA on the group, not on each radio', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(RadioGroupHostComponent);
      fixture.detectChanges();

      const group = fixture.nativeElement.querySelector('#plan-group') as HTMLFieldSetElement;
      const radios = Array.from(
        fixture.nativeElement.querySelectorAll('input[type="radio"]'),
      ) as HTMLInputElement[];
      expect(radios.every((radio) => !radio.hasAttribute('aria-describedby'))).toBe(true);

      fixture.componentInstance.profileForm.plan().markAsTouched();
      fixture.detectChanges();

      const alerts = fixture.nativeElement.querySelectorAll('span[role="alert"]');
      expect(alerts).toHaveLength(1);
      expect(alerts[0].textContent).toBe('Elige un plan');
      expect(alerts[0].previousElementSibling).toBe(group);
      expect(group.getAttribute('aria-invalid')).toBe('true');
      expect(group.getAttribute('aria-describedby')).toBe(alerts[0].id);
      expect(radios.every((radio) => !radio.hasAttribute('aria-invalid'))).toBe(true);

      const form = fixture.debugElement
        .query(By.directive(NgxErrorFormDirective))
        .injector.get(NgxErrorFormDirective);
      expect(form.visibleErrors().map((error) => error.label)).toEqual(['Plan']);
    });

    it('focuses the first radio of the group on submit', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(RadioGroupHostComponent);
      fixture.detectChanges();

      const formElement = fixture.nativeElement.querySelector('form') as HTMLFormElement;
      formElement.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();
      await Promise.resolve();

      const radios = fixture.nativeElement.querySelectorAll('input[type="radio"]');
      expect(document.activeElement).toBe(radios[0]);
    });
  });

  describe('cleanup', () => {
    it('removes the injected node when the host control is destroyed', () => {
      TestBed.configureTestingModule({});
      const fixture = TestBed.createComponent(ConditionalHostComponent);
      const host = fixture.componentInstance;
      host.loginForm.email().markAsTouched();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('span[role="alert"]')).not.toBeNull();

      host.show.set(false);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('input')).toBeNull();
      expect(fixture.nativeElement.querySelector('span[role="alert"]')).toBeNull();
    });
  });
});
