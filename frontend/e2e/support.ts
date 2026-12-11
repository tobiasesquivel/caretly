import { Page, expect } from '@playwright/test';

export async function useSpanish(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('clinica.language', 'es');
    } catch {}
  });
  await page.route('**/api/v1/auth/**', async (route) => {
    const response = await route.fetch();
    if (!(response.headers()['content-type'] ?? '').includes('json')) {
      await route.fulfill({ response });
      return;
    }
    const body = await response.json();
    for (const me of [body, body?.me]) {
      if (me && typeof me === 'object' && 'language' in me) {
        me.language = 'es';
      }
    }
    await route.fulfill({ response, json: body });
  });
}

export async function signIn(page: Page, email: string, password = 'Demo1234'): Promise<void> {
  await useSpanish(page);
  await page.goto('/ingresar');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await expect(page).toHaveURL(/\/app$/);
}

export async function latestCode(to: string): Promise<string> {
  const mailpit = process.env['MAILPIT_URL'] ?? 'http://localhost:8025';
  for (let attempt = 0; attempt < 30; attempt++) {
    const response = await fetch(
      `${mailpit}/api/v1/search?query=${encodeURIComponent('to:' + to)}`,
    );
    const body = (await response.json()) as { messages: { ID: string }[] };
    if (body.messages?.length) {
      const message = await (
        await fetch(`${mailpit}/api/v1/message/${body.messages[0].ID}`)
      ).json();
      const match = /(\d{6})/.exec(message.Text as string);
      if (match) return match[1];
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error('No verification email for ' + to);
}
