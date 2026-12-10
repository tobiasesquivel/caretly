import { saveBlob } from '../../core/http/download';

const PROPS = [
  'fill',
  'stroke',
  'stroke-width',
  'opacity',
  'font-size',
  'font-weight',
  'font-family',
  'stop-color',
];

export async function exportSvgAsPng(
  svg: SVGSVGElement,
  fileName: string,
  title?: string,
): Promise<void> {
  const blob = await svgToPngBlob(svg, title);
  if (blob) {
    saveBlob(blob, fileName);
  }
}

export async function svgToPngBlob(svg: SVGSVGElement, title?: string): Promise<Blob | null> {
  const width = svg.clientWidth || Number(svg.getAttribute('width')) || 600;
  const height = svg.clientHeight || Number(svg.getAttribute('height')) || 300;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const source = svg.querySelectorAll('*');
  const target = clone.querySelectorAll('*');
  source.forEach((element, index) => {
    const style = getComputedStyle(element);
    const copy = target[index] as SVGElement;
    for (const prop of PROPS) {
      const value = style.getPropertyValue(prop);
      if (value) {
        copy.style.setProperty(prop, value);
      }
    }
    copy.style.removeProperty('transition');
    copy.style.removeProperty('animation');
    copy.style.transform = '';
  });
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  const header = title ? 48 : 0;
  const scale = 2;
  const background =
    getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#fff';
  const ink =
    getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#0b1220';
  const image = new Image();
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }),
  );
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('svg'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = (width + 48) * scale;
    canvas.height = (height + header + 48) * scale;
    const context = canvas.getContext('2d')!;
    context.scale(scale, scale);
    context.fillStyle = background;
    context.fillRect(0, 0, width + 48, height + header + 48);
    if (title) {
      context.fillStyle = ink;
      context.font = '600 18px Inter Variable, -apple-system, Segoe UI, sans-serif';
      context.fillText(title, 24, 40);
    }
    context.drawImage(image, 24, 24 + header, width, height);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
