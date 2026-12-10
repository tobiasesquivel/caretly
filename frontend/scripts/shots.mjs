import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.BASE_URL ?? 'http://localhost:4300';
const out = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'artifacts', 'shots');
mkdirSync(out, { recursive: true });

const [, , ...args] = process.argv;
const as = args.find((a) => a.startsWith('--as='))?.slice(5);
const theme = args.find((a) => a.startsWith('--theme='))?.slice(8) ?? 'light';
const mobile = args.includes('--mobile');
const routes = args.filter((a) => !a.startsWith('--'));

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  colorScheme: theme === 'dark' ? 'dark' : 'light',
  reducedMotion: 'no-preference',
});
const page = await context.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));

await page.goto(base + '/');
await page.evaluate((t) => localStorage.setItem('clinica.theme', t), theme);
if (as) {
  await page.goto(base + '/ingresar');
  await page.getByLabel('Email').fill(as);
  await page.getByLabel('Contraseña', { exact: true }).fill(process.env.PASSWORD ?? 'Demo1234');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL('**/app**');
}
for (const route of routes) {
  await page.goto(base + route);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1200);
  const name = `${route.replace(/\W+/g, '_') || 'root'}-${theme}${mobile ? '-mobile' : ''}${as ? '-' + as.split('@')[0] : ''}.png`;
  await page.screenshot({ path: join(out, name), fullPage: args.includes('--full') });
  console.log('shot', name);
}
if (errors.length) console.log('console errors:', errors.slice(0, 10));
await browser.close();
