import { test, expect } from '../fixtures';
import { anApplication } from '../support/data';

/** What every page needs around its content: tags for browsers and shares, headers, a skip link. */
const PAGES = ['/', '/board', '/api', '/tests'];
const LIVE = 'https://applytrack.julietous.workers.dev';

test.describe('Page basics', () => {
  for (const path of PAGES) {
    test(`${path} has its canonical, description, theme and share tags`, async ({ page }) => {
      await page.goto(path);

      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', LIVE + path);
      await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /^.{70,200}$/);
      await expect(page.locator('meta[name=theme-color]')).toHaveCount(2);
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /.{20,}/);
      await expect(page.locator('link[rel=apple-touch-icon]')).toHaveAttribute('href', '/apple-touch-icon.png');
    });
  }

  test('pages and files carry the security headers', async ({ request }) => {
    for (const path of ['/', '/board', '/style.css', '/apple-touch-icon.png', '/does-not-exist']) {
      const headers = (await request.get(path)).headers();

      expect(headers['x-content-type-options'], path).toBe('nosniff');
      expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    }
  });

  test('the skip link jumps over the menu', async ({ page }) => {
    await page.goto('/api');
    const skip = page.getByRole('link', { name: 'Skip to content' });

    await skip.focus();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('main')).toBeFocused();
  });

  test('the overview links to the other apps, big enough to tap @mobile', async ({ page }) => {
    await page.goto('/');
    const link = page.getByRole('link', { name: 'More apps' });

    await expect(link).toHaveAttribute('href', 'https://apps.julietous.workers.dev/');
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  });

  test('on a 1440px screen no company, role, date or place on the board is cut off', async ({ board, api, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await api.seed(anApplication({ company: 'Havenlink Logistics', role: 'Senior QA Automation Engineer', location: 'Antwerp (remote)', appliedOn: '2026-11-30' }));
    await board.goto();
    await expect(board.row('Havenlink Logistics')).toBeVisible();

    const clipped = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('#apps-table th, #apps-table td:not(.row-actions)')]
        .filter((e) => e.offsetWidth > 1 && e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.textContent?.trim()),
    );

    expect(clipped).toEqual([]);
  });
});
