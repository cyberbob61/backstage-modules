# Backstage modules: guide for AI agents

Every module is a folder in `plugins/` that people copy into their own Backstage app. Keep it self-contained.

## Rules for every module

- No imports from an app or another repository. Only packages listed in its `package.json`.
- Own class prefix (`dg-` for dependency-graph, `rt-` for resizable-tables). Colors go through public `--<prefix>-*` variables with built-in light and dark values.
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
