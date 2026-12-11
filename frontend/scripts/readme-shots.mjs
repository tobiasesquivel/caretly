import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { login } from './login.mjs';

const base = process.env.BASE_URL ?? 'http://localhost:4300';
const out = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'docs', 'screenshots');
mkdirSync(out, { recursive: true });

const accounts = {
  patient: 'sofia.martinez@demo.clinica',
  specialist: 'lucia.fernandez@demo.clinica',
  admin: 'admin@demo.clinica',
};

async function toSlots(page) {
  await page
    .getByRole('button', { name: /Dermatología/ })
    .first()
    .click();
  await page.locator('main .card.pressable:has(app-avatar)').first().waitFor();
  await page.waitForTimeout(500);
  await page.locator('main .card.pressable:has(app-avatar)').first().click();
  await page.locator('[role="listbox"] [role="option"]:not([disabled])').first().waitFor();
}

const pages = [
  { name: 'welcome', route: '/' },
  { name: 'login', route: '/ingresar' },
  { name: 'dashboard-patient', as: 'patient', route: '/app' },
  { name: 'dashboard-admin', as: 'admin', route: '/app' },
  { name: 'appointments', as: 'specialist', route: '/app/turnos' },
  { name: 'booking', as: 'patient', route: '/app/pedir-turno', then: toSlots },
  { name: 'schedule', as: 'specialist', route: '/app/agenda' },
  { name: 'history', as: 'patient', route: '/app/mi-historia' },
  { name: 'reports', as: 'admin', route: '/app/informes' },
  { name: 'settings', as: 'admin', route: '/app/configuracion' },
];

const darkSamples = new Set(['dashboard-patient', 'reports']);

const desktop = pages.flatMap((shot) =>
  (darkSamples.has(shot.name) ? ['light', 'dark'] : ['light']).map((theme) => ({
    ...shot,
    theme,
    file: `${shot.name}-${theme}`,
  })),
);

const mobile = [
  { file: 'mobile-dashboard-light', as: 'patient', route: '/app', theme: 'light' },
  {
    file: 'mobile-booking-light',
    as: 'patient',
    route: '/app/pedir-turno',
    theme: 'light',
    then: toSlots,
  },
  { file: 'mobile-appointments-light', as: 'patient', route: '/app/turnos', theme: 'light' },
];

const browser = await chromium.launch({
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
});

async function capture(shot, isMobile) {
  const context = await browser.newContext({
    viewport: isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: isMobile ? 2 : 1,
    isMobile,
    hasTouch: isMobile,
    colorScheme: shot.theme,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
  });
  await context.addInitScript((theme) => {
    localStorage.setItem('clinica.theme', theme);
    localStorage.setItem('clinica.language', 'es');
  }, shot.theme);
  const page = await context.newPage();
  if (shot.as) await login(page, base, accounts[shot.as]);
  await page.goto(base + shot.route);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1200);
  if (shot.then) {
    await shot.then(page);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200);
  }
  await page.addStyleTag({
    content: 'html { scrollbar-gutter: auto; } * { caret-color: transparent; }',
  });
  await page.mouse.move(0, 0);
  await page.screenshot({ path: join(out, `${shot.file}.png`) });
  console.log('shot', shot.file);
  await context.close();
}

for (const shot of desktop) await capture(shot, false);
for (const shot of mobile) await capture(shot, true);
await browser.close();
