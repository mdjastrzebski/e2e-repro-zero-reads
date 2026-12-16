import { expect, test } from 'e2e';

test('the text on screen is visible', async ({ screen }) => {
  await expect(screen.getByText('Ready')).toBeVisible();
});
