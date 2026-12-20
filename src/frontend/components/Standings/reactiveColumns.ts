// Fork: "Reactive" columns for the standings and relative widgets. A reactive
// column stays in its place in the display order but is hidden until at
// least one driver has data for it, instead of showing placeholder dashes.
import type { Gap } from '@irdashies/domain';
import { formatDeltaValue } from './components/DriverInfoRow/cells/DeltaCell';

/** The row fields the reactive checks read; standings and relative rows both have them. */
export interface ReactiveRow {
  onPitRoad?: boolean;
  lastPitLap?: number;
  positionChange?: number;
  iratingChange?: number;
  delta?: number | Gap;
  gap?: number | Gap;
  interval?: number | Gap;
  fastestTime?: number;
  lastTime?: number;
  tireCompound?: number;
  lapTimeDeltas?: number[];
}

const hasTime = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value > 0;

/** Columns that can be reactive, and how to tell a row has data for them. */
export const REACTIVE_COLUMNS: Record<string, (row: ReactiveRow) => boolean> = {
  pitStatus: (r) => !!r.onPitRoad || r.lastPitLap !== undefined,
  positionChange: (r) =>
    r.positionChange !== undefined && r.positionChange !== 0,
  iratingChange: (r) => r.iratingChange !== undefined,
  delta: (r) => formatDeltaValue(r.delta, 3) !== undefined,
  gap: (r) => formatDeltaValue(r.gap, 3) !== undefined,
  interval: (r) => formatDeltaValue(r.interval, 3) !== undefined,
  fastestTime: (r) => hasTime(r.fastestTime),
  lastTime: (r) => hasTime(r.lastTime),
  compound: (r) => r.tireCompound !== undefined,
  lapTimeDeltas: (r) => Number.isFinite(r.lapTimeDeltas?.[0]),
};

export const DEFAULT_STANDINGS_REACTIVE = [
  'pitStatus',
  'iratingChange',
  'positionChange',
  'delta',
  'gap',
  'interval',
  'fastestTime',
  'lastTime',
  'lapTimeDeltas',
];

// The relative's delta is its core column (always has a value), so it is
// left out of the defaults.
export const DEFAULT_RELATIVE_REACTIVE = [
  'pitStatus',
  'iratingChange',
  'positionChange',
  'fastestTime',
  'lastTime',
  'lapTimeDeltas',
];

interface ReactiveConfig {
  popOutColumns?: string[];
  lapTimeDeltas?: { enabled: boolean; numLaps: number };
}

/**
 * Switches off every reactive column nobody has data for yet. Lap-time
 * deltas grow one column per lap of data, up to the configured number.
 */
export const applyReactiveColumns = <T extends ReactiveConfig>(
  config: T | undefined,
  rows: readonly ReactiveRow[],
  defaults: readonly string[]
): T | undefined => {
  if (!config) return config;
  const reactive = config.popOutColumns ?? defaults;
  if (reactive.length === 0) return config;

  const next = { ...config } as Record<string, unknown>;
  for (const id of reactive) {
    const hasData = REACTIVE_COLUMNS[id];
    const column = next[id] as { enabled?: boolean } | undefined;
    if (!hasData || !column?.enabled) continue;
    if (!rows.some(hasData)) next[id] = { ...column, enabled: false };
  }

  if (reactive.includes('lapTimeDeltas') && config.lapTimeDeltas?.enabled) {
    const lapDeltaCount = rows.reduce((max, r) => {
      const deltas = r.lapTimeDeltas ?? [];
      let n = 0;
      while (n < deltas.length && Number.isFinite(deltas[n])) n++;
      return Math.max(max, n);
    }, 0);
    const shownLaps = Math.min(
      config.lapTimeDeltas.numLaps ?? 0,
      lapDeltaCount
    );
    next.lapTimeDeltas = {
      ...config.lapTimeDeltas,
      enabled: shownLaps > 0,
      numLaps: Math.max(1, shownLaps),
    };
  }
  return next as unknown as T;
};

/** Which columns are visible: changes only when a column appears or hides. */
export const reactiveColumnsKey = (config: object | undefined): string =>
  config
    ? Object.keys(REACTIVE_COLUMNS)
        .map((id) => {
          const column = (config as Record<string, unknown>)[id] as
            { enabled?: boolean; numLaps?: number } | undefined;
          return `${column?.enabled ? 1 : 0}${column?.numLaps ?? ''}`;
        })
        .join('|')
    : '';
