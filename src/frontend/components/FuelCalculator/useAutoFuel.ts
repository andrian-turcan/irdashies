import { useEffect, useRef } from 'react';
import {
  useFuelProjectionSnapshot,
  useTrackStateSelector,
} from '@irdashies/context';
import logger from '@irdashies/utils/logger';
import type { FuelCalculation } from './types';

const selectOnPitRoad = (s: { onPitRoad: boolean }) => s.onPitRoad;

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
  // The widget's channels carry live player state; the raw telemetry store
  // is not fed to widgets, so OnPitRoad read from it stayed undefined.
  const onPitRoad = useTrackStateSelector(selectOnPitRoad);
  const sessionType = useFuelProjectionSnapshot()?.sessionType;
  const wasOnPitRoad = useRef<boolean | undefined>(onPitRoad);
  const latest = useRef(data);

  useEffect(() => {
    latest.current = data;
  }, [data]);

  useEffect(() => {
    const entered = onPitRoad === true && wasOnPitRoad.current === false;
    wasOnPitRoad.current = onPitRoad;
    if (!entered || !enabled) return;
    const data = latest.current;
    const liters = autoFuelLiters(data);
    // One line per pit entry, so a stop that sent nothing says why.
    const facts = `session=${sessionType} toAdd=${data?.fuelToAdd?.toFixed(2)} level=${data?.fuelLevel?.toFixed(2)} tank=${data?.fuelTankCapacity} send=${liters}`;
    if (sessionType !== 'Race') {
      logger.info(`[AutoFuel] pit entry, not a race: ${facts}`);
      return;
    }
    if (liters === null) {
      logger.info(`[AutoFuel] pit entry, nothing to add: ${facts}`);
      return;
    }
    const bridge = window.pitCommandBridge;
    if (!bridge) {
      logger.warn(`[AutoFuel] no pit command bridge: ${facts}`);
      return;
    }
    logger.info(`[AutoFuel] pit entry, sending: ${facts}`);
    bridge
      .setFuel(liters)
      .then((sent) => logger.info(`[AutoFuel] sent=${sent}`))
      .catch((error: unknown) =>
        logger.warn(`[AutoFuel] failed: ${String(error)}`)
      );
  }, [onPitRoad, enabled, sessionType]);
};
