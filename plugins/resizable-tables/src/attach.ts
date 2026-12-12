import { fit, keyOf, load, resize, Saved, stepZoom, store } from './model';
import './tables.css';

type Hit = { table: HTMLTableElement; index: number };
type Drag = Hit & { pointer: number; x: number; widths: number[]; moved: boolean };
type Rect = { left: number; right: number; top: number; bottom: number };

const headCells = (table: HTMLTableElement) => Array.from(table.tHead?.rows[0]?.cells ?? []);

const isSupported = (table: HTMLTableElement) => {
  const cells = headCells(table);
  return cells.length > 0 && cells.every(cell => cell.colSpan === 1)
    && !table.closest('[data-no-resize]') && getComputedStyle(table).display === 'table';
};

const limitsOf = (table: HTMLTableElement) => {
  const parent = table.parentElement!;
  const style = getComputedStyle(parent);
  return {
    container: parent.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0),
    canGrow: ['auto', 'scroll'].includes(style.overflowX),
  };
};

/** The part of the table that is not hidden by the window or by a scrolling parent. */
const visibleRect = (table: HTMLTableElement): Rect => {
  const { left, right, top, bottom } = table.getBoundingClientRect();
  const rect = {
    left: Math.max(left, 0), right: Math.min(right, window.innerWidth),
    top: Math.max(top, 0), bottom: Math.min(bottom, window.innerHeight),
  };
  for (let el = table.parentElement; el && el !== document.body; el = el.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(el);
    if (overflowX !== 'visible' || overflowY !== 'visible') {
      const box = el.getBoundingClientRect();
      rect.left = Math.max(rect.left, box.left);
      rect.right = Math.min(rect.right, box.right);
      rect.top = Math.max(rect.top, box.top);
      rect.bottom = Math.min(rect.bottom, box.bottom);
    }
  }
  return rect;
};

/**
 * Makes every table on the page resizable and returns a cleanup function.
 * Tables belong to React, so nothing is inserted into them: each one gets
 * a `data-rt` attribute, and its size lives in a separate style sheet.
 */
export const attach = () => {
  const saved = load();
  const ids = new WeakMap<HTMLTableElement, string>();
  const rules = new Map<HTMLTableElement, string>();
  const observed = new Map<HTMLTableElement, Element>();
  let counter = 0;
  let frame = 0;
  let active: HTMLTableElement | undefined;
  let drag: Drag | undefined;
  let blockClick = false;

  const sheet = document.createElement('style');
  document.head.append(sheet);

  const line = document.createElement('div');
  line.className = 'rt-line';
  const panel = document.createElement('div');
  panel.className = 'rt-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Table size');
  const button = (text: string, label: string, onClick: () => void) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = text;
    el.title = label;
    el.setAttribute('aria-label', label);
    el.addEventListener('click', onClick);
    panel.append(el);
    return el;
  };
  const smaller = button('−', 'Smaller table', () => zoomBy(-1));
  const reset = button('100%', 'Reset table size', () => resetSize());
  const larger = button('+', 'Larger table', () => zoomBy(1));
  line.hidden = true;
  panel.hidden = true;

  const key = (table: HTMLTableElement) =>
    keyOf(window.location.pathname, headCells(table).map(c => c.textContent || c.getAttribute('aria-label') || ''));

  const writeSheet = () => {
    const text = Array.from(rules.values()).join('\n');
    if (sheet.textContent !== text) sheet.textContent = text;
  };

  const setRule = (table: HTMLTableElement, { widths, container, zoom = 1 }: Saved) => {
    const at = `table[data-rt="${ids.get(table)}"]`;
    const css: string[] = [];
    if (zoom !== 1) css.push(`${at}{zoom:${zoom}!important}`);
    const sized = Boolean(widths && container && widths.length === headCells(table).length);
    if (widths && container && sized) {
      const limits = limitsOf(table);
      if (limits.container <= 0) return;
      const px = (value: number) => `${(value / zoom).toFixed(2)}px`;
      const current = fit(widths, container, limits);
      css.push(`${at}{table-layout:fixed!important;min-width:0!important;max-width:none!important;width:${px(current.reduce((a, b) => a + b, 0))}!important}`);
      current.forEach((width, i) => css.push(`${at}>thead>tr:first-child>:nth-child(${i + 1}){width:${px(width)}!important}`));
    }
    table.toggleAttribute('data-rt-sized', sized);
    rules.set(table, css.join('\n'));
  };

  const place = () => {
    if (!active?.isConnected) {
      active = undefined;
      panel.hidden = true;
      return;
    }
    const rect = visibleRect(active);
    panel.hidden = rect.right - rect.left < 120 || rect.bottom - rect.top < 40;
    panel.style.left = `${(rect.left + rect.right) / 2}px`;
    const parent = active.parentElement!;
    const scrollbar = parent.scrollWidth > parent.clientWidth ? parent.offsetHeight - parent.clientHeight : 0;
    panel.style.top = `${Math.min(rect.bottom + scrollbar - 4, window.innerHeight - 40)}px`;
  };

  const percent = () => {
    const zoom = (active && saved[key(active)]?.zoom) || 1;
    reset.textContent = `${Math.round(zoom * 100)}%`;
    smaller.disabled = stepZoom(zoom, -1) === zoom;
    larger.disabled = stepZoom(zoom, 1) === zoom;
  };

  function save(table: HTMLTableElement, change: Saved) {
    const id = key(table);
    const next = { ...saved[id], ...change };
    if (next.zoom === 1) delete next.zoom;
    if (!next.widths) {
      delete next.widths;
      delete next.container;
    }
    if (Object.keys(next).length) saved[id] = next;
    else delete saved[id];
    store(saved);
    scan();
    place();
    percent();
  }

  function zoomBy(direction: 1 | -1) {
    if (active) save(active, { zoom: stepZoom(saved[key(active)]?.zoom ?? 1, direction) });
  }
  function resetSize() {
    if (active) save(active, { zoom: 1, widths: undefined });
  }
  document.body.append(line, panel);

  const resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => schedule());

  function scan() {
    for (const [table, parent] of observed) {
      if (!table.isConnected || table.parentElement !== parent) {
        resizes?.unobserve(parent);
        observed.delete(table);
        rules.delete(table);
      }
    }
    document.querySelectorAll('table').forEach(table => {
      if (!isSupported(table)) {
        if (ids.has(table)) {
          table.removeAttribute('data-rt');
          table.removeAttribute('data-rt-sized');
          rules.delete(table);
        }
        return;
      }
      if (!ids.has(table)) ids.set(table, String(++counter));
      if (table.dataset.rt !== ids.get(table)) table.dataset.rt = ids.get(table);
      if (!observed.has(table)) {
        observed.set(table, table.parentElement!);
        resizes?.observe(table.parentElement!);
      }
      if (drag?.table !== table) setRule(table, saved[key(table)] ?? {});
    });
    writeSheet();
  }

  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      scan();
      if (active) {
        place();
        percent();
      }
    });
  }

  const tableAt = (target: EventTarget | null) => {
    const table = target instanceof Element ? target.closest<HTMLTableElement>('table[data-rt]') : null;
    return table ?? undefined;
  };

  const hitAt = (event: PointerEvent | MouseEvent): Hit | undefined => {
    const table = tableAt(event.target);
    const row = table?.tHead?.rows[0];
    if (!table || !row?.contains(event.target as Node)) return undefined;
    const reach = 'pointerType' in event && event.pointerType === 'touch' ? 14 : 6;
    const index = headCells(table).findIndex(cell => Math.abs(cell.getBoundingClientRect().right - event.clientX) <= reach);
    return index < 0 ? undefined : { table, index };
  };

  const showLine = (hit?: Hit) => {
    line.hidden = !hit;
    document.documentElement.toggleAttribute('data-rt-edge', Boolean(hit));
    if (!hit) return;
    const rect = visibleRect(hit.table);
    const x = headCells(hit.table)[hit.index].getBoundingClientRect().right;
    line.hidden = x < rect.left || x > rect.right + 1;
    line.style.left = `${Math.min(x, rect.right - 1)}px`;
    line.style.top = `${rect.top}px`;
    line.style.height = `${rect.bottom - rect.top}px`;
  };

  const activate = (event: PointerEvent) => {
    if (panel.contains(event.target as Node)) return;
    const table = tableAt(event.target);
    if (table === active) return;
    // The panel hangs over the bottom edge, so leave a way to reach it.
    if (!table && active) {
      const box = panel.getBoundingClientRect();
      if (event.clientX > box.left - 12 && event.clientX < box.right + 12 && event.clientY > box.top - 12 && event.clientY < box.bottom + 12) return;
    }
    active = table;
    place();
    percent();
  };

  const onMove = (event: PointerEvent) => {
    if (!drag) {
      activate(event);
      showLine(event.buttons ? undefined : hitAt(event));
      return;
    }
    if (event.pointerId !== drag.pointer) return;
    const delta = event.clientX - drag.x;
    if (!drag.moved && Math.abs(delta) < 3) return;
    drag.moved = true;
    const limits = limitsOf(drag.table);
    const widths = resize(drag.widths, drag.index, delta, limits);
    setRule(drag.table, { widths, container: limits.container, zoom: saved[key(drag.table)]?.zoom });
    writeSheet();
    showLine(drag);
    place();
  };

  const onDown = (event: PointerEvent) => {
    blockClick = false;
    if (drag) return;
    activate(event);
    const hit = event.button === 0 ? hitAt(event) : undefined;
    if (!hit) return;
    event.preventDefault();
    event.stopPropagation();
    blockClick = true;
    drag = { ...hit, pointer: event.pointerId, x: event.clientX, moved: false, widths: headCells(hit.table).map(c => c.getBoundingClientRect().width) };
    showLine(hit);
  };

  const finish = (keep: boolean) => {
    if (!drag) return;
    const { table, moved } = drag;
    const widths = headCells(table).map(c => c.getBoundingClientRect().width);
    drag = undefined;
    showLine();
    if (moved && keep && table.isConnected) save(table, { widths, container: limitsOf(table).container });
    else scan();
  };
  const onUp = (event: PointerEvent) => event.pointerId === drag?.pointer && finish(true);
  const onCancel = (event: PointerEvent) => event.pointerId === drag?.pointer && finish(false);

  // A click on the edge must not sort the table.
  const onClick = (event: MouseEvent) => {
    if (!blockClick) return;
    blockClick = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const onDoubleClick = (event: MouseEvent) => {
    const hit = hitAt(event);
    if (!hit) return;
    event.preventDefault();
    event.stopPropagation();
    save(hit.table, { widths: undefined });
    showLine();
  };
  const onDragStart = (event: DragEvent) => drag && event.preventDefault();
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !drag) return;
    event.stopPropagation();
    finish(false);
  };
  const onScroll = () => {
    if (active) place();
    if (!drag) showLine();
  };
  const onLeave = () => {
    if (drag) return;
    active = undefined;
    place();
    showLine();
  };

  const mutations = new MutationObserver(schedule);
  mutations.observe(document.body, { childList: true, characterData: true, subtree: true });
  const cleanups: (() => void)[] = [];
  const listen = (target: EventTarget, handlers: Record<string, (event: any) => void>) =>
    Object.entries(handlers).forEach(([type, handler]) => {
      target.addEventListener(type, handler, true);
      cleanups.push(() => target.removeEventListener(type, handler, true));
    });
  listen(document, {
    pointermove: onMove, pointerdown: onDown, pointerup: onUp, pointercancel: onCancel,
    click: onClick, dblclick: onDoubleClick, dragstart: onDragStart, keydown: onKey, scroll: onScroll,
  });
  listen(window, { resize: schedule });
  document.documentElement.addEventListener('pointerleave', onLeave);
  cleanups.push(() => document.documentElement.removeEventListener('pointerleave', onLeave));
  scan();

  return () => {
    cleanups.forEach(remove => remove());
    mutations.disconnect();
    resizes?.disconnect();
    cancelAnimationFrame(frame);
    [sheet, line, panel].forEach(el => el.remove());
    document.documentElement.removeAttribute('data-rt-edge');
    document.querySelectorAll('table[data-rt]').forEach(table => {
      table.removeAttribute('data-rt');
      table.removeAttribute('data-rt-sized');
    });
  };
};
