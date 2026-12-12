import { Entity, stringifyEntityRef } from '@backstage/catalog-model';

export type GraphNode = { id: string; entity: Entity; title: string; system?: string; owner?: string };
/** The source needs the target to work. */
export type GraphEdge = { id: string; source: string; target: string };
export type Graph = { nodes: GraphNode[]; edges: GraphEdge[]; systems: Record<string, string> };

const titleOf = (e: Entity) => e.metadata.title ?? e.metadata.name;
const ownerOf = (e: Entity) => e.relations?.find(r => r.type === 'ownedBy')?.targetRef.split('/').pop();

const NODE_KINDS = ['Component', 'API', 'Resource'];

// Catalog relations come in pairs (dependsOn / dependencyOf). One of each pair is enough.
// An API is served by its provider, so the arrow goes from the API to the component.
const toEdge = (type: string, self: string, other: string): [string, string] | undefined => {
  if (type === 'dependsOn' || type === 'consumesApi') return [self, other];
  if (type === 'providesApi') return [other, self];
  return undefined;
};

export const buildGraph = (entities: Entity[]): Graph => {
  const nodes = entities
    .filter(e => NODE_KINDS.includes(e.kind))
    .map(entity => ({
      id: stringifyEntityRef(entity),
      entity,
      title: titleOf(entity),
      owner: ownerOf(entity),
      system: entity.relations?.find(r => r.type === 'partOf' && r.targetRef.startsWith('system:'))?.targetRef,
    }));
  const ids = new Set(nodes.map(n => n.id));
  const edges = new Map<string, GraphEdge>();
  for (const { id, entity } of nodes) {
    for (const r of entity.relations ?? []) {
      const pair = toEdge(r.type, id, r.targetRef);
      if (!pair || pair[0] === pair[1] || !pair.every(ref => ids.has(ref))) continue;
      const key = pair.join('>');
      edges.set(key, { id: key, source: pair[0], target: pair[1] });
    }
  }
  const systems = Object.fromEntries(
    entities.filter(e => e.kind === 'System').map(e => [stringifyEntityRef(e), titleOf(e)]),
  );
  return { nodes, edges: [...edges.values()], systems };
};

/** Follows arrows from a node. Returns every reached node with its distance. */
export const reach = (graph: Graph, start: string, direction: 'needs' | 'usedBy', maxDepth = Infinity) => {
  const next = new Map<string, string[]>();
  for (const { source, target } of graph.edges) {
    const [from, to] = direction === 'needs' ? [source, target] : [target, source];
    next.set(from, [...(next.get(from) ?? []), to]);
  }
  const found = new Map<string, number>([[start, 0]]);
  let layer = [start];
  for (let depth = 1; layer.length > 0 && depth <= maxDepth; depth++) {
    const following = [...new Set(layer.flatMap(id => next.get(id) ?? []))].filter(id => !found.has(id));
    for (const id of following) found.set(id, depth);
    layer = following;
  }
  found.delete(start);
  return found;
};

export const subgraph = (graph: Graph, keep: Set<string>): Graph => ({
  ...graph,
  nodes: graph.nodes.filter(n => keep.has(n.id)),
  edges: graph.edges.filter(e => keep.has(e.source) && keep.has(e.target)),
});

/** The given nodes plus everything directly connected to them. */
export const withNeighbours = (graph: Graph, ids: Set<string>) => {
  const keep = new Set(ids);
  for (const { source, target } of graph.edges) {
    if (ids.has(source)) keep.add(target);
    if (ids.has(target)) keep.add(source);
  }
  return keep;
};
