export const SELF = '@cyberbob61/backstage-plugin-module-manager';

/** Without these there is no page to switch things back on. */
export const LOCKED = [SELF, '@backstage/plugin-user-settings'];

const DISABLED_KEY = 'module-manager.disabled';
const TRIAL_KEY = 'module-manager.trial';
const FAILED_KEY = 'module-manager.failed';
const RESET_PARAM = 'enable-all-modules';
const WAIT_MS = 8000;

type Trial = { previous: string[]; started?: boolean };

const read = <T>(storage: Storage, key: string): T | undefined => {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
};

const write = (storage: Storage, key: string, value: unknown) => {
  try {
    if (value === undefined) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is blocked: every module stays on.
  }
};

export const getDisabled = (): string[] => {
  const value = read<unknown>(localStorage, DISABLED_KEY);
  return Array.isArray(value) ? value.filter(name => typeof name === 'string' && !LOCKED.includes(name)) : [];
};

const setDisabled = (names: string[]) => write(localStorage, DISABLED_KEY, names.length ? names : undefined);

/** Names that were switched off when the app failed to start, until the message is dismissed. */
export const getFailed = () => read<string[]>(sessionStorage, FAILED_KEY) ?? [];
export const clearFailed = () => write(sessionStorage, FAILED_KEY, undefined);

/** Saves the new set. It stays on trial until the Modules page opens with it once. */
export const apply = (names: string[]) => {
  write(sessionStorage, TRIAL_KEY, { previous: getDisabled() } satisfies Trial);
  setDisabled(names);
  clearFailed();
};

export const confirmStart = () => write(sessionStorage, TRIAL_KEY, undefined);

/**
 * The app is reloaded from the Modules page, so that page must come back. A missing package can break
 * the menu and take every page with it. Then reload once more, and `startUp` restores the previous set.
 */
export const watchStart = (reload = () => window.location.reload()) => {
  if (!read<Trial>(sessionStorage, TRIAL_KEY)) return;
  const path = window.location.pathname;
  setTimeout(() => {
    if (window.location.pathname !== path) confirmStart();
    else if (read<Trial>(sessionStorage, TRIAL_KEY)) reload();
  }, WAIT_MS);
};

/** Adds the disabled packages to `app.packages.exclude` in the config that Backstage reads from the window. */
const excludePackages = (names: string[]) => {
  const target = window as { __APP_CONFIG__?: any };
  const config = target.__APP_CONFIG__ ?? {};
  const packages = typeof config.app?.packages === 'object' ? config.app.packages : {};
  const exclude = Array.from(new Set([...(packages.exclude ?? []), ...names]));
  target.__APP_CONFIG__ = { ...config, app: { ...config.app, packages: { ...packages, exclude } } };
};

export const startUp = () => {
  const url = new URL(window.location.href);
  if (url.searchParams.has(RESET_PARAM)) {
    url.searchParams.delete(RESET_PARAM);
    window.history.replaceState(window.history.state, '', url);
    setDisabled([]);
    confirmStart();
  }

  const trial = read<Trial>(sessionStorage, TRIAL_KEY);
  if (trial?.started) {
    // The Modules page never opened with the new set, so go back to the one that worked.
    write(sessionStorage, FAILED_KEY, getDisabled().filter(name => !trial.previous.includes(name)));
    setDisabled(trial.previous);
    confirmStart();
  } else if (trial) {
    write(sessionStorage, TRIAL_KEY, { ...trial, started: true });
    const timer = setInterval(() => {
      if (!read<Trial>(sessionStorage, TRIAL_KEY)) clearInterval(timer);
      else if (document.querySelector('#root h2')?.textContent === 'App startup failed') window.location.reload();
    }, 300);
  }

  const disabled = getDisabled();
  if (disabled.length) excludePackages(disabled);
};
