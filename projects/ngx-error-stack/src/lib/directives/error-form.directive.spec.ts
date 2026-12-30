import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, FormRoot, form, minLength, required, validate } from '@angular/forms/signals';
import { NgxErrorFormDirective, provideErrorStack } from 'ngx-error-stack/core';
import { NgxErrorControlDirective } from './error-control.directive';

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="profileForm" ngxErrorForm #errForm="ngxErrorForm">
      <input id="name" [formField]="profileForm.name" ngxErrorControl />
      <input id="email" [formField]="profileForm.email" ngxErrorControl />
      <button type="submit">Submit</button>
    </form>
  `,
})
class FormHostComponent {
  readonly model = signal({ name: '', email: '' });
  readonly errForm = viewChild.required(NgxErrorFormDirective);
  readonly profileForm = form(
    this.model,
    (path) => {
      required(path.name);
      required(path.email);
    },
    { submission: { action: async () => undefined } },
  );
}

@Component({
  imports: [NgxErrorFormDirective],
  template: `
    <form ngxErrorForm>
      <input id="legacy" class="ng-invalid" />
    </form>
  `,
})
class FallbackHostComponent {}

@Component({
  imports: [FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form ngxErrorForm>
      <div id="non-focusable" [ngxErrorControl]="profileForm.name"></div>
      <input id="email" [formField]="profileForm.email" ngxErrorControl />
    </form>
  `,
})
class NonFocusableControlHostComponent {
  readonly model = signal({ name: '', email: '' });
  readonly profileForm = form(this.model, (path) => {
    required(path.name);
    required(path.email);
  });
}

@Component({
  imports: [NgxErrorFormDirective],
  template: `
    <form ngxErrorForm>
      <div id="wrapper" class="ng-invalid">
        <input id="wrapped" />
      </div>
    </form>
  `,
})
class WrappedFallbackHostComponent {}

@Component({
  imports: [NgxErrorFormDirective],
  template: `<form ngxErrorForm [preventDefault]="false"><input id="legacy" /></form>`,
})
class NoPreventDefaultHostComponent {}

@Component({
  selector: 'app-custom-control',
  template: `<input id="inner" />`,
})
class CustomControlComponent {}

@Component({
  imports: [NgxErrorFormDirective, NgxErrorControlDirective, CustomControlComponent],
  template: `
    <form ngxErrorForm>
      <app-custom-control [ngxErrorControl]="profileForm.email"></app-custom-control>
    </form>
  `,
})
class CustomControlHostComponent {
  readonly model = signal({ email: '' });
  readonly profileForm = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="profileForm" ngxErrorForm #errForm="ngxErrorForm">
      <label for="email">Correo electrónico</label>
      <input id="email" [formField]="profileForm.email" ngxErrorControl />
      <label for="password">Contraseña</label>
      <input id="password" [formField]="profileForm.password" ngxErrorControl />
    </form>
  `,
})
class VisibleErrorsHostComponent {
  readonly model = signal({ email: '', password: 'abc' });
  readonly errForm = viewChild.required(NgxErrorFormDirective);
  readonly profileForm = form(
    this.model,
    (path) => {
      required(path.email);
      minLength(path.password, 8);
      validate(path.password, ({ value }) =>
        value().length > 0 && !/\d/.test(value()) ? { kind: 'noDigit' } : undefined,
      );
    },
    { submission: { action: async () => undefined } },
  );
}

async function submit(fixture: ComponentFixture<unknown>): Promise<Event> {
  const formElement: HTMLFormElement = fixture.nativeElement.querySelector('form');
  const event = new Event('submit', { bubbles: true, cancelable: true });
  formElement.dispatchEvent(event);
  await fixture.whenStable();
  await Promise.resolve();
  return event;
}

describe('NgxErrorFormDirective', () => {
  let scrollIntoView: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView'];
  });

  afterEach(() => {
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  describe('submit state', () => {
    it('tracks submitted state and exposes resetSubmission()', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(FormHostComponent);
      const directive = fixture.componentInstance.errForm;
      fixture.detectChanges();

      expect(directive().submitted()).toBe(false);

      await submit(fixture);
      expect(directive().submitted()).toBe(true);

      directive().resetSubmission();
      expect(directive().submitted()).toBe(false);
    });

    it('prevents the native submit by default, also without [formRoot]', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(FallbackHostComponent);
      fixture.detectChanges();

      const event = await submit(fixture);

      expect(event.defaultPrevented).toBe(true);
    });

    it('keeps the native submit when preventDefault is false', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(NoPreventDefaultHostComponent);
      fixture.detectChanges();

      const event = await submit(fixture);

      expect(event.defaultPrevented).toBe(false);
    });

    it('clears submitted state on the native reset event', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(FormHostComponent);
      const directive = fixture.componentInstance.errForm;
      fixture.detectChanges();

      await submit(fixture);
      expect(directive().submitted()).toBe(true);

      fixture.nativeElement.querySelector('form').dispatchEvent(new Event('reset'));
      expect(directive().submitted()).toBe(false);
    });
  });

  describe('visibleErrors()', () => {
    it('exposes hasErrors for the currently visible errors', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(VisibleErrorsHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();

      expect(host.errForm().hasErrors()).toBe(false);

      host.profileForm.email().markAsTouched();
      fixture.detectChanges();
      expect(host.errForm().hasErrors()).toBe(true);

      host.model.set({ email: 'ada@example.com', password: 'abc12345' });
      fixture.detectChanges();
      expect(host.errForm().hasErrors()).toBe(false);
    });

    it('returns no items while errors are hidden', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(VisibleErrorsHostComponent);
      fixture.detectChanges();

      expect(fixture.componentInstance.errForm().visibleErrors()).toEqual([]);
    });

    it('exposes all visible errors in DOM order with label, kind, message and focus()', () => {
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            messages: { noDigit: () => 'No digit' },
          }),
        ],
      });
      const fixture = TestBed.createComponent(VisibleErrorsHostComponent);
      const host = fixture.componentInstance;
      host.profileForm.email().markAsTouched();
      host.profileForm.password().markAsTouched();
      fixture.detectChanges();

      const items = host.errForm().visibleErrors();
      expect(items.map((item) => ({ controlId: item.controlId, label: item.label, kind: item.kind, message: item.message }))).toEqual([
        {
          controlId: 'email',
          label: 'Correo electrónico',
          kind: 'required',
          message: 'This field is required',
        },
        {
          controlId: 'password',
          label: 'Contraseña',
          kind: 'minLength',
          message: 'Minimum length is 8 characters',
        },
        {
          controlId: 'password',
          label: 'Contraseña',
          kind: 'noDigit',
          message: 'No digit',
        },
      ]);

      // errorDisplay defaults to 'first', so only the first inline node exists per field.
      const spans = Array.from(fixture.nativeElement.querySelectorAll('span[role="alert"]')) as HTMLElement[];
      expect(spans).toHaveLength(2);
      expect(items[0].errorId).toBe(spans[0].id);
      expect(items[1].errorId).toBe(spans[1].id);
      expect(items[2].errorId).not.toBe(items[1].errorId);

      items[1].focus();
      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#password'));
    });

    it('preserves the Signal Forms error order and respects the showOn strategy', async () => {
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({
            showOn: 'submit',
            errorDisplay: 'all',
            messages: { noDigit: () => 'No digit' },
          }),
        ],
      });
      const fixture = TestBed.createComponent(VisibleErrorsHostComponent);
      const host = fixture.componentInstance;
      fixture.detectChanges();

      host.profileForm.password().markAsTouched();
      fixture.detectChanges();
      expect(host.errForm().visibleErrors()).toEqual([]);

      await submit(fixture);

      expect(host.errForm().visibleErrors().map((item) => item.kind)).toEqual([
        'required',
        'minLength',
        'noDigit',
      ]);
      const passwordSpans = Array.from(
        fixture.nativeElement.querySelectorAll('#password ~ span[role="alert"] > span'),
      ) as HTMLElement[];
      expect(passwordSpans.map((span) => span.textContent)).toEqual([
        'Minimum length is 8 characters',
        'No digit',
      ]);
    });

    it('updates when a field becomes valid', () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(VisibleErrorsHostComponent);
      const host = fixture.componentInstance;
      host.profileForm.email().markAsTouched();
      fixture.detectChanges();
      expect(host.errForm().visibleErrors()).toHaveLength(1);

      host.model.update((model) => ({ ...model, email: 'ada@example.com' }));
      fixture.detectChanges();
      expect(host.errForm().visibleErrors()).toEqual([]);
    });
  });

  describe('submit announcement', () => {
    function liveRegion(fixture: ComponentFixture<unknown>): HTMLElement | null {
      return fixture.nativeElement.querySelector('form [role="status"][aria-live="polite"]');
    }

    it('announces the number of visible errors in a polite live region on submit', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(FormHostComponent);
      fixture.detectChanges();

      const region = liveRegion(fixture);
      expect(region).not.toBeNull();
      expect(region!.textContent).toBe('');

      await submit(fixture);
      expect(region!.textContent).toBe('The form has 2 errors');

      fixture.componentInstance.errForm().resetSubmission();
      expect(region!.textContent).toBe('');
    });

    it('uses the built-in singular message for one error', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(FormHostComponent);
      fixture.componentInstance.model.set({ name: 'Ada', email: '' });
      fixture.detectChanges();

      await submit(fixture);
      expect(liveRegion(fixture)!.textContent).toBe('The form has 1 error');
    });

    it('supports a custom announcement formatter', async () => {
      TestBed.configureTestingModule({
        providers: [
          provideErrorStack({ submitAnnouncement: (count) => `Hay ${count} errores` }),
        ],
      });
      const fixture = TestBed.createComponent(FormHostComponent);
      fixture.detectChanges();

      await submit(fixture);
      expect(liveRegion(fixture)!.textContent).toBe('Hay 2 errores');
    });

    it('does not create the live region when disabled', async () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ submitAnnouncement: false })],
      });
      const fixture = TestBed.createComponent(FormHostComponent);
      fixture.detectChanges();

      await submit(fixture);
      expect(liveRegion(fixture)).toBeNull();
    });
  });

  describe('auto-focus on submit', () => {
    it('focuses and scrolls to the first invalid control in DOM order', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(FormHostComponent);
      fixture.detectChanges();

      const name = fixture.nativeElement.querySelector('#name') as HTMLInputElement;
      const email = fixture.nativeElement.querySelector('#email') as HTMLInputElement;

      await submit(fixture);

      expect(document.activeElement).toBe(name);
      expect(document.activeElement).not.toBe(email);
      // `auto` defers to the CSS `scroll-behavior` of the app stylesheet.
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'center' });
    });

    it('focuses the next invalid control when the first one is valid', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(FormHostComponent);
      fixture.componentInstance.model.set({ name: 'Ada', email: '' });
      fixture.detectChanges();

      await submit(fixture);

      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#email'));
    });

    it('does not move focus when focusFirstInvalidOnSubmit is false', async () => {
      TestBed.configureTestingModule({
        providers: [provideErrorStack({ focusFirstInvalidOnSubmit: false })],
      });
      const fixture = TestBed.createComponent(FormHostComponent);
      fixture.detectChanges();
      const previousActive = document.activeElement;

      await submit(fixture);

      expect(document.activeElement).toBe(previousActive);
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('falls back to [aria-invalid="true"] / .ng-invalid controls', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(FallbackHostComponent);
      fixture.detectChanges();

      await submit(fixture);

      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#legacy'));
    });

    it('skips non-focusable invalid controls and focuses the next invalid input', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(NonFocusableControlHostComponent);
      fixture.detectChanges();

      await submit(fixture);

      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#email'));
    });

    it('focuses the inner input when the control host itself is not focusable', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(CustomControlHostComponent);
      fixture.detectChanges();

      await submit(fixture);

      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#inner'));
    });

    it('skips non-focusable fallback wrappers and focuses their inner control', async () => {
      TestBed.configureTestingModule({ providers: [provideErrorStack()] });
      const fixture = TestBed.createComponent(WrappedFallbackHostComponent);
      fixture.detectChanges();

      await submit(fixture);

      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#wrapped'));
    });
  });
});
