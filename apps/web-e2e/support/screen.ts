import { type Page, expect } from '@playwright/test';

/** Fails if the page, or the scrolling area of ion-content, is wider than the 360 px screen. */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(async () => {
    const content = document.querySelector('ion-content') as
      (HTMLElement & { getScrollElement(): Promise<HTMLElement> }) | null;
    const inner = content ? await content.getScrollElement() : null;
    return {
      page: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      content: inner ? Math.max(0, inner.scrollWidth - inner.clientWidth) : 0,
    };
  });
  expect(overflow).toEqual({ page: 0, content: 0 });
}
