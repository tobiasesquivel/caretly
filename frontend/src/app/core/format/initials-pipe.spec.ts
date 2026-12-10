import { InitialsPipe } from './initials-pipe';

describe('InitialsPipe', () => {
  const pipe = new InitialsPipe();

  it('uses the first and last name', () => {
    expect(pipe.transform('lucía fernández')).toBe('LF');
    expect(pipe.transform('Ana María de la Torre')).toBe('AT');
  });

  it('handles one word and empty values', () => {
    expect(pipe.transform('Sofía')).toBe('S');
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform(null)).toBe('');
  });
});
