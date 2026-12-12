import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { useRouteRef } from '@backstage/frontend-plugin-api';
import catalogGraphPlugin from '@backstage/plugin-catalog-graph/alpha';
import { useEntity, useEntityRefLink } from '@backstage/plugin-catalog-react';
import { RiArrowRightLine } from '@remixicon/react';
import { buildGraph, reach, subgraph, withNeighbours } from './model';
import { TopologyView } from './TopologyView';
import { useEntities } from './useEntities';

export const GraphCard = () => {
  const { entity } = useEntity();
  const { entities, loading, error } = useEntities();
  const navigate = useNavigate();
  const link = useEntityRefLink();
  const graphPage = useRouteRef(catalogGraphPlugin.routes.catalogGraph);
  const ref = stringifyEntityRef(entity);
  const isSystem = entity.kind === 'System';

  const graph = useMemo(() => {
    const full = buildGraph(entities);
    const members = full.nodes.filter(n => n.system === ref).map(n => n.id);
    const keep = isSystem
      ? withNeighbours(full, new Set(members))
      : new Set([ref, ...reach(full, ref, 'needs', 2).keys(), ...reach(full, ref, 'usedBy', 2).keys()]);
    return subgraph(full, keep);
  }, [entities, ref, isSystem]);

  let message = '';
  if (error) message = 'Could not load the graph. Reload the page to try again.';
  else if (loading) message = 'Loading graph';
  else if (graph.edges.length === 0) message = 'No dependencies declared in catalog-info.yaml.';

  const open = (id?: string) => {
    const node = graph.nodes.find(n => n.id === id);
    if (node && id !== ref) navigate(link(node.entity));
  };
  const query = new URLSearchParams(isSystem ? { system: ref } : { focus: ref });

  return (
    <section className="dg dg-card">
      <header>
        <h2>Dependencies</h2>
        {graphPage && <Link to={`${graphPage()}?${query}`}>Open graph<RiArrowRightLine size={14} /></Link>}
      </header>
      {message ? (
        <p className="dg-empty">{message}</p>
      ) : (
        <div className="dg-card-body">
          <TopologyView graph={graph} selected={isSystem ? undefined : ref} onSelect={open} embedded />
        </div>
      )}
    </section>
  );
};
