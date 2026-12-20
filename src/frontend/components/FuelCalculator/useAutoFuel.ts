import { useEffect, useRef } from 'react';
import {
  useFuelProjectionSnapshot,
  useTelemetryValue,
} from '@irdashies/context';
import type { FuelCalculation } from './types';

/**
 * Fork: liters to request at this stop, or null when nothing should be sent.
 * The calculator's "to add" already includes the Safety Margin; it is capped
 * by the room left in the tank and rounded up to 0.1 L.
 */
export const autoFuelLiters = (
  data: FuelCalculation | null | undefined
): number | null => {
  if (!data || !Number.isFinite(data.fuelToAdd)) return null;
  const capacity = data.fuelTankCapacity ?? 0;
  const room = capacity > 0 ? Math.max(0, capacity - data.fuelLevel) : Infinity;
  const liters = Math.min(Math.ceil(data.fuelToAdd * 10) / 10, room);
  return liters >= 0.1 ? Math.round(liters * 10) / 10 : null;
};

/**
 * Fork: when the player enters pit road in a race, sets the pit fuel amount
 * once for that entry. Already being on pit road when data first arrives
 * (joining in the pits, a session switch) does not count as an entry.
 */
export const useAutoFuel = (
  enabled: boolean,
  data: FuelCalculation | null | undefined
) => {
  const onPitRoad = useTelemetryValue<boolean>('OnPitRoad');
  const sessionType = useFuelProjectionSnapshot()?.sessionType;
  const wasOnPitRoad = useRef<boolean | undefined>(onPitRoad);
  const latest = useRef(data);

  useEffect(() => {
    latest.current = data;
  }, [data]);

  useEffect(() => {
    const entered = onPitRoad === true && wasOnPitRoad.current === false;
    wasOnPitRoad.current = onPitRoad;
    if (!entered || !enabled || sessionType !== 'Race') return;
    const liters = autoFuelLiters(latest.current);
    if (liters !== null) void window.pitCommandBridge?.setFuel(liters);
  }, [onPitRoad, enabled, sessionType]);
};
