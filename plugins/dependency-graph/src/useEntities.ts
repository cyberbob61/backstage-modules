import { useEffect, useState } from 'react';
import { Entity } from '@backstage/catalog-model';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';

type State = { entities: Entity[]; loading: boolean; error?: Error };

export const useEntities = () => {
  const catalogApi = useApi(catalogApiRef);
  const [state, setState] = useState<State>({ entities: [], loading: true });
  useEffect(() => {
    let active = true;
    catalogApi.getEntities({ filter: { kind: ['Component', 'API', 'Resource', 'System'] } }).then(
      ({ items }) => active && setState({ entities: items, loading: false }),
      error => active && setState({ entities: [], loading: false, error }),
    );
    return () => {
      active = false;
    };
  }, [catalogApi]);
  return state;
};
