# Backstage modules: guide for AI agents

Every module is a folder in `plugins/` that people copy into their own Backstage app. Keep it self-contained.

## Rules for every module

- No imports from an app or another repository. Only packages listed in its `package.json`.
- Own class prefix (`dg-` for dependency-graph). Colors go through public `--dg-*` variables with built-in light and dark values.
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
