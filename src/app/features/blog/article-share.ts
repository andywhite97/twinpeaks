import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

const icons = {
  whatsapp: 'M12 2a9.8 9.8 0 0 0-8.5 14.7L2 22l5.4-1.4A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3A8 8 0 1 1 12 20zm4.4-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.1-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.3 0-.4.1-.5l.4-.5c.1-.2.2-.3.2-.4.1-.2 0-.3 0-.4l-.7-1.7c-.2-.5-.4-.4-.5-.4h-.4c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.3c.1.2 1.7 2.6 4.1 3.7 1.5.7 2.1.7 2.8.6.5-.1 1.4-.6 1.6-1.2.2-.5.2-1 .1-1.1l-.6-.3z',
  facebook: 'M14 21v-8h2.7l.4-3H14V8c0-.9.3-1.5 1.6-1.5h1.6V3.8c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2H8v3h2.5v8z',
  x: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932 6.064-6.933zm-1.29 19.492h2.039L6.488 3.24H4.3z',
  telegram: 'M21.8 3.4 2.7 10.8c-1.1.4-1.1 1.1-.2 1.4l4.7 1.5 1.8 5.4c.2.6.1.8.7.8.4 0 .6-.2.8-.4l2.3-2.2 4.9 3.6c.9.5 1.5.2 1.7-.9l3.2-15.2c.3-1.3-.4-1.8-.8-1.4zM8.3 13.4l10.8-6.8c.5-.3.9-.1.6.3l-8.9 8.1-.4 3.3-2.1-4.9z',
};

@Component({
  selector: 'app-article-share',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-label="Share this article">
      <h2>Share this article</h2>
      <div class="share-actions">
        <details (keydown.escape)="closeWhatsApp($event, whatsapp, whatsappToggle)" #whatsapp>
          <summary class="button button-secondary share-icon" aria-label="WhatsApp sharing options" title="WhatsApp" #whatsappToggle>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path [attr.d]="whatsappIcon" /></svg>
          </summary>
          <div class="whatsapp-options">
            @if (deviceShareAvailable()) {
              <button type="button" class="button button-secondary" (click)="chooseWhatsApp()">Choose Personal or Business</button>
              <p>Pick WhatsApp Messenger or WhatsApp Business if it appears in your device’s share menu.</p>
            }
            <a class="text-link" [href]="whatsappUrl()" target="_blank" rel="noopener noreferrer">Open WhatsApp directly</a>
            <p role="status">{{ shareError() }}</p>
          </div>
        </details>
        @for (link of socialLinks(); track link.name) {
          <a class="button button-secondary share-icon" [attr.aria-label]="'Share on ' + link.name" [title]="link.name" [href]="link.url" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path [attr.d]="link.icon" /></svg>
          </a>
        }
        <button class="button button-secondary copy-link" type="button" (click)="copyLink()">Copy link</button>
      </div>
      <p class="copy-status" role="status">{{ status() === 'copied' ? 'Link copied.' : status() === 'manual' ? 'Copy the link below.' : '' }}</p>
      @if (status() === 'manual') {
        <input type="url" readonly aria-label="Article link" [value]="articleUrl()" (focus)="linkField.select()" #linkField>
      }
    </section>
  `,
  styles: [`
    :host { display: block; margin-top: 2rem; }
    section { padding-top: 1.4rem; border-top: 1px solid var(--border); }
    h2 { font-size: 1.15rem; margin-bottom: .75rem; }
    .share-actions { display: flex; align-items: flex-start; flex-wrap: wrap; gap: .45rem; }
    .share-icon { display: grid; place-items: center; padding: 0; width: 44px; height: 44px; list-style: none; }
    summary.share-icon { cursor: pointer; }
    summary.share-icon::-webkit-details-marker { display: none; }
    .share-icon svg { width: 22px; height: 22px; fill: currentColor; }
    .copy-link { min-height: 44px; }
    details { position: relative; }
    .whatsapp-options { position: absolute; inset-inline-start: 0; top: calc(100% + .5rem); z-index: 2; width: min(18rem, calc(100vw - 2.5rem)); padding: .85rem; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--surface); box-shadow: 0 8px 24px rgb(0 0 0 / 18%); display: grid; justify-items: start; gap: .55rem; }
    .whatsapp-options .button { text-align: left; }
    p { font-size: .9rem; margin: 0; }
    .copy-status:not(:empty) { margin-top: .65rem; }
    input { width: 100%; margin-top: .5rem; padding: .7rem; font: inherit; color: var(--text); background: var(--surface); border: 1px solid var(--control-border); border-radius: 8px; }
  `],
})
export class ArticleShare {
  private readonly document = inject(DOCUMENT);
  readonly slug = input.required<string>();
  readonly title = input.required<string>();
  readonly whatsappIcon = icons.whatsapp;
  readonly articleUrl = computed(() => `${environment.siteUrl}/blog/${encodeURIComponent(this.slug())}`);
  readonly shareText = computed(() => `${this.title()}\n${this.articleUrl()}`);
  readonly whatsappUrl = computed(() => `https://wa.me/?text=${encodeURIComponent(this.shareText())}`);
  readonly socialLinks = computed(() => {
    const url = encodeURIComponent(this.articleUrl());
    const title = encodeURIComponent(this.title());
    return [
      { name: 'Facebook', icon: icons.facebook, url: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
      { name: 'X (Twitter)', icon: icons.x, url: `https://twitter.com/intent/tweet?url=${url}&text=${title}` },
      { name: 'Telegram', icon: icons.telegram, url: `https://t.me/share/url?url=${url}&text=${title}` },
    ];
  });
  readonly deviceShareAvailable = signal(false);
  readonly shareError = signal('');
  private readonly result = signal<{ url: string; status: 'copied' | 'manual' } | null>(null);
  readonly status = computed(() => {
    const result = this.result();
    return result?.url === this.articleUrl() ? result.status : null;
  });

  constructor() {
    afterNextRender(() => this.deviceShareAvailable.set(typeof this.document.defaultView?.navigator.share === 'function'));
  }

  async chooseWhatsApp(): Promise<void> {
    const navigator = this.document.defaultView?.navigator;
    if (!navigator?.share) return;
    this.shareError.set('');
    try {
      // Android share targets receive text; keep the canonical link in that payload.
      await navigator.share({ text: this.shareText() });
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) {
        this.shareError.set('The device share menu couldn’t open. Use the WhatsApp link above.');
      }
    }
  }

  closeWhatsApp(event: Event, details: HTMLDetailsElement, toggle: HTMLElement): void {
    if (!details.open) return;
    event.stopPropagation();
    details.open = false;
    toggle.focus();
  }

  async copyLink(): Promise<void> {
    const url = this.articleUrl();
    try {
      const clipboard = this.document.defaultView?.navigator.clipboard;
      if (!clipboard) {
        this.result.set({ url, status: 'manual' });
        return;
      }
      await clipboard.writeText(url);
      this.result.set({ url, status: 'copied' });
    } catch {
      this.result.set({ url, status: 'manual' });
    }
  }
}
