import { expect, test } from '@playwright/test';
import { signIn } from './support';

test('a specialist confirms a pending appointment from the list', async ({ browser, page }) => {
  const patient = await browser.newPage();
  await signIn(patient, 'ana.garcia@demo.clinica');
  await patient.goto('/app/pedir-turno');
  await patient.getByRole('button', { name: /Pediatría/ }).click();
  await patient.getByRole('button', { name: /Martín Gómez/ }).click();
  const day = patient.locator('[role=option]:not([disabled])').last();
  await day.click();
  await expect(day).toHaveAttribute('aria-selected', 'true');
  await patient.locator('button.tabular:not([disabled])').last().click();
  await patient.getByRole('button', { name: 'Confirmar turno' }).click();
  await expect(patient.getByRole('heading', { name: '¡Turno pedido!' })).toBeVisible();
  await patient.close();

  await signIn(page, 'martin.gomez@demo.clinica');
  await page.getByRole('link', { name: 'Turnos' }).first().click();
  await page.getByRole('radio', { name: 'Pendiente' }).click();
  const row = page.locator('app-appointment-row').first();
  await row.click();
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(page.getByText('Turno confirmado').first()).toBeVisible();
});

test('a specialist sees the clinical history of a patient', async ({ page }) => {
  await signIn(page, 'lucia.fernandez@demo.clinica');
  await page.getByRole('link', { name: 'Pacientes' }).first().click();
  await page.locator('a[href^="/app/pacientes/"]').first().click();
  await expect(page.getByText('Historia clínica').first()).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar PDF' }).click();
  expect((await download).suggestedFilename()).toMatch(/^historia-clinica-.*\.pdf$/);
});
