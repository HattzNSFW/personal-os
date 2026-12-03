import { describe, expect, it } from 'vitest';
import { addDays, dateKey, formatMinor, isoWeek, parseMinor, parseMoneyToMinor, startOfWeekKey } from '../src/core';

describe('core utils', () => {
  it('formata moeda em centavos', () => {
    expect(formatMinor(12345)).toContain('123,45');
    expect(formatMinor(-500)).toContain('5,00');
  });

  it('parseia valores em reais para centavos', () => {
    expect(parseMinor('10,50')).toBe(1050);
    expect(parseMinor('R$ 1.234,56')).toBe(123456);
    expect(parseMinor('')).toBe(0);
    expect(parseMinor('12.5')).toBe(1250);
  });

  it('rejeita valores monetários ambíguos em vez de salvar zero', () => {
    expect(parseMoneyToMinor('abc')).toBeNull();
    expect(parseMoneyToMinor('')).toBeNull();
    expect(parseMoneyToMinor('10,50')).toBe(1050);
    expect(parseMoneyToMinor('1234.56')).toBe(123456);
  });

  it('calcula dias e início da semana', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(startOfWeekKey('2026-11-30')).toBe('2026-11-30'); // Mon
  });

  it('gera semana ISO', () => {
    const w = isoWeek(new Date('2026-11-30T12:00:00'));
    expect(w.id).toMatch(/^\d{4}-W\d{2}$/);
    expect(w.start <= w.end).toBe(true);
  });

  it('dateKey retorna formato yyyy-mm-dd', () => {
    expect(dateKey(new Date('2026-01-05T12:00:00'))).toBe('2026-01-05');
  });
});
