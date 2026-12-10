export type SpringName = 'snappy' | 'smooth' | 'bouncy' | 'gentle';

const cache = new Map<SpringName, { easing: string; duration: number }>();

export function spring(name: SpringName): { easing: string; duration: number } {
  const cached = cache.get(name);
  if (cached) {
    return cached;
  }
  const style = getComputedStyle(document.documentElement);
  const easing =
    style.getPropertyValue(`--ease-spring-${name}`).trim() || 'cubic-bezier(0.22, 1, 0.36, 1)';
  const duration = Number.parseFloat(style.getPropertyValue(`--duration-${name}`)) || 400;
  const value = { easing, duration };
  cache.set(name, value);
  return value;
}
