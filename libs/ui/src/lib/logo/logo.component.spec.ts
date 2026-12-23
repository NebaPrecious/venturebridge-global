import { TestBed } from '@angular/core/testing';
import { LogoComponent } from './logo.component';

describe('LogoComponent', () => {
  it('is an image with the given accessible name', () => {
    const fixture = TestBed.createComponent(LogoComponent);
    fixture.componentRef.setInput('label', 'VentureBridge Global');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('role')).toBe('img');
    expect(host.getAttribute('aria-label')).toBe('VentureBridge Global');
    expect(host.querySelectorAll('path')).toHaveLength(3);
  });
});
