import { Component, computed, effect, signal } from '@angular/core';
import { PlaygroundComponent } from './playground/playground.component';
import { INSTALL_COMMAND, SNIPPETS } from './snippets';

type SnippetTab = keyof typeof SNIPPETS;
type Theme = 'dark' | 'light';

const THEME_STORAGE_KEY = 'ngx-error-stack-theme';

function readInitialTheme(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.dataset['theme'] === 'light') {
    return 'light';
  }
  return 'dark';
}

@Component({
  selector: 'app-root',
  imports: [PlaygroundComponent],
  templateUrl: './app.html',
})
export class App {
  protected readonly installCommand = INSTALL_COMMAND;
  protected readonly copied = signal(false);
  protected readonly activeTab = signal<SnippetTab>('config');
  protected readonly activeSnippet = computed(() => SNIPPETS[this.activeTab()]);
  protected readonly theme = signal<Theme>(readInitialTheme());
  protected readonly isLight = computed(() => this.theme() === 'light');

  constructor() {
    effect(() => {
      const theme = this.theme();
      document.documentElement.dataset['theme'] = theme;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // Storage may be unavailable (private mode); the in-memory theme still applies.
      }
    });
  }

  protected toggleTheme(): void {
    this.theme.set(this.isLight() ? 'dark' : 'light');
  }

  protected readonly features = [
    {
      icon: 'σ',
      title: 'Signal-first y zoneless',
      description: 'Construido sobre @angular/forms/signals. Sin RxJS, sin NgModule y sin Zone.js.',
    },
    {
      icon: 'a11y',
      title: 'Accesible por defecto',
      description:
        'role="alert", aria-invalid, aria-required, aria-describedby, grupos con fieldset y foco automático en el primer control inválido.',
    },
    {
      icon: '</>',
      title: '100% headless',
      description: 'Sin CSS impuesto ni wrappers rígidos. Tú controlas las clases y el DOM.',
    },
    {
      icon: 'ng add',
      title: 'Instalación en un comando',
      description:
        'El schematic configura app.config.ts y genera SKILL.md para agentes de IA (Cursor, Claude Code, Windsurf, Gemini CLI).',
    },
    {
      icon: 'i18n',
      title: 'Default + custom + i18n',
      description:
        'Catálogo default fusionado automáticamente con tus mensajes. Integra @angular/localize o tu librería de i18n.',
    },
    {
      icon: '∞',
      title: 'Multi-error',
      description:
        'Muestra el primer error o todos con errorDisplay: all, en el orden que devuelve Signal Forms, y expón visibleErrors() para tu propio resumen.',
    },
    {
      icon: 'Z',
      title: 'Zod / Standard Schema',
      description:
        'Compatible con validateStandardSchema(): varios issues por campo sin depender de Zod.',
    },
    {
      icon: '0 HTML',
      title: 'Directiva zero-HTML',
      description:
        '[ngxErrorControl] inyecta el nodo de error y conecta ARIA sin escribir HTML de error a mano.',
    },
  ] as const;

  protected readonly tabs: readonly { id: SnippetTab; label: string; note: string }[] = [
    {
      id: 'config',
      label: 'Configuración',
      note: 'Registra provideErrorStack() una vez en app.config.ts. Solo sobrescribes los mensajes que necesitas; el resto usa el catálogo default.',
    },
    {
      id: 'form',
      label: 'Formulario',
      note: 'Con [formField] + ngxErrorControl no escribes ni un solo @if para mostrar errores. El foco y el ARIA son automáticos.',
    },
    {
      id: 'messages',
      label: 'Mensajes',
      note: 'Los formatters reciben el error completo de Signal Forms, así que puedes interpolar minLength, min, max o propiedades custom. Tus mensajes se fusionan automáticamente con el catálogo default.',
    },
    {
      id: 'zod',
      label: 'Zod',
      note: 'validateStandardSchema() convierte los issues de Zod en errores de Signal Forms. Con errorDisplay: all se ven todos los issues de un campo, en el orden que devuelve Zod.',
    },
    {
      id: 'i18n',
      label: 'i18n',
      note: 'La librería no impone i18n: sobrescribe los mensajes con $localize (compilación) o con tu traductor runtime. El formatter se evalúa en un computed, así que reacciona a signals.',
    },
    {
      id: 'summary',
      label: 'visibleErrors()',
      note: 'La librería no incluye componente de resumen: expone visibleErrors() con errorId, controlId, kind, message, label y focus() para que tú renderices lo que necesites. En la demo lo tienes en vivo en el panel de estado: cada botón llama a error.focus().',
    },
    {
      id: 'customError',
      label: 'Custom error',
      note: 'Registra tu componente con errorComponent: la lib conserva showOn, mensajes, ARIA del input y foco; tu componente solo pone el markup con [id]="errorId()" y role="alert".',
    },
    {
      id: 'batchError',
      label: 'Custom batch',
      note: 'Si el componente declara el input messages, la lib lo detecta y renderiza una sola instancia con todos los errores (messages, errorIds y errorId). El role="alert" y [id]="errorId()" los pone tu componente.',
    },
    {
      id: 'a11y',
      label: 'A11y',
      note: 'aria-required automático, grupos de radios/checkboxes con ARIA en el fieldset, container live region por defecto con errorDisplay: all y anuncio de conteo al enviar (submitAnnouncement).',
    },
  ];

  protected readonly strategyRows = [
    {
      value: 'touched-or-submit',
      when: 'El campo es inválido y (fue tocado o el formulario se envió).',
      badge: 'Por defecto',
    },
    { value: 'touched', when: 'El campo es inválido y fue tocado.', badge: '' },
    { value: 'dirty', when: 'El campo es inválido y su valor cambió.', badge: '' },
    { value: 'submit', when: 'El campo es inválido y el formulario se envió.', badge: '' },
    { value: 'immediate', when: 'El campo es inválido, sin esperar interacción.', badge: '' },
  ] as const;

  protected readonly apiRows = [
    {
      symbol: 'provideErrorStack(config?)',
      kind: 'función',
      description:
        'Registra la configuración global (showOn, focus, clases, mensajes, errorDisplay, errorLiveRegion, submitAnnouncement y componente de error).',
    },
    {
      symbol: 'NGX_ERROR_STACK_CONFIG',
      kind: 'InjectionToken',
      description: 'Configuración resuelta; tiene valores por defecto aunque no se registre.',
    },
    {
      symbol: 'ErrorResolverService',
      kind: 'servicio',
      description:
        'resolve(error) y resolveAll(errors): mensaje explícito/catálogo/fallback y soporte Standard Schema.',
    },
    {
      symbol: 'ngxErrorForm',
      kind: 'directiva',
      description:
        'Sigue el estado de envío, enfoca el primer control inválido, anuncia el conteo de errores (submitAnnouncement) y expone submitted, visibleErrors(), hasErrors() y resetSubmission().',
    },
    {
      symbol: 'ngxErrorControl',
      kind: 'directiva',
      description:
        'Inyecta el nodo de error tras el control y gestiona aria-invalid y aria-describedby.',
    },
    {
      symbol: 'NGX_DEFAULT_ERROR_MESSAGES',
      kind: 'constante',
      description: 'Catálogo default; tus mensajes custom se fusionan automáticamente sobre él.',
    },
    {
      symbol: 'NgxErrorComponentContract',
      kind: 'interface',
      description:
        'Contrato para componentes de error propios (inputs message y errorId) registrados con errorComponent.',
    },
    {
      symbol: 'NgxErrorComponentBatchContract',
      kind: 'interface',
      description:
        'Contrato batch: una instancia con messages, errorIds y errorId para todos los errores (el componente pone role="alert" e [id]="errorId()").',
    },
    {
      symbol: 'ErrorSummaryItem',
      kind: 'interface',
      description:
        'Elemento de visibleErrors(): errorId, controlId, kind, message, label y focus().',
    },
  ] as const;

  protected readonly roadmap = [
    {
      version: 'v0.1.0',
      title: 'Core MVP',
      description: 'provideErrorStack() y ngxErrorForm con auto-focus.',
      status: 'done',
    },
    {
      version: 'v0.2.0',
      title: 'Zero-HTML Directive',
      description: 'Directiva [ngxErrorControl] con inyección de nodo y ARIA automático.',
      status: 'done',
    },
    {
      version: 'v0.3.0',
      title: 'CLI & AI DX',
      description: 'Schematic ng add con opciones de idioma/estrategia y generación de SKILL.md.',
      status: 'done',
    },
    {
      version: 'v1.0.0',
      title: 'Solo Signal Forms · Angular 21.2+',
      description:
        'Release enfocada en Signal Forms: Angular 21.2+ y 22, multi-error, visibleErrors(), soporte Standard Schema/Zod y ng add simplificado.',
      status: 'current',
    },
  ] as const;

  protected async copyInstall(): Promise<void> {
    if (!navigator.clipboard) return;

    try {
      await navigator.clipboard.writeText(this.installCommand);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.copied.set(false);
    }
  }
}
