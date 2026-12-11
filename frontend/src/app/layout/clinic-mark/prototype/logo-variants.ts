export interface LogoColors {
  brand: string;
  sky: string;
  ink: string;
  canvas: string;
  white: string;
}

export interface LogoVariant {
  key: string;
  name: string;
  idea: string;
  wordmark: boolean;
  mark: ((c: LogoColors) => string) | null;
  favicon: (c: LogoColors) => string;
}

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">${body}</svg>`;

const monogram = (c: LogoColors) =>
  svg(
    `<rect width="64" height="64" rx="16" style="fill:${c.brand}"/>` +
      `<path d="M41.6 21.4A15 15 0 1 0 41.6 42.6" style="fill:none;stroke:${c.white};stroke-width:8.5;stroke-linecap:round"/>`,
  );

const embrace = (c: LogoColors) =>
  svg(
    `<path d="M48.06 14.17A24 24 0 1 0 48.06 49.83" style="fill:none;stroke:${c.brand};stroke-width:6.5;stroke-linecap:round"/>` +
      `<path d="M33 42.2C29.6 39.4 22.6 34.9 22.6 29.2C22.6 25.8 25.1 23.5 28.1 23.5C30.1 23.5 31.9 24.7 33 26.4C34.1 24.7 35.9 23.5 37.9 23.5C40.9 23.5 43.4 25.8 43.4 29.2C43.4 34.9 36.4 39.4 33 42.2Z" style="fill:${c.brand}"/>`,
  );

const pulse = (c: LogoColors) =>
  svg(
    `<path d="M42.86 16.68A20 20 0 1 0 42.86 47.32" style="fill:none;stroke:${c.brand};stroke-width:5.5;stroke-linecap:round"/>` +
      `<path d="M19 32H26.5L31 23.5L37 41L41.5 32H58" style="fill:none;stroke:${c.brand};stroke-width:5.5;stroke-linecap:round;stroke-linejoin:round"/>`,
  );

const ring = (c: LogoColors) =>
  svg(
    `<rect width="64" height="64" rx="16" style="fill:${c.ink}"/>` +
      `<path d="M40.6 21.4A15 15 0 1 0 40.6 42.6" style="fill:none;stroke:${c.canvas};stroke-width:9;stroke-linecap:round"/>` +
      `<circle cx="45" cy="32" r="4.2" style="fill:${c.brand}"/>`,
  );

const lowercaseC = (c: LogoColors) =>
  svg(
    `<rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.5" style="fill:${c.white};stroke:#DCE2EA;stroke-width:1.5"/>` +
      `<path d="M41.2 24.2A13 13 0 1 0 41.2 43.8" style="fill:none;stroke:${c.brand};stroke-width:8;stroke-linecap:round"/>`,
  );

export const LOGO_VARIANTS: LogoVariant[] = [
  {
    key: 'A',
    name: 'Monograma',
    idea: 'Una C blanca sobre el cuadrado azul. Es la evolución directa del logo actual: misma forma de ícono de app, ahora con la inicial de la marca en vez del "+".',
    wordmark: false,
    mark: monogram,
    favicon: monogram,
  },
  {
    key: 'B',
    name: 'C que abraza',
    idea: 'La C rodea un corazón: la clínica que cuida al paciente. Es la más explícita sobre salud, sin tile, en azul sobre el fondo.',
    wordmark: false,
    mark: embrace,
    favicon: embrace,
  },
  {
    key: 'C',
    name: 'Solo texto',
    idea: '"caretly" en minúscula, sin símbolo. Sobrio y seguro, como Stripe o Oscar. El favicon necesita igual una "c" propia.',
    wordmark: true,
    mark: null,
    favicon: lowercaseC,
  },
  {
    key: 'D',
    name: 'C que late',
    idea: 'La C abierta y una línea de pulso que sale por la abertura: salud viva, seguimiento. Trazo fino, sin tile.',
    wordmark: false,
    mark: pulse,
    favicon: pulse,
  },
  {
    key: 'E',
    name: 'Anillo y punto',
    idea: 'Una C gruesa sobre un cuadrado tinta, y un punto azul que cierra el círculo: el turno que se completa. Se invierte sola en tema oscuro.',
    wordmark: false,
    mark: ring,
    favicon: ring,
  },
];

export const CSS_COLORS: LogoColors = {
  brand: 'var(--brand)',
  sky: 'var(--sky)',
  ink: 'var(--ink)',
  canvas: 'var(--canvas)',
  white: '#ffffff',
};

export const HEX_COLORS: LogoColors = {
  brand: '#0A6CF1',
  sky: '#0EA5E9',
  ink: '#0B1220',
  canvas: '#F5F7FA',
  white: '#ffffff',
};
