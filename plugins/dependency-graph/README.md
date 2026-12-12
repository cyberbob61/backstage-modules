# Dependency graph for Backstage

Replaces the stock catalog graph page and the relations card on entity pages.

![Dependency graph](docs/graph.png)

- **Springy links.** Drag a node and the rest follow. Drag a whole system by its background.
- **Your layout stays.** A node remains where you drop it, and the browser remembers it. Double-click releases a node.
- **Impact view.** Select a node to see everything that breaks if it fails and everything it needs to work.
- **One direction.** An arrow always points to what is needed. An API points to the component that provides it.
- **Filters.** Find a node by name, filter by system or owner. Filters and the selected node are kept in the link.

| Selected node | Dark theme |
|---|---|
| ![Selected node](docs/selected.png) | ![Dark theme](docs/dark.png) |

Card on the entity page:

![Card](docs/card.png)

## Install

Requires a Backstage app on the new frontend system. Tested with Backstage 1.57.4. The package is not on npm, so copy the folder into your app:

```sh
git clone --depth 1 https://github.com/cyberbob61/backstage-modules.git
cp -r backstage-modules/plugins/dependency-graph my-backstage-app/plugins/
cd my-backstage-app
yarn workspace app add @cyberbob61/backstage-plugin-dependency-graph@workspace:^
yarn start
```

The app must have `@backstage/plugin-catalog-graph` installed, a new app has it by default. With `app.packages: all` in `app-config.yaml`, also the default, no code changes are needed. Otherwise add the module to `createApp`:

```ts
import dependencyGraph from '@cyberbob61/backstage-plugin-dependency-graph';

export default createApp({ features: [dependencyGraph] });
```

If your config sets `title` or `height` for `entity-card:catalog-graph/relations`, remove them. This card does not have these options.

## Data

The graph shows components, APIs and resources and groups them by system. Links come from the usual `catalog-info.yaml` fields: `dependsOn`, `consumesApis`, `providesApis` and `system`.

## Colors

Light and dark themes are built in. To match your theme, set any of these variables on `body`:

```css
body {
  --dg-accent: #1f5eff;
  --dg-surface: #ffffff;
}
```

All names: `surface`, `muted`, `hover`, `border`, `text`, `text-2`, `text-3`, `accent`, and `blue`, `teal`, `violet`, `amber`, `green`, `red` with a `-soft` background for each.

## Limits

The page loads all components, APIs and resources at once. It was checked with about 20 nodes, not with hundreds. For a large catalog, link to a filtered page such as `/catalog-graph?system=system:default/checkout`.

## Third-party packages

[d3-force](https://github.com/d3/d3-force) (ISC) and [Remix Icon](https://remixicon.com) (Apache 2.0) are installed as dependencies.
