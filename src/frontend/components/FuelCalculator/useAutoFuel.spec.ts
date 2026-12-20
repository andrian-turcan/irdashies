import { describe, expect, it } from 'vitest';
import { autoFuelLiters } from './useAutoFuel';
import type { FuelCalculation } from './types';

const calc = (overrides: Partial<FuelCalculation>) =>
  ({
    fuelLevel: 10,
    fuelToAdd: 30,
    fuelTankCapacity: 100,
    ...overrides,
  }) as FuelCalculation;

describe('autoFuelLiters', () => {
  it('asks for what is needed to finish, rounded up to 0.1 L', () => {
    expect(autoFuelLiters(calc({ fuelToAdd: 42.61 }))).toBe(42.7);
  });

  it('never asks for more than the tank can take', () => {
    expect(
      autoFuelLiters(
        calc({ fuelLevel: 80, fuelToAdd: 50, fuelTankCapacity: 100 })
      )
    ).toBe(20);
  });

  it('sends nothing when no fuel is needed or the tank is full', () => {
    expect(autoFuelLiters(calc({ fuelToAdd: 0 }))).toBeNull();
    expect(autoFuelLiters(calc({ fuelToAdd: 0.04 }))).toBe(0.1);
    expect(
      autoFuelLiters(calc({ fuelLevel: 100, fuelTankCapacity: 100 }))
    ).toBeNull();
  });

  it('sends nothing without fuel data', () => {
    expect(autoFuelLiters(null)).toBeNull();
    expect(autoFuelLiters(calc({ fuelToAdd: Number.NaN }))).toBeNull();
  });

  it('is not capped when the tank size is unknown', () => {
    expect(autoFuelLiters(calc({ fuelTankCapacity: 0 }))).toBe(30);
  });
});
