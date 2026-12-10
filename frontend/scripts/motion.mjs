import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { login } from './login.mjs';

const base = process.env.BASE_URL ?? 'http://localhost:4300';
const out = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'artifacts', 'motion');
mkdirSync(out, { recursive: true });
const mobile = process.argv.includes('--mobile');

const browser = await chromium.launch({
  args: process.argv.includes('--software')
    ? []
    : ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
});
const context = await browser.newContext({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  isMobile: mobile,
  hasTouch: mobile,
  locale: 'es-AR',
  timezoneId: 'America/Argentina/Buenos_Aires',
});
await context.addInitScript(() => {
  window.__motion = { frames: [], shifts: [], recording: false };
  let last = 0;
  const tick = (now) => {
    if (window.__motion.recording && last) window.__motion.frames.push(now - last);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (window.__motion.recording && !entry.hadRecentInput)
        window.__motion.shifts.push(entry.value);
    }
  }).observe({ type: 'layout-shift', buffered: false });
});
if (process.env.EXTRA_CSS) {
  await context.addInitScript((css) => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.append(style);
    });
  }, process.env.EXTRA_CSS);
}
const page = await context.newPage();

async function measure(name, action, settle = 900) {
  await page.evaluate(() =>
    Object.assign(window.__motion, { frames: [], shifts: [], recording: true }),
  );
  await action();
  await page.waitForTimeout(settle);
  const { frames, shifts } = await page.evaluate(() => {
    window.__motion.recording = false;
    return window.__motion;
  });
  const sorted = [...frames].sort((a, b) => a - b);
  const result = {
    name,
    frames: frames.length,
    p50: +sorted[Math.floor(sorted.length * 0.5)]?.toFixed(1),
    p95: +sorted[Math.floor(sorted.length * 0.95)]?.toFixed(1),
    worst: +Math.max(...frames).toFixed(1),
    over33ms: frames.filter((f) => f > 33.4).length,
    slowAt: frames.flatMap((f, i) =>
      f > 33.4 ? [Math.round(frames.slice(0, i).reduce((a, b) => a + b, 0))] : [],
    ),
    cls: +shifts.reduce((s, v) => s + v, 0).toFixed(4),
  };
  console.log(JSON.stringify(result));
  return result;
}

const results = [];
const nav = mobile ? 'nav.fixed' : 'aside nav';

await login(page, base, 'admin@demo.clinica');
await page.waitForTimeout(1200);
for (const visit of ['primera visita', 'en caliente']) {
  for (const label of ['Turnos', 'Usuarios', 'Informes', 'Configuración', 'Inicio']) {
    results.push(
      await measure(
        `ruta → ${label} (${visit})`,
        () => page.locator(nav).getByRole('link', { name: label, exact: true }).click(),
        1200,
      ),
    );
  }
}
await page.goto(base + '/app/turnos');
await page.waitForLoadState('networkidle');
await page.waitForTimeout(800);
results.push(
  await measure('segmentado → Anteriores', () =>
    page.getByRole('radio', { name: 'Anteriores' }).click(),
  ),
);
await page.waitForLoadState('networkidle');
results.push(
  await measure('abrir hoja de turno', () =>
    page.locator('app-appointment-row button').first().click(),
  ),
);
results.push(await measure('cerrar hoja con Escape', () => page.keyboard.press('Escape')));

await page.goto(base + '/app/pedir-turno');
await page.waitForLoadState('networkidle');
await page.waitForTimeout(800);
results.push(
  await measure('reserva: elegir paciente', () =>
    page.locator('main button:has(app-avatar)').first().click(),
  ),
);
await page.waitForLoadState('networkidle');
results.push(
  await measure('reserva: elegir especialidad', () =>
    page
      .getByRole('button', { name: /Dermatología/ })
      .first()
      .click(),
  ),
);

await page.goto(base + '/app/configuracion');
await page.waitForLoadState('networkidle');
await page.waitForTimeout(800);
results.push(
  await measure('tema oscuro', () =>
    page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
    }),
  ),
);

writeFileSync(
  join(out, `motion-${mobile ? 'mobile' : 'desktop'}.json`),
  JSON.stringify(results, null, 2),
);
await browser.close();
