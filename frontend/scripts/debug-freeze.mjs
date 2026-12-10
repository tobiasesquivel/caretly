import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage();
page.setDefaultTimeout(8000);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Debugger.enable');
cdp.on('Debugger.paused', (e) => {
  console.log(e.callFrames.slice(0, 25).map((f) => `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.location.lineNumber}`).join('\n'));
  cdp.send('Debugger.resume').catch(() => {});
});
try {
  await page.goto('http://localhost:4300/ingresar', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Email').fill('sofia.martinez@demo.clinica');
  await page.getByLabel('Contraseña', { exact: true }).fill('Demo1234');
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await new Promise((r) => setTimeout(r, 3000));
  await cdp.send('Debugger.pause');
  await new Promise((r) => setTimeout(r, 2000));
} catch (e) {
  console.log('error', e.message.split('\n')[0]);
}
await browser.close();
process.exit(0);
