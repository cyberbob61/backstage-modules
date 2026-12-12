export type Saved = { widths?: number[]; container?: number; zoom?: number };
export type Limits = { container: number; canGrow: boolean };

const MIN_WIDTH = 48;
const MIN_ZOOM = 0.7;
const MAX_ZOOM = 1.5;
const STORAGE_KEY = 'resizable-tables';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/**
 * Moves the right edge of a column. The next column gives or takes the space.
 * Once it is at its minimum, the table grows and its wrapper scrolls.
 */
export const resize = (widths: number[], index: number, delta: number, { container, canGrow }: Limits): number[] => {
  const next = [...widths];
  const min = (i: number) => Math.min(MIN_WIDTH, widths[i]);
  const last = index === widths.length - 1;
  if (last) {
    // A table that is narrower than its wrapper by design must not jump to the full width.
    const fill = Math.min(container, sum(widths)) - (sum(widths) - widths[index]);
    next[index] = Math.max(widths[index] + delta, min(index), fill);
    if (!canGrow) next[index] = Math.min(next[index], container - (sum(widths) - widths[index]));
    return next;
  }
  const wanted = Math.max(delta, min(index) - widths[index]);
  const given = Math.min(wanted, widths[index + 1] - min(index + 1));
  next[index] += canGrow ? wanted : given;
  next[index + 1] -= given;
  return next;
};

/** Adapts saved widths to the current space: fills it, shrinks only so far, then scrolls. */
export const fit = (widths: number[], savedContainer: number, { container, canGrow }: Limits): number[] => {
  const fill = container / sum(widths);
  if (sum(widths) < savedContainer - 2) return canGrow || fill >= 1 ? widths : widths.map(w => w * fill);
  const scale = canGrow ? Math.max(0.7, container / savedContainer, fill) : fill;
  return widths.map(w => w * scale);
};

export const stepZoom = (zoom: number, direction: 1 | -1) =>
  Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(zoom * 10 + direction) / 10));

/** The same list on the same page type shares its settings, whatever the entity is. */
export const keyOf = (pathname: string, labels: string[]) =>
  [pathname.split('/')[1] ?? '', ...labels.map(label => label.trim())].join('|');

export const load = (): Record<string, Saved> => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
};

export const store = (all: Record<string, Saved>) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Private mode or a full storage: the settings last until the page is reloaded.
  }
};
