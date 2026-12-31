import {
  ComponentRef,
  Renderer2,
  Type,
  ViewContainerRef,
  reflectComponentType,
} from '@angular/core';
import {
  NgxErrorComponentBatchContract,
  NgxErrorComponentContract,
  NgxErrorComponentType,
} from '../models/error-component.models';

let nextErrorId = 0;

/** Options required to render a custom error component next to the host control. */
export interface NgxErrorCustomComponentOptions {
  viewContainerRef: ViewContainerRef;
  component: NgxErrorComponentType;
}

/** Generates a unique DOM id for an injected error node. */
export function nextNgxErrorId(): string {
  return `ngx-error-${++nextErrorId}`;
}

interface CustomErrorInstance {
  ref: ComponentRef<NgxErrorComponentContract>;
  element: HTMLElement;
}

/** Whether the component declares a `messages` input (batch mode). */
function supportsBatchMessages(component: NgxErrorComponentType): boolean {
  const mirror = reflectComponentType(component as Type<unknown>);
  return !!mirror && mirror.inputs.some((input) => input.propName === 'messages');
}

/** Input names declared by the component, or `null` when reflection is unavailable. */
function reflectDeclaredInputs(component: NgxErrorComponentType): Set<string> | null {
  const mirror = reflectComponentType(component as Type<unknown>);
  return mirror ? new Set(mirror.inputs.map((input) => input.propName)) : null;
}

/**
 * Framework-agnostic DOM/ARIA controller used by the Signal Forms
 * `[ngxErrorControl]` directive.
 *
 * It injects one error node per visible message right after the host control
 * and wires `aria-invalid` + `aria-describedby`. ARIA updates are incremental:
 * the controller only adds/removes its own ids and preserves tokens (and
 * dynamic bindings) owned by the application.
 */
export class NgxErrorDomController {
  private readonly errorId: string;
  private readonly knownIds = new Set<string>();
  private readonly liveRegion: 'per-error' | 'container';
  private readonly batchMode: boolean;
  /**
   * `false` when the configured component violates the contract (missing
   * `message`/`errorId` inputs, or `messages` for batch mode): rendering
   * falls back to the default `<span role="alert">` nodes instead of letting
   * `setInput` throw NG0303 out of change detection.
   */
  private readonly customComponentEnabled: boolean;
  private errorElements: HTMLElement[] = [];
  private customComponents: CustomErrorInstance[] = [];
  private batchComponent: {
    ref: ComponentRef<NgxErrorComponentBatchContract>;
    element: HTMLElement;
  } | null = null;
  private containerElement: HTMLElement | null = null;
  private visible = false;
  private ariaInvalidOwned = false;
  private ariaInvalidBefore: string | null = null;
  private ariaRequiredOwned = false;
  private ariaRequiredBefore: string | null = null;

  constructor(
    private readonly host: HTMLElement,
    private readonly renderer: Renderer2,
    private readonly defaultErrorClass: string,
    errorId?: string,
    private readonly customComponent?: NgxErrorCustomComponentOptions,
    liveRegion: 'per-error' | 'container' = 'per-error',
  ) {
    this.errorId = errorId ?? nextNgxErrorId();
    this.liveRegion = liveRegion;
    this.knownIds.add(this.errorId);

    let enabled = false;
    this.batchMode = false;
    if (customComponent) {
      const declared = reflectDeclaredInputs(customComponent.component);
      if (declared === null) {
        // Reflection unavailable (e.g. JIT without metadata): trust the
        // TypeScript contract and keep the previous behavior.
        enabled = true;
        this.batchMode = supportsBatchMessages(customComponent.component);
      } else if (declared.has('messages')) {
        this.batchMode = true;
        enabled = true;
      } else if (declared.has('message') && declared.has('errorId')) {
        enabled = true;
      } else {
        console.warn(
          '[ngx-error-stack] The configured errorComponent does not declare the required inputs ' +
            "(single mode: message + errorId; batch mode: messages + errorIds + errorId). " +
            'Falling back to the default <span role="alert"> error nodes.',
        );
      }
    }
    this.customComponentEnabled = enabled;
  }

  /** Base id assigned to the first injected error node. */
  get id(): string {
    return this.errorId;
  }

  /** Deterministic id for the error node at `index` (0-based). */
  idAt(index: number): string {
    const id = index === 0 ? this.errorId : `${this.errorId}-${index + 1}`;
    this.knownIds.add(id);
    return id;
  }

  /**
   * Id of the element representing the error at `index`: in batch mode the
   * container id plus a 1-based suffix (never collides with `errorId`), so
   * `visibleErrors()` matches the `<li>` ids the custom component renders.
   */
  errorIdForIndex(index: number): string {
    if (this.batchMode) {
      return `${this.errorId}-${index + 1}`;
    }
    return this.idAt(index);
  }

  /** Renders the error text(s) (or removes all nodes when empty/`null`). */
  render(texts: string | readonly string[] | null): void {
    const items = normalizeTexts(texts);

    if (items.length > 0) {
      if (this.customComponent && this.customComponentEnabled) {
        if (this.batchMode) {
          this.renderBatchComponent(items);
        } else {
          this.renderCustomComponents(items);
        }
      } else {
        this.renderDefaultElements(items);
      }
    } else {
      this.removeErrorElements();
    }

    this.visible = items.length > 0;
    this.syncAria();
  }

  private renderDefaultElements(texts: readonly string[]): void {
    this.destroyCustomComponents();

    if (this.liveRegion === 'container') {
      this.renderContainer(texts);
      return;
    }

    while (this.errorElements.length < texts.length) {
      this.errorElements.push(this.createErrorElement(this.errorElements.length));
    }

    while (this.errorElements.length > texts.length) {
      const element = this.errorElements.pop();
      this.removeElement(element);
    }

    this.errorElements.forEach((element, index) => {
      this.renderer.setProperty(element, 'textContent', texts[index]);
    });

    this.placeElements(this.errorElements);
  }

  /**
   * Container live region: a single `role="alert"` node holding one message
   * child per visible error, so screen readers announce them as one block.
   */
  private renderContainer(texts: readonly string[]): void {
    if (!this.containerElement) {
      const container = this.renderer.createElement('span') as HTMLElement;
      this.renderer.setAttribute(container, 'id', this.errorId);
      this.renderer.setAttribute(container, 'role', 'alert');
      this.containerElement = container;
    }

    while (this.containerElement.childNodes.length > texts.length) {
      this.renderer.removeChild(
        this.containerElement,
        this.containerElement.lastChild as Node,
      );
    }

    while (this.containerElement.childNodes.length < texts.length) {
      const child = this.renderer.createElement('span') as HTMLElement;
      for (const className of this.defaultErrorClass.split(/\s+/).filter(Boolean)) {
        this.renderer.addClass(child, className);
      }
      this.renderer.appendChild(this.containerElement, child);
    }

    Array.from(this.containerElement.children).forEach((child, index) => {
      this.renderer.setProperty(child, 'textContent', texts[index]);
    });

    this.placeElements([this.containerElement]);
  }

  private createErrorElement(index: number): HTMLElement {
    const element = this.renderer.createElement('span') as HTMLElement;
    this.renderer.setAttribute(element, 'id', this.idAt(index));
    this.renderer.setAttribute(element, 'role', 'alert');

    for (const className of this.defaultErrorClass.split(/\s+/).filter(Boolean)) {
      this.renderer.addClass(element, className);
    }

    return element;
  }

  private renderCustomComponents(texts: readonly string[]): void {
    this.removeDefaultElements();
    const options = this.customComponent;
    if (!options) return;

    while (this.customComponents.length < texts.length) {
      const ref = options.viewContainerRef.createComponent(
        options.component as Type<NgxErrorComponentContract>,
      );
      const element = ref.location.nativeElement as HTMLElement;
      this.customComponents.push({ ref, element });
    }

    while (this.customComponents.length > texts.length) {
      const instance = this.customComponents.pop();
      if (!instance) continue;
      instance.ref.destroy();
      this.removeElement(instance.element);
    }

    this.customComponents.forEach((instance, index) => {
      instance.ref.setInput('message', texts[index]);
      instance.ref.setInput('errorId', this.idAt(index));
    });

    this.placeElements(this.customComponents.map((instance) => instance.element));
  }

  /**
   * Batch mode: one custom component instance receives every visible message.
   * The component is the live-region container (its `errorId` is what
   * `aria-describedby` points to), so a single id is wired.
   */
  private renderBatchComponent(texts: readonly string[]): void {
    this.removeDefaultElements();
    this.removeContainer();

    const options = this.customComponent;
    if (!options) return;

    if (!this.batchComponent) {
      const ref = options.viewContainerRef.createComponent(
        options.component as Type<NgxErrorComponentBatchContract>,
      ) as ComponentRef<NgxErrorComponentBatchContract>;
      this.batchComponent = {
        ref,
        element: ref.location.nativeElement as HTMLElement,
      };
    }

    const instance = this.batchComponent;
    instance.ref.setInput('messages', texts);
    instance.ref.setInput(
      'errorIds',
      texts.map((_, index) => this.errorIdForIndex(index)),
    );
    instance.ref.setInput('errorId', this.errorId);
    this.placeElements([instance.element]);
  }

  private placeElements(elements: readonly HTMLElement[]): void {
    const parent = this.host.parentNode;
    if (!parent) return;

    let anchor: HTMLElement = this.host;
    for (const element of elements) {
      if (element.parentNode !== parent || element.previousSibling !== anchor) {
        this.renderer.insertBefore(parent, element, anchor.nextSibling);
      }
      anchor = element;
    }
  }

  /**
   * Re-applies the managed ARIA attributes for the current visibility state.
   * Call it after every render so Angular bindings (`[attr.aria-describedby]`,
   * `[attr.aria-invalid]`) cannot drop the error ids while they are visible.
   */
  syncAria(): void {
    const host = this.host;

    if (this.visible) {
      if (host.getAttribute('aria-invalid') !== 'true') {
        if (!this.ariaInvalidOwned) {
          this.ariaInvalidOwned = true;
          this.ariaInvalidBefore = host.getAttribute('aria-invalid');
        }
        this.renderer.setAttribute(host, 'aria-invalid', 'true');
      }
      this.writeDescribedBy(true);
      return;
    }

    if (!this.ariaInvalidOwned) {
      const describedBy = host.getAttribute('aria-describedby') ?? '';
      if (!describedBy.split(/\s+/).some((token) => this.knownIds.has(token))) return;
    }

    this.writeDescribedBy(false);
    if (this.ariaInvalidOwned) {
      this.ariaInvalidOwned = false;
      if (host.getAttribute('aria-invalid') === 'true') {
        if (this.ariaInvalidBefore === null) {
          this.renderer.removeAttribute(host, 'aria-invalid');
        } else {
          this.renderer.setAttribute(host, 'aria-invalid', this.ariaInvalidBefore);
        }
      }
      this.ariaInvalidBefore = null;
    }
  }

  /** Removes all error nodes and restores the host ARIA attributes. */
  destroy(): void {
    this.visible = false;
    this.removeErrorElements();
    this.applyAriaRequired(false);
    this.syncAria();
  }

  /**
   * Reflects the field's `required` state on the host as `aria-required`.
   * The attribute is only removed when the controller owns it, preserving
   * any value the application had written before.
   */
  applyAriaRequired(required: boolean): void {
    const host = this.host;

    if (required) {
      if (!this.ariaRequiredOwned) {
        this.ariaRequiredOwned = true;
        this.ariaRequiredBefore = host.getAttribute('aria-required');
      }
      this.renderer.setAttribute(host, 'aria-required', 'true');
      return;
    }

    if (!this.ariaRequiredOwned) return;
    this.ariaRequiredOwned = false;
    if (host.getAttribute('aria-required') === 'true') {
      if (this.ariaRequiredBefore === null) {
        this.renderer.removeAttribute(host, 'aria-required');
      } else {
        this.renderer.setAttribute(host, 'aria-required', this.ariaRequiredBefore);
      }
    }
    this.ariaRequiredBefore = null;
  }

  private activeIds(): string[] {
    if (this.customComponent) {
      // Batch mode renders one component (its errorId is the only id);
      // per-error components render one element per message with its own id.
      if (this.batchMode) return [this.errorId];
      return Array.from({ length: this.customComponents.length }, (_, index) =>
        this.idAt(index),
      );
    }
    if (this.liveRegion === 'container') {
      return [this.errorId];
    }
    return Array.from({ length: this.errorElements.length }, (_, index) =>
      this.idAt(index),
    );
  }

  private removeErrorElements(): void {
    this.destroyCustomComponents();
    this.removeDefaultElements();
    this.removeContainer();
  }

  private removeContainer(): void {
    this.removeElement(this.containerElement ?? undefined);
    this.containerElement = null;
  }

  private removeDefaultElements(): void {
    for (const element of this.errorElements) {
      this.removeElement(element);
    }
    this.errorElements = [];
  }

  private destroyCustomComponents(): void {
    for (const instance of this.customComponents) {
      instance.ref.destroy();
      this.removeElement(instance.element);
    }
    this.customComponents = [];
    if (this.batchComponent) {
      this.batchComponent.ref.destroy();
      this.removeElement(this.batchComponent.element);
      this.batchComponent = null;
    }
  }

  private removeElement(element: HTMLElement | undefined): void {
    if (element?.parentNode) {
      this.renderer.removeChild(element.parentNode, element);
    }
  }

  private writeDescribedBy(visible: boolean): void {
    const host = this.host;
    const current = host.getAttribute('aria-describedby') ?? '';
    const tokens = current
      .split(/\s+/)
      .filter((token) => token.length > 0 && !this.knownIds.has(token));

    if (visible) {
      tokens.push(...this.activeIds());
      this.renderer.setAttribute(host, 'aria-describedby', tokens.join(' '));
      return;
    }

    if (tokens.length > 0) {
      this.renderer.setAttribute(host, 'aria-describedby', tokens.join(' '));
    } else {
      this.renderer.removeAttribute(host, 'aria-describedby');
    }
  }
}

function normalizeTexts(texts: string | readonly string[] | null): string[] {
  if (!texts) return [];
  if (typeof texts === 'string') return texts.length > 0 ? [texts] : [];
  return texts.filter((text) => typeof text === 'string' && text.length > 0);
}
