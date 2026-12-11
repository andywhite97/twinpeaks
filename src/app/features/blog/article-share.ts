import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-article-share',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-label="Share this article">
      <h2>Share this article</h2>
      <div class="share-actions">
        <a class="button button-secondary" [href]="whatsappUrl()" target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        <button class="button button-secondary" type="button" (click)="copyLink()">Copy link</button>
      </div>
      <p role="status">{{ status() === 'copied' ? 'Link copied.' : status() === 'manual' ? 'Copy the link below.' : '' }}</p>
      @if (status() === 'manual') {
        <input type="url" readonly aria-label="Article link" [value]="articleUrl()" (focus)="linkField.select()" #linkField>
      }
    </section>
  `,
  styles: [`
    :host { display: block; margin-top: 2rem; }
    section { padding-top: 1.4rem; border-top: 1px solid var(--border); }
    h2 { font-size: 1.15rem; margin-bottom: .75rem; }
    .share-actions { display: flex; flex-wrap: wrap; gap: .6rem; }
    .share-actions .button { min-height: 44px; text-align: center; }
    p { font-size: .9rem; margin: 0; }
    p:not(:empty) { margin-top: .65rem; }
    input { width: 100%; margin-top: .5rem; padding: .7rem; font: inherit; color: var(--text); background: var(--surface); border: 1px solid var(--control-border); border-radius: 8px; }
  `],
})
export class ArticleShare {
  private readonly document = inject(DOCUMENT);
  readonly slug = input.required<string>();
  readonly title = input.required<string>();
  readonly articleUrl = computed(() => `${environment.siteUrl}/blog/${encodeURIComponent(this.slug())}`);
  readonly whatsappUrl = computed(() => `https://wa.me/?text=${encodeURIComponent(`${this.title()}\n${this.articleUrl()}`)}`);
  private readonly result = signal<{ url: string; status: 'copied' | 'manual' } | null>(null);
  readonly status = computed(() => {
    const result = this.result();
    return result?.url === this.articleUrl() ? result.status : null;
  });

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
