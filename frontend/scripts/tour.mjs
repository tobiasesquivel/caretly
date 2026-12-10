import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { login } from './login.mjs';

const base = process.env.BASE_URL ?? 'http://localhost:4300';
const out = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'artifacts', 'tour');
mkdirSync(out, { recursive: true });

const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--role='))?.slice(7);
const themes = args
  .find((a) => a.startsWith('--theme='))
  ?.slice(8)
  .split(',') ?? ['light', 'dark'];
const sizes = args
  .find((a) => a.startsWith('--size='))
  ?.slice(7)
  .split(',') ?? ['desktop', 'mobile'];

const tours = {
  guest: { email: null, routes: ['/', '/ingresar', '/registro', '/recuperar'] },
  patient: {
    email: 'sofia.martinez@demo.clinica',
    routes: ['/app', '/app/turnos', '/app/pedir-turno', '/app/mi-historia', '/app/perfil'],
  },
  specialist: {
    email: 'lucia.fernandez@demo.clinica',
    routes: ['/app', '/app/turnos', '/app/agenda', '/app/pacientes', '/app/perfil'],
  },
  admin: {
    email: 'admin@demo.clinica',
    routes: [
      '/app',
      '/app/turnos',
      '/app/pedir-turno',
      '/app/pacientes',
      '/app/usuarios',
      '/app/informes',
      '/app/configuracion',
      '/app/perfil',
    ],
  },
};

const viewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const report = [];
const browser = await chromium.launch();

for (const [role, tour] of Object.entries(tours)) {
  if (only && only !== role) continue;
  for (const size of sizes) {
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport: viewports[size],
        deviceScaleFactor: 1,
        colorScheme: theme,
        locale: 'es-AR',
        timezoneId: 'America/Argentina/Buenos_Aires',
        isMobile: size === 'mobile',
        hasTouch: size === 'mobile',
      });
      await context.addInitScript((t) => {
        localStorage.setItem('clinica.theme', t);
        window.__shifts = [];
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.hadRecentInput) continue;
            window.__shifts.push({
              value: entry.value,
              nodes: entry.sources.map((s) => {
                const n = s.node;
                if (!n || !n.tagName) return '#text';
                return (
                  n.tagName.toLowerCase() +
                  (n.className && typeof n.className === 'string'
                    ? '.' + n.className.trim().split(/\s+/).slice(0, 3).join('.')
                    : '')
                );
              }),
            });
          }
        }).observe({ type: 'layout-shift', buffered: true });
      }, theme);
      const page = await context.newPage();
      const errors = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(e.message));
      if (tour.email) await login(page, base, tour.email);
      for (const route of tour.routes) {
        errors.length = 0;
        await page.goto(base + route);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1500);
        const shifts = await page.evaluate(() => window.__shifts);
        const overflow = await page.evaluate(() => {
          const width = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth <= width) return null;
          const culprits = [];
          for (const el of document.querySelectorAll('body *')) {
            const box = el.getBoundingClientRect();
            if (box.width === 0 || box.right <= width + 1) continue;
            let parent = el.parentElement;
            let clipped = false;
            while (parent && !clipped) {
              clipped = /(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflowX);
              parent = parent.parentElement;
            }
            if (!clipped) {
              culprits.push(
                `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 90)} right=${Math.round(box.right)}`,
              );
            }
          }
          return culprits.slice(0, 5);
        });
        const name = `${role}${route.replace(/\W+/g, '_') || '_root'}-${size}-${theme}.png`;
        await page.screenshot({ path: join(out, name), fullPage: true });
        const cls = shifts.reduce((sum, s) => sum + s.value, 0);
        report.push({ name, cls: +cls.toFixed(4), shifts, overflow, errors: [...errors] });
        console.log(
          `${name} cls=${cls.toFixed(4)}${overflow ? ' OVERFLOW' : ''}${errors.length ? ' errors=' + errors.length : ''}`,
        );
      }
      await context.close();
    }
  }
}

writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
await browser.close();
