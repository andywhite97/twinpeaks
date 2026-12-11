import { DOCUMENT } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ArticleShare } from './article-share';

describe('Article sharing', () => {
  const url = environment.siteUrl + '/blog/cctv-playback';
  const title = 'CCTV playback: what now?';
  const writeText = jasmine.createSpy('writeText');
  let fixture: ComponentFixture<ArticleShare>;

  beforeEach(() => {
    writeText.calls.reset();
    TestBed.configureTestingModule({ imports: [ArticleShare] });
    fixture = TestBed.createComponent(ArticleShare);
    fixture.componentRef.setInput('slug', 'cctv-playback');
    fixture.componentRef.setInput('title', title);
    fixture.detectChanges();
  });

  it('uses the article title and clean article URL for WhatsApp', () => {
    const link = new URL(fixture.nativeElement.querySelector('a').href);
    expect(link.origin).toBe('https://wa.me');
    expect(link.searchParams.get('text')).toBe(title + '\n' + url);
  });


  it('uses clean canonical links on Facebook, X and Telegram', () => {
    const links = Array.from(fixture.nativeElement.querySelectorAll('a.share-icon')) as HTMLAnchorElement[];
    expect(links.map(link => link.getAttribute('aria-label'))).toEqual(['Share on Facebook', 'Share on X (Twitter)', 'Share on Telegram']);
    const [facebook, x, telegram] = links.map(link => new URL(link.href));
    expect(facebook.searchParams.get('u')).toBe(url);
    expect(x.searchParams.get('url')).toBe(url);
    expect(x.searchParams.get('text')).toBe(title);
    expect(telegram.searchParams.get('url')).toBe(url);
    expect(telegram.searchParams.get('text')).toBe(title);
  });

  it('passes the complete article link to the native share picker', async () => {
    const navigator = TestBed.inject(DOCUMENT).defaultView!.navigator;
    const ownDescriptor = Object.getOwnPropertyDescriptor(navigator, 'share');
    const share = jasmine.createSpy('share').and.resolveTo();
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    try {
      await fixture.componentInstance.chooseWhatsApp();
      expect(share).toHaveBeenCalledOnceWith({ text: title + '\n' + url });
      const cancelled = new Error('User cancelled');
      cancelled.name = 'AbortError';
      share.and.rejectWith(cancelled);
      await fixture.componentInstance.chooseWhatsApp();
      expect(fixture.componentInstance.shareError()).toBe('');
      share.and.rejectWith(new Error('Unavailable'));
      await fixture.componentInstance.chooseWhatsApp();
      expect(fixture.componentInstance.shareError()).toContain('Use the WhatsApp link');
    } finally {
      if (ownDescriptor) Object.defineProperty(navigator, 'share', ownDescriptor);
      else Reflect.deleteProperty(navigator, 'share');
    }
  });

  it('copies the link and confirms success', async () => {
    writeText.and.resolveTo();
    spyOnProperty(TestBed.inject(DOCUMENT).defaultView!.navigator, 'clipboard', 'get')
      .and.returnValue({ writeText } as unknown as Clipboard);
    fixture.nativeElement.querySelector('.copy-link').click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(writeText).toHaveBeenCalledOnceWith(url);
    expect(fixture.nativeElement.querySelector('.copy-status').textContent).toBe('Link copied.');
    fixture.componentRef.setInput('slug', 'another-article');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.copy-status').textContent).toBe('');
  });

  it('offers a selectable link when clipboard access is denied', async () => {
    writeText.and.rejectWith(new Error('Clipboard access denied'));
    spyOnProperty(TestBed.inject(DOCUMENT).defaultView!.navigator, 'clipboard', 'get')
      .and.returnValue({ writeText } as unknown as Clipboard);
    fixture.nativeElement.querySelector('.copy-link').click();
    await fixture.whenStable();
    fixture.detectChanges();
    const fallback = fixture.nativeElement.querySelector('input');
    expect(fallback.readOnly).toBeTrue();
    expect(fallback.value).toBe(url);
    expect(fixture.nativeElement.querySelector('.copy-status').textContent).toBe('Copy the link below.');
  });
});
