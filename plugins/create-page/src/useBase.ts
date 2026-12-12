import { useRouteRef } from '@backstage/frontend-plugin-api';
import scaffolderPlugin from '@backstage/plugin-scaffolder/alpha';

/** Where the Create page lives, an app can move it in its config. */
export const useBase = () => useRouteRef(scaffolderPlugin.routes.root)?.() ?? '/create';
