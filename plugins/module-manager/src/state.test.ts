import { apply, confirmStart, getDisabled, getFailed, LOCKED, startUp, watchStart } from './state';

const config = () => (window as any).__APP_CONFIG__;

describe('module manager state', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    delete (window as any).__APP_CONFIG__;
    window.history.replaceState(null, '', '/settings');
  });
  afterEach(() => jest.useRealTimers());

  it('leaves the config alone when nothing is disabled', () => {
    startUp();
    expect(config()).toBeUndefined();
  });

  it('excludes disabled packages and keeps the rest of the config', () => {
    (window as any).__APP_CONFIG__ = { app: { title: 'Portal', packages: { exclude: ['x'] } } };
    apply(['a']);
    startUp();
    expect(config()).toEqual({ app: { title: 'Portal', packages: { exclude: ['x', 'a'] } } });
  });

  it('never disables the manager or Settings', () => {
    apply([...LOCKED, 'a']);
    expect(getDisabled()).toEqual(['a']);
  });

  it('keeps a set that started once', () => {
    apply(['a']);
    startUp();
    confirmStart();
    startUp();
    expect(getDisabled()).toEqual(['a']);
    expect(getFailed()).toEqual([]);
  });

  it('returns to the previous set when a start did not finish', () => {
    apply(['a']);
    confirmStart();
    apply(['a', 'b']);
    startUp();
    startUp();
    expect(getDisabled()).toEqual(['a']);
    expect(getFailed()).toEqual(['b']);
    expect(config().app.packages.exclude).toContain('a');
  });

  it('reloads when the page does not come back, but not after it did or the user moved on', () => {
    const reload = jest.fn();
    apply(['a']);
    watchStart(reload);
    confirmStart();
    jest.advanceTimersByTime(10000);
    expect(reload).not.toHaveBeenCalled();

    apply(['a']);
    watchStart(reload);
    window.history.replaceState(null, '', '/catalog');
    jest.advanceTimersByTime(10000);
    expect(reload).not.toHaveBeenCalled();

    apply(['a']);
    watchStart(reload);
    jest.advanceTimersByTime(10000);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('switches everything on from the link', () => {
    apply(['a']);
    window.history.replaceState(null, '', '/catalog?x=1&enable-all-modules');
    startUp();
    expect(getDisabled()).toEqual([]);
    expect(window.location.search).toBe('?x=1');
  });

  it('survives broken storage', () => {
    localStorage.setItem('module-manager.disabled', '{oops');
    startUp();
    expect(getDisabled()).toEqual([]);
  });
});
