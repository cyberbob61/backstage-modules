import { useEffect } from 'react';
import { AppRootElementBlueprint, createFrontendModule } from '@backstage/frontend-plugin-api';
import { attach } from './attach';

const ResizableTables = () => {
  useEffect(() => attach(), []);
  return null;
};

export default createFrontendModule({
  pluginId: 'app',
  extensions: [
    AppRootElementBlueprint.make({
      name: 'resizable-tables',
      params: { element: <ResizableTables /> },
    }),
  ],
});
