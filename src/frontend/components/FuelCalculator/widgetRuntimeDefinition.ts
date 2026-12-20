import type { WidgetRuntimeDefinition } from '../../widgetRuntime';

export default {
  id: 'fuel',
  // Fork: track-state carries the player's pit road state for Auto Fuel.
  channels: ['fuel.projection', 'track-state.snapshot'],
  ratePreset: 'gapTiming',
} satisfies WidgetRuntimeDefinition;
