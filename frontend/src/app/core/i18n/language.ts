export type Language = 'es' | 'en' | 'pt';

export const LANGUAGES: readonly { code: Language; label: string; locale: string }[] = [
  { code: 'es', label: 'Español', locale: 'es-AR' },
  { code: 'en', label: 'English', locale: 'en-US' },
  { code: 'pt', label: 'Português', locale: 'pt-BR' },
];
