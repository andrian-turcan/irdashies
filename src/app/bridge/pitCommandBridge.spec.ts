import { describe, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ ipcMain: { handle: vi.fn() } }));
vi.mock('./iracingSdk/setup', () => ({ getCurrentBridge: vi.fn() }));
vi.mock('../logger', () => ({ default: { warn: vi.fn(), info: vi.fn() } }));

import { isValidPitFuel, MAX_PIT_FUEL_LITERS } from './pitCommandBridge';

describe('isValidPitFuel', () => {
  it('accepts a positive amount up to the limit', () => {
    expect(isValidPitFuel(42.6)).toBe(true);
    expect(isValidPitFuel(MAX_PIT_FUEL_LITERS)).toBe(true);
  });

  it('rejects anything that is not a sane fuel amount', () => {
    for (const bad of [0, -5, Number.NaN, Infinity, '40', undefined, 301]) {
      expect(isValidPitFuel(bad)).toBe(false);
    }
  });
});
