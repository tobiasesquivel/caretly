import { Page, expect, test } from '@playwright/test';
import { signIn } from './support';

async function pickLastDay(page: Page): Promise<void> {
  const day = page.locator('[role=option]:not([disabled])').last();
  await day.click();
  await expect(day).toHaveAttribute('aria-selected', 'true');
}

test('a patient books an appointment and then cancels it', async ({ page }) => {
  await signIn(page, 'ana.garcia@demo.clinica');
  await page.getByRole('link', { name: 'Pedir turno' }).first().click();
  await page.getByRole('button', { name: /Dermatología/ }).click();
  await page.getByRole('button', { name: /Valentina Ruiz/ }).click();
  await pickLastDay(page);
  const slot = page.locator('button.tabular:not([disabled])').last();
  const time = (await slot.innerText()).trim();
  await slot.click();
  await expect(page.getByText('Revisá tu turno')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar turno' }).click();
  await expect(page.getByRole('heading', { name: '¡Turno pedido!' })).toBeVisible();

  await page.getByRole('link', { name: 'Ver mis turnos' }).click();
  await page.getByPlaceholder(/Buscar por nombre/).fill('Valentina');
  const rows = page
    .locator('app-appointment-row', { hasText: time })
    .filter({ hasText: 'Dermatología' });
  const pending = rows.filter({ hasText: 'Pendiente' });
  const cancelled = rows.filter({ hasText: 'Cancelado' });
  await expect(pending).toHaveCount(1);
  const cancelledBefore = await cancelled.count();
  await pending.click();
  await page.getByRole('button', { name: 'Cancelar turno' }).click();
  await page.getByLabel('Motivo').fill('Prueba automática de cancelación');
  await page.getByRole('button', { name: 'Cancelar turno' }).last().click();
  await expect(page.getByText('Turno cancelado').first()).toBeVisible();
  await expect(pending).toHaveCount(0);
  await expect(cancelled).toHaveCount(cancelledBefore + 1);
});

test('the same time cannot be booked twice', async ({ browser }) => {
  const first = await browser.newPage();
  const second = await browser.newPage();
  await signIn(first, 'diego.romero@demo.clinica');
  await signIn(second, 'micaela.torres@demo.clinica');
  const times: string[] = [];
  for (const page of [first, second]) {
    await page.goto('/app/pedir-turno');
    await page.getByRole('button', { name: /Neurología/ }).click();
    await page.getByRole('button', { name: /Joaquín Álvarez/ }).click();
    await pickLastDay(page);
    const slot = page.locator('button.tabular:not([disabled])').first();
    times.push((await slot.innerText()).trim());
    await slot.click();
  }
  expect(times[0]).toBe(times[1]);
  await first.getByRole('button', { name: 'Confirmar turno' }).click();
  await expect(first.getByRole('heading', { name: '¡Turno pedido!' })).toBeVisible();
  await second.getByRole('button', { name: 'Confirmar turno' }).click();
  await expect(
    second.getByText(/Alguien acaba de tomar ese horario|Ese horario ya no está disponible/),
  ).toBeVisible();
  await expect(second.getByRole('button', { name: times[1], exact: true })).toBeDisabled();
  await expect(second.getByRole('button', { name: 'Confirmar turno' })).toBeHidden();
});
