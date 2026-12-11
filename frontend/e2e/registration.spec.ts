import { expect, test } from '@playwright/test';
import { latestCode, useSpanish } from './support';

test('a new patient registers, confirms the email code and lands in the app', async ({ page }) => {
  const stamp = Date.now();
  const email = `e2e.${stamp}@example.com`;
  await useSpanish(page);
  await page.goto('/registro');
  await page.getByRole('link', { name: /Soy paciente/ }).click();
  await page.getByLabel('Nombre').fill('Prueba');
  await page.getByLabel('Apellido').fill('Automática');
  await page.getByLabel('DNI').fill(String(stamp).slice(-8));
  await page.getByLabel('Fecha de nacimiento').fill('1990-05-10');
  await page.getByLabel('Obra social', { exact: true }).selectOption({ label: 'OSDE' });
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill('Prueba1234');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('Revisá tu email')).toBeVisible();

  const code = await latestCode(email);
  await page.getByLabel('Código de verificación 1').fill(code);
  await expect(page).toHaveURL(/\/app$/, { timeout: 15_000 });
  await expect(page.getByText(/Prueba/).first()).toBeVisible();
});
