import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { autoFuelLiters, useAutoFuel } from './useAutoFuel';
import type { FuelCalculation } from './types';

const live = vi.hoisted(() => ({ onPitRoad: false, sessionType: 'Race' }));
vi.mock('@irdashies/context', () => ({
  useTrackStateSelector: (select: (s: { onPitRoad: boolean }) => boolean) =>
    select({ onPitRoad: live.onPitRoad }),
  useFuelProjectionSnapshot: () => ({ sessionType: live.sessionType }),
}));
vi.mock('@irdashies/utils/logger', () => ({
  default: { info: vi.fn(), warn: vi.fn() },
}));

describe('useAutoFuel', () => {
  const setFuel = vi.fn(() => Promise.resolve(true));
  const data = {
    fuelLevel: 10,
    fuelToAdd: 30,
    fuelTankCapacity: 100,
  } as FuelCalculation;

  afterEach(() => {
    setFuel.mockClear();
    live.onPitRoad = false;
    live.sessionType = 'Race';
  });

  const drive = (enabled = true) => {
    window.pitCommandBridge = { setFuel };
    const hook = renderHook(() => useAutoFuel(enabled, data));
    live.onPitRoad = true;
    hook.rerender();
    return hook;
  };

  it('sets the fuel once on entering pit road in a race', () => {
    const hook = drive();
    hook.rerender();
    expect(setFuel).toHaveBeenCalledTimes(1);
    expect(setFuel).toHaveBeenCalledWith(30);
  });

  it('does nothing when switched off or outside a race', () => {
    drive(false);
    live.onPitRoad = false;
    live.sessionType = 'Practice';
    drive();
    expect(setFuel).not.toHaveBeenCalled();
  });

  it('does not count starting on pit road as an entry', () => {
    live.onPitRoad = true;
    window.pitCommandBridge = { setFuel };
    renderHook(() => useAutoFuel(true, data)).rerender();
    expect(setFuel).not.toHaveBeenCalled();
  });
});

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
