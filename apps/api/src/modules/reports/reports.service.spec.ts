import { sanitizeCsvCell } from './reports.service';

describe('sanitizeCsvCell', () => {
  it('returns empty string for null and undefined', () => {
    expect(sanitizeCsvCell(null)).toBe('');
    expect(sanitizeCsvCell(undefined)).toBe('');
  });

  it('escapes quotes, commas, and newlines per RFC 4180', () => {
    expect(sanitizeCsvCell('Pump, "A"')).toBe('"Pump, ""A"""');
    expect(sanitizeCsvCell('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
  });

  it('mitigates CSV formula injection prefixes', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(sanitizeCsvCell('\t=1+1')).toBe("'\t=1+1");
    expect(sanitizeCsvCell('\r+1+1')).toBe('"\'\r+1+1"');
  });

  it('preserves Unicode text', () => {
    expect(sanitizeCsvCell('Pompa Air Utama — Lantai 2')).toBe(
      'Pompa Air Utama — Lantai 2',
    );
  });
});
