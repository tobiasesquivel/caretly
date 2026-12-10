import { expect, test } from '@playwright/test';
import { signIn } from './support';

test('an admin exports users to Excel and filters by role', async ({ page }) => {
  await signIn(page, 'admin@demo.clinica');
  await page.getByRole('link', { name: 'Usuarios' }).first().click();
  await page.getByRole('radio', { name: 'Especialistas' }).click();
  await expect(page.getByText('Lucía Fernández')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar Excel' }).click();
  expect((await download).suggestedFilename()).toBe('usuarios.xlsx');
});

test('an admin changes the brand color and the app follows it', async ({ page }) => {
  await signIn(page, 'admin@demo.clinica');
  await page.getByRole('link', { name: 'Configuración' }).first().click();
  await page.getByRole('button', { name: '#0F766E' }).click();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Cambios guardados')).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--brand').trim().toUpperCase(),
      ),
    )
    .toBe('#0F766E');
  await page.getByRole('button', { name: '#0A6CF1' }).click();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Cambios guardados').first()).toBeVisible();
});
