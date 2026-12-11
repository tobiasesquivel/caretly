import { expect, test } from '@playwright/test';
import { useSpanish } from './support';

test('the first visit is light on a dark device and respects a saved system preference', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.evaluate(() => localStorage.setItem('clinica.theme', 'system'));
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('a patient keeps the specialty chosen before signing in and can change it', async ({
  page,
}) => {
  await useSpanish(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'Especialidades' }).click();
  await expect(page.getByRole('button', { name: 'Anterior' })).toBeDisabled();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.getByRole('link', { name: /Pediatría/ })).toBeInViewport();
  await page.getByRole('button', { name: 'Anterior' }).click();
  await page.getByRole('link', { name: /Cardiología/ }).click();
  await page.getByLabel('Email').fill('sofia.martinez@demo.clinica');
  await page.getByLabel('Contraseña', { exact: true }).fill('Demo1234');
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Elegí un profesional' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Lucía Fernández/ })).toBeVisible();
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  await page.getByRole('button', { name: /Dermatología/ }).click();
  await expect(page.getByRole('button', { name: /Valentina Ruiz/ })).toBeVisible();
});

test('the welcome page can recover when the specialty list fails to load', async ({ page }) => {
  await useSpanish(page);
  await page.route('**/api/v1/specialties*', (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.goto('/');
  const specialties = page.locator('#especialidades');
  await expect(specialties.getByText('No se pudieron cargar las especialidades.')).toBeVisible();
  await specialties.getByRole('button', { name: 'Reintentar' }).click();
  await expect(specialties.getByRole('link', { name: /Cardiología/ })).toBeVisible();
});
