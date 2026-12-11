import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { login } from './login.mjs';

const base = process.env.BASE_URL ?? 'http://localhost:4300';
const out = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'artifacts', 'theme-switch');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  args: process.argv.includes('--software')
    ? []
    : ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
});

const results = [];
function report(name, pass, detail) {
  const line = { name, result: pass ? 'PASS' : 'FAIL', ...detail };
  results.push(line);
  console.log(JSON.stringify(line));
}

async function open({
  mobile = false,
  reducedMotion = 'no-preference',
  noViewTransitions = false,
}) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: 'light',
    reducedMotion,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
  });
  await context.addInitScript((noVt) => {
    localStorage.setItem('clinica.theme', 'light');
    if (noVt) delete Document.prototype.startViewTransition;
    window.__frames = [];
    window.__recording = false;
    let last = 0;
    const tick = (now) => {
      if (window.__recording && last) window.__frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, noViewTransitions);
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await login(page, base, 'sofia.martinez@demo.clinica');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  return { context, page, errors };
}

async function switchTheme(page, label, shots) {
  await page.evaluate(() => Object.assign(window, { __frames: [], __recording: true }));
  const radio = page.getByRole('radio', { name: label, exact: true }).filter({ visible: true });
  await radio.click();
  for (const [ms, file] of shots) {
    await page.waitForTimeout(ms);
    await page.screenshot({ path: join(out, file) });
  }
  await page.waitForFunction(
    () => !document.documentElement.hasAttribute('data-theme-switch'),
    null,
    {
      timeout: 3000,
    },
  );
  await page.waitForTimeout(150);
  const frames = await page.evaluate(() => {
    window.__recording = false;
    return window.__frames;
  });
  const sorted = [...frames].sort((a, b) => a - b);
  return {
    theme: await page.evaluate(() => document.documentElement.dataset.theme),
    frames: frames.length,
    p50: +sorted[Math.floor(sorted.length / 2)]?.toFixed(1),
    over20ms: frames.filter((f) => f > 20).length,
    worst: +Math.max(0, ...frames).toFixed(1),
  };
}

async function popoverVisible(page) {
  return page.evaluate(() => {
    const menu = document.querySelector('.account-popover');
    return !!menu && menu.matches(':popover-open');
  });
}

{
  const { context, page, errors } = await open({});
  await page.locator('[popovertarget="account-menu"]').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, 'desktop-0-light.png') });
  const dark = await switchTheme(page, 'Oscuro', [
    [60, 'desktop-1-reveal-early.png'],
    [60, 'desktop-2-reveal-mid.png'],
  ]);
  await page.screenshot({ path: join(out, 'desktop-3-dark.png') });
  report(
    'escritorio: popover → Oscuro',
    dark.theme === 'dark' && (await popoverVisible(page)),
    dark,
  );
  const system = await switchTheme(page, 'Sistema', [[90, 'desktop-4-system-mid.png']]);
  report('escritorio: popover → Sistema (claro)', system.theme === 'light', system);
  const light1 = await switchTheme(page, 'Oscuro', []);
  const light = await switchTheme(page, 'Claro', [[90, 'desktop-5-light-mid.png']]);
  report('escritorio: popover → Claro', light1.theme === 'dark' && light.theme === 'light', light);
  const systemCut = await page.evaluate(() => {
    const radio = [...document.querySelectorAll('.account-popover [role=radio]')].find((r) =>
      r.textContent.includes('Sistema'),
    );
    return radio.scrollWidth > radio.clientWidth;
  });
  report('escritorio: "Sistema" entra entero', !systemCut, {});

  await page.locator('[popovertarget="account-menu"]').click();
  await page.goto(base + '/app/perfil/preferencias');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
  await page.getByRole('radio', { name: 'Oscuro', exact: true }).click();
  await page.waitForTimeout(80);
  await page.locator('aside nav').getByRole('link', { name: 'Inicio', exact: true }).click();
  await page.waitForURL('**/app');
  await page.waitForTimeout(900);
  const afterNav = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    flag: document.documentElement.getAttribute('data-theme-switch'),
  }));
  report('tema y luego navegar', afterNav.theme === 'dark' && afterNav.flag === null, afterNav);
  await page.screenshot({ path: join(out, 'desktop-6-theme-then-nav.png') });

  await page.goto(base + '/app/perfil/preferencias');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
  await page.locator('aside nav').getByRole('link', { name: 'Inicio', exact: true }).click();
  await page.waitForTimeout(40);
  await page.locator('[popovertarget="account-menu"]').click();
  await page.getByRole('radio', { name: 'Claro', exact: true }).filter({ visible: true }).click();
  await page.waitForTimeout(900);
  const navThenTheme = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    flag: document.documentElement.getAttribute('data-theme-switch'),
    path: location.pathname,
  }));
  report(
    'navegar y luego tema',
    navThenTheme.theme === 'light' && navThenTheme.flag === null && navThenTheme.path === '/app',
    navThenTheme,
  );
  report('escritorio: consola sin errores', errors.length === 0, { errors });
  await context.close();
}

{
  const { context, page, errors } = await open({ mobile: true });
  await page.locator('header button').last().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(out, 'mobile-0-light.png') });
  const dark = await switchTheme(page, 'Oscuro', [
    [60, 'mobile-1-reveal-early.png'],
    [60, 'mobile-2-reveal-mid.png'],
  ]);
  await page.screenshot({ path: join(out, 'mobile-3-dark.png') });
  const sheetOpen = await page.evaluate(() => !!document.querySelector('dialog.sheet[open]'));
  report('móvil: hoja → Oscuro', dark.theme === 'dark' && sheetOpen, dark);
  const system = await switchTheme(page, 'Sistema', [[90, 'mobile-4-system-mid.png']]);
  report('móvil: hoja → Sistema (claro)', system.theme === 'light', system);
  report('móvil: consola sin errores', errors.length === 0, { errors });
  await context.close();
}

for (const [name, options] of [
  ['movimiento reducido', { reducedMotion: 'reduce' }],
  ['sin View Transitions', { noViewTransitions: true }],
]) {
  const { context, page, errors } = await open(options);
  await page.locator('[popovertarget="account-menu"]').click();
  await page.waitForTimeout(400);
  const before = errors.splice(0);
  if (before.length)
    console.log(JSON.stringify({ name: `${name}: errores antes del cambio`, before }));
  await page.getByRole('radio', { name: 'Oscuro', exact: true }).filter({ visible: true }).click();
  const state = await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() =>
          resolve({
            theme: document.documentElement.dataset.theme,
            transition: document.documentElement.hasAttribute('data-theme-switch'),
          }),
        ),
      ),
  );
  report(
    `${name}: cambio instantáneo`,
    state.theme === 'dark' && !state.transition && errors.length === 0,
    { ...state, errors },
  );
  await context.close();
}

writeFileSync(join(out, 'theme-switch.json'), JSON.stringify(results, null, 2));
await browser.close();
process.exitCode = results.every((r) => r.result === 'PASS') ? 0 : 1;
