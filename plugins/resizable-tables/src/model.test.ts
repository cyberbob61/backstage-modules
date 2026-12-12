import { fit, keyOf, load, resize, stepZoom } from './model';

const scrolls = { container: 600, canGrow: true };
const fixed = { container: 600, canGrow: false };

describe('resizable tables model', () => {
  it('moves space between two neighbours', () => {
    expect(resize([300, 200, 100], 0, 50, scrolls)).toEqual([350, 150, 100]);
    expect(resize([300, 200, 100], 0, -50, scrolls)).toEqual([250, 250, 100]);
  });

  it('keeps a minimum width, also for a column that is already narrower', () => {
    expect(resize([300, 200, 100], 0, -900, scrolls)).toEqual([48, 452, 100]);
    expect(resize([540, 40, 20], 1, -100, scrolls)).toEqual([540, 40, 20]);
  });

  it('grows the table only when its wrapper can scroll', () => {
    expect(resize([300, 200, 100], 0, 300, scrolls)).toEqual([600, 48, 100]);
    expect(resize([300, 200, 100], 0, 300, fixed)).toEqual([452, 48, 100]);
  });

  it('resizes the table by its last edge but never below the wrapper', () => {
    expect(resize([300, 200, 100], 2, 80, scrolls)).toEqual([300, 200, 180]);
    expect(resize([300, 200, 100], 2, -80, scrolls)).toEqual([300, 200, 100]);
    expect(resize([300, 200, 100], 2, 80, fixed)).toEqual([300, 200, 100]);
  });

  it('fits saved widths into another window size', () => {
    expect(fit([400, 200], 600, { container: 1200, canGrow: true })).toEqual([800, 400]);
    expect(fit([400, 200], 600, { container: 300, canGrow: true })).toEqual([280, 140]);
    expect(fit([400, 200], 600, { container: 300, canGrow: false })).toEqual([200, 100]);
  });

  it('keeps a small table small', () => {
    const wide = { container: 1200, canGrow: true };
    expect(resize([100, 100, 100], 1, 60, wide)).toEqual([100, 160, 48]);
    expect(resize([100, 100, 100], 2, 40, wide)).toEqual([100, 100, 140]);
    expect(fit([100, 160, 48], 1200, wide)).toEqual([100, 160, 48]);
  });

  it('steps the zoom without rounding drift and within limits', () => {
    expect(stepZoom(1.1, 1)).toBe(1.2);
    expect(stepZoom(0.7, -1)).toBe(0.7);
    expect(stepZoom(1.5, 1)).toBe(1.5);
  });

  it('shares settings between entities but not between lists', () => {
    expect(keyOf('/catalog/default/component/a', ['Name', 'Type'])).toBe(keyOf('/catalog/default/component/b', [' Name', 'Type']));
    expect(keyOf('/catalog', ['Name', 'Type'])).not.toBe(keyOf('/catalog', ['Name', 'Owner']));
  });

  it('ignores broken storage', () => {
    localStorage.setItem('resizable-tables', '{oops');
    expect(load()).toEqual({});
  });
});
