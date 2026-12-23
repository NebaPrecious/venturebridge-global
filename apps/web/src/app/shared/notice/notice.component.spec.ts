import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoticeComponent, type NoticeTone } from './notice.component';

@Component({
  imports: [NoticeComponent],
  template: `<vb-notice [tone]="tone()"
    >Message <button vbNoticeAction type="button">Act</button></vb-notice
  >`,
})
class Host {
  readonly tone = signal<NoticeTone>('info');
}

describe('NoticeComponent', () => {
  function render(tone: NoticeTone): HTMLElement {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.tone.set(tone);
    fixture.detectChanges();
    const notice = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('vb-notice');
    if (!notice) throw new Error('No notice');
    return notice;
  }

  it.each([
    ['info', 'status', 'information-circle-outline'],
    ['neutral', 'status', 'information-circle-outline'],
    ['success', 'status', 'checkmark'],
    ['warning', 'alert', 'alert-circle-outline'],
    ['error', 'alert', 'close-circle-outline'],
  ] as const)('%s: role %s, icon %s', (tone, role, icon) => {
    const notice = render(tone);

    expect(notice.className).toContain(`notice notice-${tone}`);
    expect(notice.getAttribute('role')).toBe(role);
    const iconEl = notice.querySelector('ion-icon');
    expect((iconEl as unknown as { name: string }).name).toBe(icon);
    expect(iconEl?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the message and the action', () => {
    const notice = render('error');

    expect(notice.querySelector('.notice-text')?.textContent.trim()).toBe('Message');
    expect(notice.querySelector('.notice-body > button')?.textContent).toBe('Act');
  });
});
