import { createFrontendModule } from '@backstage/frontend-plugin-api';
import catalogGraphPlugin from '@backstage/plugin-catalog-graph/alpha';
import { EntityCardBlueprint } from '@backstage/plugin-catalog-react/alpha';

// Same ids as in the stock plugin, so these replace its page and its card.
export default createFrontendModule({
  pluginId: 'catalog-graph',
  extensions: [
    catalogGraphPlugin.getExtension('page:catalog-graph').override({
      factory: originalFactory =>
        originalFactory({
          params: {
            noHeader: true,
            loader: () => import('./GraphPage').then(m => <m.GraphPage />),
          },
        }),
    }),
    EntityCardBlueprint.make({
      name: 'relations',
      params: {
        type: 'content',
        filter: { kind: { $in: ['component', 'api', 'resource', 'system'] } },
        loader: () => import('./GraphCard').then(m => <m.GraphCard />),
      },
    }),
  ],
});
