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

  it('copies the link and confirms success', async () => {
    writeText.and.resolveTo();
    spyOnProperty(TestBed.inject(DOCUMENT).defaultView!.navigator, 'clipboard', 'get')
      .and.returnValue({ writeText } as unknown as Clipboard);
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(writeText).toHaveBeenCalledOnceWith(url);
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toBe('Link copied.');
    fixture.componentRef.setInput('slug', 'another-article');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toBe('');
  });

  it('offers a selectable link when clipboard access is denied', async () => {
    writeText.and.rejectWith(new Error('Clipboard access denied'));
    spyOnProperty(TestBed.inject(DOCUMENT).defaultView!.navigator, 'clipboard', 'get')
      .and.returnValue({ writeText } as unknown as Clipboard);
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    fixture.detectChanges();
    const fallback = fixture.nativeElement.querySelector('input');
    expect(fallback.readOnly).toBeTrue();
    expect(fallback.value).toBe(url);
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toBe('Copy the link below.');
  });
});
