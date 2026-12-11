import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { login } from './login.mjs';

const base = process.env.BASE_URL ?? 'http://localhost:4300';
const out = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'artifacts', 'shared-trip');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
});
const results = [];
const report = (name, ok, detail) => {
  const row = { name, result: ok ? 'PASS' : 'FAIL', ...detail };
  results.push(row);
  console.log(JSON.stringify(row));
};

async function open({ mobile, theme, reducedMotion = 'no-preference' }) {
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
    window.__trip = { frames: [], recording: false, transitions: [] };
    let last = 0;
    const tick = (now) => {
      if (window.__trip.recording && last) window.__trip.frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const start = document.startViewTransition?.bind(document);
    if (start) {
      document.startViewTransition = (...args) => {
        const transition = start(...args);
        const entry = { pseudo: [], skipped: false };
        window.__trip.transitions.push(entry);
        transition.ready
          .then(() => {
            entry.pseudo = document
              .getAnimations()
              .map((a) => a.effect?.pseudoElement)
              .filter((p) => p?.includes('shared'));
          })
          .catch(() => (entry.skipped = true));
        return transition;
      };
    }
  }, theme);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      !m.text().startsWith('AbortError: Transition was skipped') &&
      errors.push(m.text()),
  );
  const cdp = await context.newCDPSession(page);
  await cdp.send('Animation.enable');
  await login(page, base, 'lucia.fernandez@demo.clinica');
  return { context, page, errors, cdp };
}

const row = (page, n = 0) => page.locator('main a[href^="/app/pacientes/"]').nth(n);

async function toPatients(page, mobile) {
  const nav = mobile ? 'nav.fixed' : 'aside nav';
  await page.locator(nav).getByRole('link', { name: 'Pacientes', exact: true }).click();
  await row(page).waitFor();
  await page.waitForTimeout(900);
}

async function measure(page, action, settle = 900) {
  await page.evaluate(() => Object.assign(window.__trip, { frames: [], recording: true }));
  await action();
  await page.waitForTimeout(settle);
  const frames = await page.evaluate(() => {
    window.__trip.recording = false;
    return window.__trip.frames;
  });
  return {
    frames: frames.length,
    over20ms: frames.filter((f) => f > 20).length,
    worst: +Math.max(...frames).toFixed(1),
  };
}

const lastTransition = (page) => page.evaluate(() => window.__trip.transitions.at(-1));
const leftoverNames = (page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('[data-shared]')].filter(
        (e) => getComputedStyle(e).viewTransitionName !== 'none',
      ).length,
  );
const pose = (page, part) =>
  page.evaluate((part) => {
    const s = getComputedStyle(document.documentElement, `::view-transition-group(shared-${part})`);
    return { transform: s.transform, width: s.width };
  }, part);
const slow = (cdp, rate) => cdp.send('Animation.setPlaybackRate', { playbackRate: rate });

for (const mobile of [false, true]) {
  for (const theme of ['light', 'dark']) {
    const tag = `${theme}${mobile ? '-mobile' : ''}`;
    const { context, page, errors, cdp } = await open({ mobile, theme });
    await toPatients(page, mobile);
    const name = (await row(page).locator('[data-shared-part=name]').textContent()).trim();

    const nav = mobile ? 'nav.fixed' : 'aside nav';
    const link = (label) => page.locator(nav).getByRole('link', { name: label, exact: true });
    await link('Mi agenda').click();
    await page.waitForTimeout(900);
    const baseline = await measure(page, () => link('Pacientes').click());
    await row(page).waitFor();
    await page.waitForTimeout(600);
    report(`referencia: cambio de ruta sin viaje (${tag})`, true, baseline);

    const forward = await measure(page, () => row(page).click());
    const t1 = await lastTransition(page);
    await page.locator('h1', { hasText: name }).waitFor();
    report(`ida fila → encabezado (${tag})`, t1.pseudo.length >= 6 && errors.length === 0, {
      ...forward,
      pseudo: t1.pseudo.length,
    });

    const back = await measure(page, () => page.goBack());
    const t2 = await lastTransition(page);
    report(`vuelta con atrás del navegador (${tag})`, t2.pseudo.length >= 6, {
      ...back,
      pseudo: t2.pseudo.length,
      leftover: await leftoverNames(page),
    });

    await slow(cdp, 0.1);
    await row(page).click();
    await page.waitForTimeout(1700);
    await page.screenshot({ path: join(out, `trip-forward-mid-${tag}.png`) });
    await slow(cdp, 1);
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(out, `trip-forward-end-${tag}.png`) });

    await slow(cdp, 0.1);
    await page.getByRole('link', { name: 'Pacientes' }).first().click();
    await page.waitForTimeout(1700);
    await page.screenshot({ path: join(out, `trip-back-mid-${tag}.png`) });
    await slow(cdp, 1);
    await page.waitForTimeout(800);
    const t3 = await lastTransition(page);
    report(`vuelta con la flecha Pacientes (${tag})`, t3.pseudo.length >= 6, {
      pseudo: t3.pseudo.length,
      leftover: await leftoverNames(page),
    });

    await slow(cdp, 0.1);
    await row(page).click();
    await page.waitForTimeout(450);
    const before = await pose(page, 'avatar');
    const end = await page.evaluate(() => {
      const box = document
        .querySelector('main header [data-shared-part=avatar]')
        .getBoundingClientRect();
      return { x: Math.round(box.x), width: Math.round(box.width) };
    });
    await page.goBack();
    await page.waitForFunction(
      () => window.__trip.transitions.length && !!window.__trip.transitions.at(-1).pseudo.length,
    );
    const after = await pose(page, 'avatar');
    await page.screenshot({ path: join(out, `trip-interrupted-${tag}.png`) });
    await slow(cdp, 1);
    await page.waitForTimeout(900);
    report(
      `interrumpir a mitad del viaje (${tag})`,
      errors.length === 0 &&
        page.url().endsWith('/app/pacientes') &&
        Math.abs(parseFloat(before.width) - parseFloat(after.width)) < 3 &&
        Math.abs(parseFloat(before.width) - end.width) > 3,
      {
        before,
        after,
        end,
        leftover: await leftoverNames(page),
      },
    );

    report(`consola sin errores (${tag})`, errors.length === 0, { errors });
    await context.close();
  }
}

{
  const { context, page, errors } = await open({ mobile: false, theme: 'light' });
  await toPatients(page, false);
  await page.route('**/api/v1/patients/*/history', async (route) => {
    await new Promise((r) => setTimeout(r, 2500));
    await route.continue().catch(() => undefined);
  });
  const name = (await row(page).locator('[data-shared-part=name]').textContent()).trim();
  await row(page).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(out, 'slow-history-light.png') });
  const header = await page.locator('h1').textContent();
  const skeletons = await page.locator('main .skeleton').count();
  const box = () => page.locator('main header.card').boundingBox();
  const loading = await box();
  await page.locator('main header.card p.tabular').waitFor({ timeout: 6000 });
  const loaded = await box();
  report(
    'historia lenta: nombre y avatar ya están, resto en skeleton',
    header.includes(name) && skeletons > 0 && loading.height === loaded.height,
    {
      header: header.trim(),
      skeletons,
      headerHeight: { loading: loading.height, loaded: loaded.height },
    },
  );
  await page.unroute('**/api/v1/patients/*/history');
  await page.waitForTimeout(1000);

  await page.goto(base + '/app/perfil/preferencias');
  await page.waitForTimeout(800);
  await page.getByRole('radio', { name: 'Oscuro' }).click();
  await page.waitForTimeout(100);
  const switching = await page.evaluate(() => document.documentElement.dataset.themeSwitch ?? null);
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, 'theme-after-trip-dark.png') });
  report('círculo del tema sigue funcionando', switching === 'reveal' && errors.length === 0, {
    switching,
    errors,
  });
  await context.close();
}

{
  const { context, page, errors } = await open({
    mobile: false,
    theme: 'light',
    reducedMotion: 'reduce',
  });
  await toPatients(page, false);
  await row(page).click();
  await page.waitForTimeout(300);
  const t = await lastTransition(page);
  report('movimiento reducido: sin viaje', !t?.pseudo.length && errors.length === 0, {
    transition: t ?? null,
    errors,
    leftover: await leftoverNames(page),
  });
  await context.close();
}

writeFileSync(join(out, 'shared-trip.json'), JSON.stringify(results, null, 2));
await browser.close();
