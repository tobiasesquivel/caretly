import { expect, test } from '@playwright/test';
import { signIn } from './support';

test('the mobile tab bar navigates and the page never scrolls sideways', async ({ page }) => {
  await signIn(page, 'sofia.martinez@demo.clinica');
  const tabs = page.getByRole('navigation').last();
  await tabs.getByRole('link', { name: 'Turnos' }).click();
  await expect(page).toHaveURL(/\/app\/turnos/);
  await tabs.getByRole('link', { name: 'Pedir turno' }).click();
  await expect(page.getByRole('heading', { name: 'Pedir turno' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
