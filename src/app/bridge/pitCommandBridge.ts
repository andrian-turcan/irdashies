import { ipcMain } from 'electron';
import { getCurrentBridge } from './iracingSdk/setup';
import logger from '../logger';

/** No car carries more; anything above is a bad value, not a fuel request. */
export const MAX_PIT_FUEL_LITERS = 300;

export const isValidPitFuel = (liters: unknown): liters is number =>
  typeof liters === 'number' &&
  Number.isFinite(liters) &&
  liters > 0 &&
  liters <= MAX_PIT_FUEL_LITERS;

/** Fork: lets the Fuel Calculator's Auto Fuel set the pit fuel amount. */
export const setupPitCommandBridge = () => {
  ipcMain.handle('pit:setFuel', (_event, liters: unknown) => {
    if (!isValidPitFuel(liters)) {
      logger.warn('[Pit] Rejected invalid auto fuel amount:', liters);
      return false;
    }
    const bridge = getCurrentBridge();
    if (!bridge?.setPitFuel) return false;
    logger.info(`[Pit] Auto fuel: ${liters.toFixed(1)} L`);
    bridge.setPitFuel(liters);
    return true;
  });
};
