import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function clickButtonByText(fixture: ComponentFixture<unknown>, text: string): void {
  const buttons: HTMLButtonElement[] = Array.from(
    fixture.nativeElement.querySelectorAll('demo-playground button'),
  );
  const button = buttons.find((candidate) => candidate.textContent?.trim() === text);
  expect(button, `button "${text}"`).toBeTruthy();
  button!.click();
}

function ensureLocalStorage(): Storage {
  if (typeof localStorage !== 'undefined') return localStorage;

  const store = new Map<string, string>();
  const stub: Storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index) => [...store.keys()][index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: stub, configurable: true });
  return stub;
}

describe('Demo app', () => {
  let fixture: ComponentFixture<App>;
  let storage: Storage;

  beforeEach(async () => {
    storage = ensureLocalStorage();
    storage.removeItem('ngx-error-stack-theme');
    delete document.documentElement.dataset['theme'];
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
    fixture = TestBed.createComponent(App);
    await settle(fixture);
  });

  it('renders the docs page and the live playground form', () => {
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('h1')?.textContent).toContain('Errores de validación');
    expect(root.querySelector('demo-playground')).not.toBeNull();
    expect(root.querySelector('demo-form')).not.toBeNull();
    expect(root.querySelectorAll('demo-form input').length).toBe(4);
  });

  it('shows default messages merged with custom overrides and focuses the first invalid control', async () => {
    const root: HTMLElement = fixture.nativeElement;
    const form: HTMLFormElement = root.querySelector('demo-form form')!;

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await settle(fixture);

    const errors: HTMLElement[] = Array.from(root.querySelectorAll('demo-form span[role="alert"]'));
    expect(errors.map((error) => error.textContent)).toEqual([
      'This field is required',
      'This field is required',
      'This field is required',
      'Debes aceptar los términos para continuar',
    ]);
    expect(errors.every((error) => error.classList.contains('demo-error'))).toBe(true);

    const name = root.querySelector('#demo-name')!;
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(name.getAttribute('aria-describedby')).toBe(errors[0].id);
    expect(document.activeElement).toBe(name);
  });

  it('switches to Zod and shows all issues when errorDisplay is all', async () => {
    clickButtonByText(fixture, 'Zod');
    await settle(fixture);

    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('demo-zod-form')).not.toBeNull();
    expect(root.querySelector('demo-form')).toBeNull();

    let form: HTMLFormElement = root.querySelector('demo-zod-form form')!;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await settle(fixture);

    let errors: HTMLElement[] = Array.from(
      root.querySelectorAll('demo-zod-form span[role="alert"]'),
    );
    expect(errors.map((error) => error.textContent)).toEqual([
      'El nombre debe tener al menos 3 caracteres',
      'El email es obligatorio',
      'La contraseña debe tener al menos 8 caracteres',
      'Debes aceptar los términos para continuar',
    ]);
    expect(document.activeElement).toBe(root.querySelector('#zod-name'));

    clickButtonByText(fixture, 'all');
    await settle(fixture);

    form = root.querySelector('demo-zod-form form')!;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await settle(fixture);

    // errorDisplay: 'all' uses the container live region by default: one
    // role=alert per field holding one message child per issue.
    errors = Array.from(
      root.querySelectorAll('demo-zod-form span[role="alert"] > span'),
    );
    expect(errors.map((error) => error.textContent)).toEqual([
      'El nombre debe tener al menos 3 caracteres',
      'El email es obligatorio',
      'Introduce un correo electrónico válido',
      'La contraseña debe tener al menos 8 caracteres',
      'La contraseña debe incluir al menos un número',
      'Debes aceptar los términos para continuar',
    ]);
  });

  it('applies the immediate strategy without touching the fields', async () => {
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('demo-form span[role="alert"]').length).toBe(0);

    clickButtonByText(fixture, 'immediate');
    await settle(fixture);

    expect(root.querySelectorAll('demo-form span[role="alert"]').length).toBe(4);
  });

  it('toggles between dark and light theme and persists the choice', async () => {
    const root: HTMLElement = fixture.nativeElement;
    const toggle: HTMLButtonElement = root.querySelector('button.theme-toggle')!;

    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(toggle.getAttribute('aria-label')).toBe('Activar modo claro');

    toggle.click();
    await settle(fixture);

    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(storage.getItem('ngx-error-stack-theme')).toBe('light');
    expect(toggle.getAttribute('aria-label')).toBe('Activar modo oscuro');

    toggle.click();
    await settle(fixture);

    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(storage.getItem('ngx-error-stack-theme')).toBe('dark');
  });
});
