# Module manager for Backstage

Adds a **Modules** tab to Settings. It lists the frontend plugins and modules installed in the app and switches them on and off.

![Modules tab](docs/modules.png)

- **What is installed.** Name, version, description or contents of each package. Your own packages come first, then the ones from Backstage.
- **Switches.** Changes apply after a reload. Without a module that replaces a stock page, the stock page is back.
- **Dependencies.** A package that another one needs stays on, and the page says which one needs it.
- **Safe to try.** If the app does not start or the tab does not open after a change, the previous set comes back by itself.
- **Always reachable.** The manager and Settings cannot be switched off.

| Changes waiting for a reload | Dark theme |
|---|---|
| ![Changes](docs/changes.png) | ![Dark theme](docs/dark.png) |

## This is a personal setting

The choice is saved in the browser, so it affects one person and not the whole app. It only hides the interface: backend plugins keep running and their APIs stay open. Do not use it to restrict access. To remove a package for everyone, use the Backstage config:

```yaml
app:
  packages:
    exclude:
      - '@backstage/plugin-kubernetes'
```

## Install

Requires a Backstage app on the new frontend system. Tested with Backstage 1.57.4. The package is not on npm, so copy the folder into your app:

```sh
git clone --depth 1 https://github.com/cyberbob61/backstage-modules.git
cp -r backstage-modules/plugins/module-manager my-backstage-app/plugins/
cd my-backstage-app
yarn workspace app add @cyberbob61/backstage-plugin-module-manager@workspace:^
yarn start
```

The app needs `app.packages: all` in `app-config.yaml`, the default in a new app. Only packages that Backstage finds this way can be listed and switched.

## If something goes wrong

Add `?enable-all-modules` to any address of the app to switch everything back on.

## Colors

Light and dark themes are built in. To match your theme, set any of these variables on `body`: `--mm-surface`, `--mm-muted`, `--mm-border`, `--mm-control`, `--mm-text`, `--mm-text-2`, `--mm-accent`, `--mm-on-accent`, `--mm-warn`, `--mm-warn-soft`.

## Limits

- Packages that the app imports in its own code, for example in `App.tsx`, stay on. The page says so.
- Dependencies are found through Backstage APIs. Code in your app may use a package directly: in a new app the menu needs Notifications and disappears without it. The Modules tab still opens, so you can switch it back on.
- `app.packages.exclude` and `window.__APP_CONFIG__` are public Backstage settings, but the list of found packages comes from an internal variable. A future Backstage version may change it.
