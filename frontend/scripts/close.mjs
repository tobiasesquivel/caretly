import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { login } from './login.mjs';

const base = process.env.BASE_URL ?? 'http://localhost:4300';
const out =
  process.env.OUT ??
  join(
    import.meta.dirname,
    '..',
    '..',
    'artifacts',
    process.argv.includes('--no-overlay') ? 'close-no-overlay' : 'close',
  );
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

async function open({ mobile = false, reducedMotion = 'no-preference', as, theme = 'light' }) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: 'light',
    reducedMotion,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
  });
  await context.addInitScript(
    ({ theme, noOverlay }) => {
      localStorage.setItem('clinica.theme', theme);
      if (noOverlay) {
        const supports = CSS.supports.bind(CSS);
        CSS.supports = (...args) => (args[0] === 'overlay' ? false : supports(...args));
      }
      window.__frames = [];
      window.__recording = false;
      window.__shift = 0;
      let last = 0;
      const tick = (now) => {
        if (window.__recording && last) window.__frames.push(now - last);
        last = now;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (window.__recording && !entry.hadRecentInput) window.__shift += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: false });
    },
    { theme, noOverlay: process.argv.includes('--no-overlay') },
  );
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  if (as) {
    await login(page, base, as);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);
  } else {
    await page.goto(base + '/ingresar');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(600);
  }
  return { context, page, errors };
}

async function record(page) {
  await page.evaluate(() => Object.assign(window, { __frames: [], __recording: true, __shift: 0 }));
}

async function stop(page) {
  const { frames, shift } = await page.evaluate(() => {
    window.__recording = false;
    return { frames: window.__frames, shift: window.__shift };
  });
  const sorted = [...frames].sort((a, b) => a - b);
  return {
    frames: frames.length,
    p50: +(sorted[Math.floor(sorted.length / 2)] ?? 0).toFixed(1),
    over20ms: frames.filter((f) => f > 20).length,
    worst: +Math.max(0, ...frames).toFixed(1),
    layoutShift: +shift.toFixed(4),
  };
}

function surfaceState(selector) {
  const el = document.querySelector(selector);
  if (!el) return { present: false };
  const style = getComputedStyle(el);
  const backdrop = el.tagName === 'DIALOG' ? getComputedStyle(el, '::backdrop') : null;
  return {
    present: true,
    display: style.display,
    opacity: +(+style.opacity).toFixed(3),
    translate: style.translate,
    scale: style.scale,
    text: (el.textContent ?? '').trim().length,
    backdrop: backdrop?.backgroundColor ?? null,
    focus: document.activeElement?.hasAttribute('data-trigger') ?? false,
  };
}

async function markTrigger(locator) {
  await locator.evaluate((el) => {
    document.querySelectorAll('[data-trigger]').forEach((e) => e.removeAttribute('data-trigger'));
    el.setAttribute('data-trigger', '');
  });
}

async function closeAndMeasure(page, { selector: kind, act, shots = [], label }) {
  await page.evaluate((sel) => {
    document.querySelectorAll('[data-measured]').forEach((e) => e.removeAttribute('data-measured'));
    document.querySelector(`${sel}:is([open], :popover-open)`)?.setAttribute('data-measured', '');
  }, kind);
  const selector = '[data-measured]';
  await record(page);
  await page.evaluate(() => {
    const start = performance.now();
    window.__hiddenAt = null;
    const watch = () => {
      const el = document.querySelector('[data-measured]');
      const style = el && getComputedStyle(el);
      const box = el?.getBoundingClientRect();
      if (!el || style.display === 'none' || +style.opacity < 0.01 || box.top >= innerHeight - 1) {
        window.__hiddenAt = Math.round(performance.now() - start);
        return;
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  const started = Date.now();
  await act();
  const mid = [];
  let elapsed = 0;
  for (const [ms, file] of shots) {
    await page.waitForTimeout(ms);
    elapsed += ms;
    mid.push({ at: elapsed, ...(await page.evaluate(surfaceState, selector)) });
    await page.screenshot({ path: join(out, file) });
  }
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      return !el || getComputedStyle(el).display === 'none';
    },
    selector,
    { timeout: 3000 },
  );
  const removed = Date.now() - started;
  await page.waitForTimeout(120);
  const stats = await stop(page);
  const end = await page.evaluate(surfaceState, selector);
  const gone = await page.evaluate(() => window.__hiddenAt);
  return { label, gone, removed, mid, end, ...stats };
}

const sheet = 'dialog.sheet';
const popover = '.account-popover';

function midCloseOk(m, { text = true } = {}) {
  return m.present && m.display !== 'none' && (!text || m.text > 20);
}

{
  const { context, page, errors } = await open({ as: 'sofia.martinez@demo.clinica' });
  const trigger = page.locator('[popovertarget="account-menu"]');

  for (const [how, act] of [
    ['Escape', () => page.keyboard.press('Escape')],
    ['clic afuera', () => page.mouse.click(900, 450)],
    ['clic en el botón', () => trigger.click()],
  ]) {
    await markTrigger(trigger);
    await trigger.click();
    await page.waitForTimeout(450);
    const slug = how.replaceAll(' ', '-').toLowerCase();
    const r = await closeAndMeasure(page, {
      selector: popover,
      act,
      shots: [[60, `desktop-popover-${slug}-mid.png`]],
      label: how,
    });
    report(
      `escritorio: menú de cuenta se cierra con ${how}`,
      midCloseOk(r.mid[0]) && r.gone < 600,
      r,
    );
    report(
      `escritorio: menú de cuenta devuelve el foco (${how})`,
      how === 'clic afuera' || r.end.focus,
      { focus: r.end.focus },
    );
  }

  await trigger.click();
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);
  await trigger.click();
  await page.waitForTimeout(450);
  const reopened = await page.evaluate(surfaceState, popover);
  report(
    'escritorio: menú reabierto a mitad del cierre queda abierto',
    reopened.display !== 'none' && reopened.opacity === 1,
    reopened,
  );
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  await trigger.click();
  await page.waitForTimeout(450);
  await page.getByRole('radio', { name: 'Oscuro', exact: true }).filter({ visible: true }).click();
  await page.waitForTimeout(120);
  const themed = await closeAndMeasure(page, {
    selector: popover,
    act: () => page.keyboard.press('Escape'),
    shots: [
      [40, 'desktop-popover-theme-close-1.png'],
      [120, 'desktop-popover-theme-close-2.png'],
    ],
    label: 'Escape durante el círculo del tema',
  });
  await page.waitForTimeout(700);
  const after = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    flag: document.documentElement.getAttribute('data-theme-switch'),
  }));
  await page.screenshot({ path: join(out, 'desktop-popover-theme-close-3-end.png') });
  report(
    'escritorio: cerrar el menú durante el cambio de tema',
    after.theme === 'dark' && after.flag === null && themed.end.display === 'none',
    { ...themed, ...after },
  );
  await page.evaluate(() => localStorage.setItem('clinica.theme', 'light'));

  await page.goto(base + '/app/turnos');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  const row = page.locator('app-appointment-row button').first();
  for (const [how, act] of [
    ['Escape', () => page.keyboard.press('Escape')],
    ['clic en el fondo', () => page.mouse.click(30, 450)],
    ['botón cerrar', () => page.locator(`${sheet}[open] button[aria-label="Cerrar"]`).click()],
  ]) {
    await markTrigger(row);
    await row.click();
    await page.waitForTimeout(700);
    const slug = how.replaceAll(' ', '-').toLowerCase();
    const r = await closeAndMeasure(page, {
      selector: sheet,
      act,
      shots: [
        [40, `desktop-sheet-${slug}-mid-1.png`],
        [50, `desktop-sheet-${slug}-mid-2.png`],
      ],
      label: how,
    });
    report(
      `escritorio: hoja de turno se cierra con ${how} y conserva el contenido`,
      midCloseOk(r.mid[0]) && r.mid[0].opacity < 1 && r.gone < 700,
      r,
    );
    report(`escritorio: hoja devuelve el foco a la fila (${how})`, r.end.focus, {
      focus: r.end.focus,
    });
  }

  await row.click();
  await page.waitForTimeout(700);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(60);
  await row.click({ force: true });
  await page.waitForTimeout(700);
  let reopenedMidClose = true;
  if (!(await page.locator(`${sheet}[open]`).count())) {
    reopenedMidClose = false;
    await row.click();
    await page.waitForTimeout(700);
  }
  const back = { reopenedMidClose, ...(await page.evaluate(surfaceState, sheet)) };
  await page.screenshot({ path: join(out, 'desktop-sheet-reopen.png') });
  report(
    'escritorio: hoja reabierta durante o justo después del cierre queda abierta y entera',
    back.display !== 'none' && back.opacity === 1 && back.text > 20,
    back,
  );
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  report('escritorio: consola sin errores', errors.length === 0, { errors });
  await context.close();
}

{
  const { context, page, errors } = await open({
    mobile: true,
    as: 'sofia.martinez@demo.clinica',
  });
  const avatar = page.locator('header button').last();
  for (const [how, act] of [
    ['botón cerrar', () => page.locator(`${sheet}[open] button[aria-label="Cerrar"]`).click()],
    ['toque en el fondo', () => page.mouse.click(195, 30)],
    [
      'arrastre hacia abajo',
      async () => {
        const handle = page.locator(`${sheet}[open] .max-sm\\:touch-none`);
        const box = await handle.boundingBox();
        const x = box.x + box.width / 2;
        const y = box.y + 10;
        await page.mouse.move(x, y);
        await page.mouse.down();
        for (let i = 1; i <= 8; i++) {
          await page.mouse.move(x, y + i * 30);
        }
        await page.mouse.up();
      },
    ],
  ]) {
    await markTrigger(avatar);
    await avatar.click();
    await page.waitForTimeout(800);
    const slug = how.replaceAll(' ', '-').toLowerCase();
    const r = await closeAndMeasure(page, {
      selector: sheet,
      act,
      shots: [
        [60, `mobile-sheet-${slug}-mid-1.png`],
        [60, `mobile-sheet-${slug}-mid-2.png`],
      ],
      label: how,
    });
    report(
      `móvil: hoja de cuenta se cierra con ${how} y conserva el contenido`,
      midCloseOk(r.mid[0]) && r.gone < 900,
      r,
    );
  }

  await avatar.click();
  await page.waitForTimeout(800);
  await page.getByRole('radio', { name: 'Oscuro', exact: true }).filter({ visible: true }).click();
  await page.waitForTimeout(120);
  const themed = await closeAndMeasure(page, {
    selector: sheet,
    act: () => page.locator(`${sheet}[open] button[aria-label="Cerrar"]`).click(),
    shots: [
      [60, 'mobile-sheet-theme-close-1.png'],
      [120, 'mobile-sheet-theme-close-2.png'],
    ],
    label: 'tocar cerrar durante el círculo del tema',
  });
  await page.waitForTimeout(700);
  const after = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    flag: document.documentElement.getAttribute('data-theme-switch'),
  }));
  await page.screenshot({ path: join(out, 'mobile-sheet-theme-close-3-end.png') });
  report(
    'móvil: tocar cerrar durante el cambio de tema (el toque se pierde mientras corre el círculo; Playwright reintenta)',
    after.theme === 'dark' && after.flag === null && themed.end.display === 'none',
    { ...themed, ...after },
  );

  await page.goto(base + '/app/turnos');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  const row = page.locator('app-appointment-row button').first();
  await row.click();
  await page.waitForTimeout(800);
  const r = await closeAndMeasure(page, {
    selector: sheet,
    act: () => page.locator(`${sheet}[open] button[aria-label="Cerrar"]`).click(),
    shots: [
      [60, 'mobile-appointment-sheet-mid-1-dark.png'],
      [60, 'mobile-appointment-sheet-mid-2-dark.png'],
    ],
    label: 'hoja de turno',
  });
  report('móvil: hoja de turno se cierra y conserva el contenido', midCloseOk(r.mid[0]), r);
  report('móvil: consola sin errores', errors.length === 0, { errors });
  await context.close();
}

{
  const { context, page, errors } = await open({
    reducedMotion: 'reduce',
    as: 'sofia.martinez@demo.clinica',
  });
  const atLogin = errors.splice(0);
  if (atLogin.length) {
    console.log(JSON.stringify({ name: 'movimiento reducido: errores al ingresar', atLogin }));
  }
  await page.goto(base + '/app/turnos');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  const row = page.locator('app-appointment-row button').first();
  await row.click();
  await page.waitForTimeout(500);
  const r = await closeAndMeasure(page, {
    selector: sheet,
    act: () => page.keyboard.press('Escape'),
    shots: [[50, 'reduced-sheet-mid.png']],
    label: 'movimiento reducido',
  });
  report(
    'movimiento reducido: la hoja sale con fundido corto, sin escala',
    r.mid[0].scale === 'none' && r.gone < 400,
    r,
  );
  const trigger = page.locator('[popovertarget="account-menu"]');
  await trigger.click();
  await page.waitForTimeout(300);
  const p = await closeAndMeasure(page, {
    selector: popover,
    act: () => page.keyboard.press('Escape'),
    shots: [[50, 'reduced-popover-mid.png']],
    label: 'movimiento reducido',
  });
  report(
    'movimiento reducido: el menú sale con fundido corto, sin escala',
    p.mid[0].scale === 'none' && p.gone < 400,
    p,
  );
  report('movimiento reducido: consola sin errores', errors.length === 0, { errors });
  await context.close();
}

{
  const { context, page, errors } = await open({});
  const email = page.getByLabel('Email');
  const message = email.locator('xpath=ancestor::app-field//p[@aria-live]');
  await email.fill('no-es-un-mail');
  await email.press('Tab');
  await page.waitForTimeout(500);
  const before = await message.boundingBox();
  await page.screenshot({ path: join(out, 'field-error-shown.png') });
  await record(page);
  await email.fill('sofia.martinez@demo.clinica');
  await email.press('Tab');
  await page.waitForTimeout(60);
  const midBox = await message.boundingBox();
  await page.screenshot({ path: join(out, 'field-error-leaving.png') });
  await page.waitForTimeout(400);
  const stats = await stop(page);
  const afterBox = await message.boundingBox();
  report(
    'error de campo sale con fundido y sin salto',
    before.height === midBox.height && midBox.height === afterBox.height && stats.layoutShift === 0,
    { before: before.height, mid: midBox.height, after: afterBox.height, ...stats },
  );
  report('ingreso: consola sin errores', errors.length === 0, { errors });
  await context.close();
}

writeFileSync(join(out, 'close.json'), JSON.stringify(results, null, 2));
await browser.close();
process.exitCode = results.every((r) => r.result === 'PASS') ? 0 : 1;
