# Backstage modules: guide for AI agents

Every module is a folder in `plugins/` that people copy into their own Backstage app. Keep it self-contained.

## Rules for every module

- No imports from an app or another repository. Only packages listed in its `package.json`.
- Own class prefix (`dg-` for dependency-graph, `rt-` for resizable-tables, `mm-` for module-manager, `cp-` for create-page). Colors go through public `--<prefix>-*` variables with built-in light and dark values.
- New frontend system only. `src/index.ts` has a default export, and `backstage.role` in `package.json` lets the app find it.
- README with an install section and screenshots in `docs/`.
- Check it in an untouched app from `npx @backstage/create-app`, not only in a themed one. Run `test`, `lint` and `build` of the package there.

## dependency-graph

`model.ts` turns catalog relations into a graph, `physics.ts` holds the d3-force setup, `TopologyView.tsx` draws SVG and handles the pointer, `GraphPage.tsx` and `GraphCard.tsx` use it, `module.tsx` replaces the stock page and card by reusing their ids.

- Every edge means "source needs target". An API points to its provider, otherwise the impact chain breaks at APIs.
- Positions are written straight to the DOM on each tick. Do not move them into React state, dragging will stutter.
- The pointer is captured on drag, so clicks and double-clicks are detected in `endDrag`, not with `onClick`.
- Hand-placed nodes are saved in localStorage under `dependency-graph.pins`.
- The page override passes `noHeader: true`, otherwise Backstage adds a second header.
- `index.ts` must stay a `.ts` file: `backstage-cli package build` looks for that entry.

Update screenshots with a running app that has the demo data from backstage-skins: `node plugins/dependency-graph/docs/screenshots.mjs http://localhost:7008`.

## resizable-tables

`attach.ts` handles the pointer for the whole document, `model.ts` holds the width and zoom math, `module.tsx` mounts it as an app root element.

- Tables belong to React. Never insert nodes into them or write inline styles. A table only gets `data-rt` attributes, its widths are rules in a separate style sheet.
- Listeners run in the capture phase, so a drag does not reach the sorting or column dragging of the table.
- Widths are stored in screen pixels together with the wrapper width. Inside a zoomed table they must be divided by the zoom.
- The storage key is the first path segment plus the headings, so tabs that reuse one table do not share widths.
- A table narrower than its wrapper must stay narrow after a drag.
- Test both a plain table and a Material one (`/api-docs` in an untouched app).

Update screenshots with a running app that has the demo data from backstage-skins: `node plugins/resizable-tables/docs/screenshots.mjs http://localhost:7008`.

## module-manager

`index.ts` calls `startUp` from `state.ts` while packages load, before Backstage reads its config. It adds the disabled packages to `app.packages.exclude` in `window.__APP_CONFIG__`. `packages.ts` reads the list of found packages, `needs.ts` finds dependencies through API factories, `ModulesPage.tsx` is the tab.

- The package must keep `sideEffects: true`, otherwise `startUp` may be dropped from the build.
- A new set is on trial until `ModulesPage` mounts after the reload. App root elements and wrappers also render during the sign-in phase, so they prove nothing.
- `watchStart` is called while rendering, not in an effect: effects never run when the app crashes.
- An extension with the id `api:app/...` replaces an API of the app itself. Nobody needs it, the original is back when the package is off.
- To test, switch off every package one by one and open several pages, in an untouched app too.

Update screenshots with a running app: `node plugins/module-manager/docs/screenshots.mjs http://localhost:7008`.

## template-icons

`icons.tsx` maps keys to elements, `module.tsx` adds them to the icons of the app. `create-page` shows them through the annotation `create-page/icon` and works without this module.

- No AWS logos or official AWS icons: the trademark guidelines of AWS allow plain text only and forbid to imitate its product icons. Files in `aws/` are our own: a colored tile with white lines on a 32 x 32 grid. Do not trace or copy the official shapes and colors.
- Files in `change/` are our own too, in the same style.
- Files in `kubernetes/` are copies from kubernetes/community. Do not change or recolor them.
- Elements are sized in `em`, the place that shows them sets the size.

## create-page

`module.tsx` overrides the sub-pages of the stock scaffolder plugin. `Frame.tsx` draws the title and tabs, `TemplatesPage.tsx`, `TasksPage.tsx` and `Reference.tsx` (Actions and Extensions) are the first screens. `TemplateViews.tsx` has the views of the templates, all of them draw the same `Item`. `schema.ts` turns JSON schemas into parameter lists.

- The form, the log of a run and the editor stay stock. They render inside the frame and are only restyled in the last part of `create.css`.
- Select stock elements by `Mui*` or `bui-*` classes and by structure. Names like `makeStyles-root-12` and `BackstageContent-root-19` exist only in dev, a production build renames them. Check the styles in a production build too.
- Keep honoring `groups`, `templateFilter`, `enableBackstageUi` and the template filter input of the stock page.
- Tabs that replace the whole stock page (Actions, Extensions) pass no children to `Frame`.
- Links use route refs through `useBase`, an app can move the page from `/create`.
- `docs/example-templates.yaml` has templates that run without GitHub.

Update screenshots with a running app that has these templates and a few runs: `node plugins/create-page/docs/screenshots.mjs http://localhost:7008`.
