import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

function mockSystemDark(matches: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }),
  });
}

describe('ThemeService', () => {
  const html = document.documentElement;

  beforeEach(() => {
    localStorage.clear();
    html.className = '';
    TestBed.resetTestingModule();
  });

  afterEach(() => jest.restoreAllMocks());

  it('follows a dark phone setting when nothing is stored', () => {
    mockSystemDark(true);
    const service = TestBed.inject(ThemeService);
    service.init();

    expect(service.preference()).toBe('system');
    expect(service.resolved()).toBe('dark');
    expect(html.classList.contains('vb-dark')).toBe(false);
    expect(html.classList.contains('vb-light')).toBe(false);
  });

  it('lets a stored light choice override a dark phone setting', () => {
    mockSystemDark(true);
    localStorage.setItem('vb.theme', 'light');
    const service = TestBed.inject(ThemeService);
    service.init();

    expect(service.resolved()).toBe('light');
    expect(html.classList.contains('vb-light')).toBe(true);
  });

  it('falls back to the phone setting when storage throws', () => {
    mockSystemDark(false);
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const service = TestBed.inject(ThemeService);

    expect(service.preference()).toBe('system');
    expect(service.resolved()).toBe('light');
  });

  it('stores and applies a chosen preference', () => {
    mockSystemDark(false);
    const service = TestBed.inject(ThemeService);
    service.init();
    service.setPreference('dark');

    expect(localStorage.getItem('vb.theme')).toBe('dark');
    expect(html.classList.contains('vb-dark')).toBe(true);
    expect(service.resolved()).toBe('dark');
  });
});
