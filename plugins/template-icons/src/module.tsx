import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { IconBundleBlueprint } from '@backstage/plugin-app-react';
import { icons } from './icons';

export default createFrontendModule({
  pluginId: 'app',
  extensions: [IconBundleBlueprint.make({ name: 'template-icons', params: { icons } })],
});
