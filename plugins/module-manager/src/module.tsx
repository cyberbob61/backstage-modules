import { ReactNode } from 'react';
import { createFrontendFeatureLoader, createFrontendModule, SubPageBlueprint } from '@backstage/frontend-plugin-api';
import { AppRootWrapperBlueprint } from '@backstage/plugin-app-react';
import { watchStart } from './state';

let watching = false;

/**
 * Its children appear only after the sign-in, when the real app is about to render.
 * Not an effect on purpose: when the app crashes, React removes this component and effects never run.
 */
const StartCheck = ({ children }: { children: ReactNode }) => {
  if (children && !watching) {
    watching = true;
    watchStart();
  }
  return <>{children}</>;
};

export default createFrontendFeatureLoader({
  loader: () => [
    createFrontendModule({
      pluginId: 'user-settings',
      extensions: [
        SubPageBlueprint.make({
          name: 'modules',
          attachTo: { id: 'page:user-settings', input: 'pages' },
          params: {
            path: 'modules',
            title: 'Modules',
            loader: () => import('./ModulesPage').then(m => <m.ModulesPage />),
          },
        }),
      ],
    }),
    createFrontendModule({
      pluginId: 'app',
      extensions: [AppRootWrapperBlueprint.make({ name: 'module-manager', params: { component: StartCheck } })],
    }),
  ],
});
