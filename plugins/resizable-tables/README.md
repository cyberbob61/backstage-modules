# Resizable tables for Backstage

Lets people change the column widths and the size of every table in Backstage. Pages need no changes.

![Resizable tables](docs/columns.png)

- **Column width.** Drag the line between two headings. Double-click it to restore the original widths.
- **Table size.** Point at a table and use − and + below it, from 70% to 150%. Click the percentage to reset the size and the widths.
- **Remembered.** The browser keeps the settings for each kind of list, so all entity pages of the app share them.
- **Sorting still works.** A drag never sorts the table, a click on a heading still does.

| 80% | 120%, dark theme |
|---|---|
| ![Smaller table](docs/small.png) | ![Larger table](docs/large.png) |

## Install

Requires a Backstage app on the new frontend system. Tested with Backstage 1.57.4. The package is not on npm, so copy the folder into your app:

```sh
git clone --depth 1 https://github.com/cyberbob61/backstage-modules.git
cp -r backstage-modules/plugins/resizable-tables my-backstage-app/plugins/
cd my-backstage-app
yarn workspace app add @cyberbob61/backstage-plugin-resizable-tables@workspace:^
yarn start
```

With `app.packages: all` in `app-config.yaml`, the default in a new app, no code changes are needed. Otherwise add the module to `createApp`:

```ts
import resizableTables from '@cyberbob61/backstage-plugin-resizable-tables';

export default createApp({ features: [resizableTables] });
```

To turn it off without removing the package:

```yaml
app:
  extensions:
    - app-root-element:app/resizable-tables: false
```

## Which tables

Every HTML table with a heading row and no merged headings. To leave a table alone, put `data-no-resize` on it or on any element around it.

A table can grow wider than the page only if its wrapper scrolls (`overflow-x: auto`). Otherwise the columns share the space they have.

## Colors

Light and dark themes are built in. To match your theme, set any of these variables on `body`: `--rt-surface`, `--rt-hover`, `--rt-border`, `--rt-text`, `--rt-accent`.

## Limits

- Columns can be resized with a mouse, pen or finger, but not from the keyboard.
- TechDocs pages are not affected.
- The size uses the CSS `zoom` property. Firefox supports it since version 126.
