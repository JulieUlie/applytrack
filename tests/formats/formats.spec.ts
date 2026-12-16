// Every page fits the most used phones, tablets and desktop screens (see formats.ts).
import { test, expect } from '../fixtures';
import { anApplication } from '../support/data';
import { FORMATS, expectFits, watchErrors } from './formats';

for (const f of FORMATS) {
  test.describe(f.name, () => {
    test.use(f.use);

    test('overview, board, add form, API and tests pages fit the screen', async ({ page, board, api }) => {
      const errors = watchErrors(page);
      for (const status of ['applied', 'interview', 'offer'] as const) await api.seed(anApplication({ status }));

      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectFits(page, f.touch, '/');

      await board.goto();
      await expect(board.table).toBeVisible();
      await expectFits(page, f.touch, '/board');

      await board.openAddForm();
      await expectFits(page, f.touch, '/board, add form open');
      const box = (await board.dialog.boundingBox())!;
      expect(box.y + box.height, 'the add form is not taller than the screen').toBeLessThanOrEqual(page.viewportSize()!.height + 1);

      for (const path of ['/api', '/tests']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectFits(page, f.touch, path);
      }
      expect(errors).toEqual([]);
    });
  });
}
