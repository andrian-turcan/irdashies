// Fork: resizing a widget in Edit Layout also scales its content, so text and
// rows grow and shrink with the box instead of only changing the area.
import type { WidgetLayout } from '@irdashies/types';
import { normalizeWidgetScale } from '@irdashies/types';

/**
 * The widget scale after resizing from `from` to `to`: the old scale times
 * the size ratio of the dimension that changed (width first). Moving without
 * resizing keeps the scale.
 */
export const scaleAfterResize = (
  scale: number | undefined,
  from: WidgetLayout,
  to: WidgetLayout
): number => {
  const current = normalizeWidgetScale(scale);
  let ratio = 1;
  if (to.width !== from.width && from.width > 0) ratio = to.width / from.width;
  else if (to.height !== from.height && from.height > 0)
    ratio = to.height / from.height;
  if (ratio === 1) return current;
  return normalizeWidgetScale(Math.round(current * ratio));
};
