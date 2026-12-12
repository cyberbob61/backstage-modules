import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Entity } from '@backstage/catalog-model';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef, EntityRefLink } from '@backstage/plugin-catalog-react';
import { ownerOf, stepsOf } from './lib';
import { Person } from './ui';
import { useBase } from './useBase';

/** Shows next to the form what the template is going to do. */
export const RunPreview = ({ namespace, name }: { namespace: string; name: string }) => {
  const catalogApi = useApi(catalogApiRef);
  const base = useBase();
  const [entity, setEntity] = useState<Entity>();
  useEffect(() => {
    let active = true;
    setEntity(undefined);
    catalogApi.getEntityByRef({ kind: 'Template', namespace, name }).then(
      e => active && setEntity(e),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [catalogApi, namespace, name]);

  if (!entity) return null;
  const steps = stepsOf(entity);
  return (
    <aside className="cp-panel cp-preview">
      {steps.length > 0 && (
        <>
          <h2>What will happen</h2>
          <ol>
            {steps.map(s => (
              <li key={s.id}>
                <b>{s.name}</b>
                {s.action && <Link to={`${base}/actions#${encodeURIComponent(s.action)}`}><code>{s.action}</code></Link>}
                {s.conditional && <small>Only under a condition</small>}
              </li>
            ))}
          </ol>
        </>
      )}
      <footer><Person name={ownerOf(entity)} /><EntityRefLink entityRef={entity} title="View in catalog" /></footer>
    </aside>
  );
};
