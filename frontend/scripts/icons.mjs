import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const pub = new URL('../public/', import.meta.url);
const light = (await readFile(new URL('favicon.svg', pub), 'utf8')).replace(
  /@media[^}]*}[^}]*}/,
  '',
);

async function render(page, html, size) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0}</style>${html}`);
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

function ico(png, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, png]);
}

const browser = await chromium.launch();
const page = await browser.newPage();
const sized = (size) => light.replace('<svg ', `<svg width="${size}" height="${size}" `);
const favicon = await render(page, sized(32), 32);
await writeFile(new URL('favicon.ico', pub), ico(favicon, 32));
const touch = await render(
  page,
  `<div style="width:180px;height:180px;background:#0B1220;display:grid;place-items:center">${sized(140)}</div>`,
  180,
);
await writeFile(new URL('apple-touch-icon.png', pub), touch);
await browser.close();
console.log('favicon.ico y apple-touch-icon.png generados desde favicon.svg');
