import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.BASE_URL ?? 'http://localhost:4300';
const mailpit = process.env.MAILPIT_URL ?? 'http://localhost:8025';
const out = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'artifacts', 'haptics');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const results = [];
const report = (name, ok, detail) => {
  const row = { name, result: ok ? 'PASS' : 'FAIL', ...detail };
  results.push(row);
  console.log(JSON.stringify(row));
};

async function open({ mobile = true, theme = 'light', reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    reducedMotion,
  });
  await context.addInitScript((theme) => {
    localStorage.setItem('clinica.theme', theme);
    localStorage.setItem('clinica.language', 'es');
    window.__vibrations = [];
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: (pattern) => {
        window.__vibrations.push(pattern);
        return true;
      },
    });
  }, theme);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      !m.text().startsWith('AbortError: Transition was skipped') &&
      !m.text().includes('status of 4') &&
      errors.push(m.text()),
  );
  return { context, page, errors };
}

const vibrations = (page) => page.evaluate(() => window.__vibrations);

async function latestCode(to) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const search = await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent('to:' + to)}`);
    const body = await search.json();
    if (body.messages?.length) {
      const message = await (
        await fetch(`${mailpit}/api/v1/message/${body.messages[0].ID}`)
      ).json();
      const match = /(\d{6})/.exec(message.Text);
      if (match) return match[1];
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error('No verification email for ' + to);
}

async function register(page) {
  const stamp = Date.now();
  const email = `haptics.${stamp}@example.com`;
  await page.goto(base + '/registro');
  await page.getByRole('link', { name: /Soy paciente/ }).click();
  await page.getByLabel('Nombre').fill('Vibra');
  await page.getByLabel('Apellido').fill('Prueba');
  await page.getByLabel('DNI').fill(String(stamp).slice(-8));
  await page.getByLabel('Fecha de nacimiento').fill('1990-05-10');
  await page.getByLabel('Obra social', { exact: true }).selectOption({ label: 'OSDE' });
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill('Prueba1234');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.getByText('Revisá tu email').waitFor();
  return email;
}

async function typeCode(page, code) {
  await page.getByLabel('Código de verificación 1').fill(code);
}

async function book(page) {
  await page.goto(base + '/app/pedir-turno');
  await page.getByRole('button', { name: /Dermatología/ }).click();
  await page.getByRole('button', { name: /Valentina Ruiz/ }).click();
  await page.locator('[role=option]:not([disabled])').last().click();
  await page.locator('button.tabular:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Confirmar turno' }).click();
  await page.getByRole('heading', { name: '¡Turno pedido!' }).waitFor();
}

{
  const { context, page, errors } = await open();
  const email = await register(page);
  await typeCode(page, '000000');
  await page.locator('p.text-danger', { hasText: /\S/ }).waitFor();
  const rejected = await vibrations(page);
  report(
    'código incorrecto: tres pulsos con la sacudida',
    JSON.stringify(rejected) === '[[40,50,40,50,40]]',
    {
      calls: rejected,
    },
  );

  await typeCode(page, await latestCode(email));
  await page.waitForURL(/\/app$/, { timeout: 15000 });
  const accepted = await vibrations(page);
  report('código correcto: doble toque', JSON.stringify(accepted.at(-1)) === '[12,70,12]', {
    calls: accepted,
  });

  await book(page);
  const booked = await vibrations(page);
  report('turno reservado: toque corto', JSON.stringify(booked.at(-1)) === '[14]', {
    calls: booked,
  });
  await page.screenshot({ path: join(out, 'haptics-booked-light-mobile.png') });

  await page.goto(base + '/app/perfil/preferencias');
  const content = page.locator('#contenido');
  await content.getByRole('switch', { name: 'Vibración' }).waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(out, 'preferences-light-mobile.png') });
  await content.getByRole('radio', { name: 'Oscuro' }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(out, 'preferences-dark-mobile.png') });
  await content.getByRole('switch', { name: 'Vibración' }).click();
  const stored = await page.evaluate(() => localStorage.getItem('clinica.haptics'));
  const before = (await vibrations(page)).length;
  await book(page);
  const after = (await vibrations(page)).length;
  report('apagada en Preferencias: no vibra y se recuerda', stored === 'off' && after === before, {
    stored,
    before,
    after,
  });
  report('consola sin errores (celular)', errors.length === 0, { errors });
  await context.close();
}

{
  const { context, page } = await open({ reducedMotion: 'reduce' });
  await register(page);
  await typeCode(page, '000000');
  await page.locator('p.text-danger', { hasText: /\S/ }).waitFor();
  const calls = await vibrations(page);
  report('movimiento reducido: no vibra', calls.length === 0, { calls });
  await context.close();
}

{
  const { context, page } = await open({ mobile: false });
  await page.goto(base + '/ingresar');
  await page.getByLabel('Email').fill('sofia.martinez@demo.clinica');
  await page.getByLabel('Contraseña', { exact: true }).fill('Demo1234');
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await page.waitForURL('**/app');
  await page.goto(base + '/app/perfil/preferencias');
  await page.locator('#contenido').getByText('Apariencia').waitFor();
  await page.waitForTimeout(600);
  const shown = await page.locator('#contenido').getByRole('switch', { name: 'Vibración' }).count();
  await page.screenshot({ path: join(out, 'preferences-light.png') });
  report('escritorio sin pantalla táctil: la opción no aparece', shown === 0, { shown });
  await context.close();
}

writeFileSync(join(out, 'haptics.json'), JSON.stringify(results, null, 2));
await browser.close();
