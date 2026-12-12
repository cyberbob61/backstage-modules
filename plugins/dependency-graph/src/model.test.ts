import { Entity } from '@backstage/catalog-model';
import { buildGraph, reach, subgraph, withNeighbours } from './model';

const entity = (kind: string, name: string, relations: [string, string][] = []): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind,
  metadata: { name },
  relations: relations.map(([type, targetRef]) => ({ type, targetRef })),
});

const entities = [
  entity('Component', 'web', [['consumesApi', 'api:default/orders'], ['ownedBy', 'group:default/shop']]),
  entity('API', 'orders', [['apiProvidedBy', 'component:default/orders'], ['apiConsumedBy', 'component:default/web']]),
  entity('Component', 'orders', [
    ['providesApi', 'api:default/orders'],
    ['dependsOn', 'resource:default/db'],
    ['dependsOn', 'resource:default/missing'],
    ['partOf', 'system:default/checkout'],
  ]),
  entity('Resource', 'db', [['dependencyOf', 'component:default/orders']]),
  entity('System', 'checkout'),
];
const graph = buildGraph(entities);

describe('dependency graph model', () => {
  it('keeps one edge per pair and skips unknown targets', () => {
    expect(graph.edges.map(e => e.id).sort()).toEqual([
      'api:default/orders>component:default/orders',
      'component:default/orders>resource:default/db',
      'component:default/web>api:default/orders',
    ]);
  });

  it('reads owner and system, and does not draw systems as nodes', () => {
    expect(graph.nodes).toHaveLength(4);
    expect(graph.nodes.find(n => n.id === 'component:default/web')?.owner).toBe('shop');
    expect(graph.nodes.find(n => n.id === 'component:default/orders')?.system).toBe('system:default/checkout');
  });

  it('follows the impact through an API', () => {
    expect([...reach(graph, 'resource:default/db', 'usedBy')]).toEqual([
      ['component:default/orders', 1],
      ['api:default/orders', 2],
      ['component:default/web', 3],
    ]);
    expect(reach(graph, 'component:default/web', 'needs', 1).size).toBe(1);
  });

  it('stops on cycles', () => {
    const loop = buildGraph([
      entity('Component', 'a', [['dependsOn', 'component:default/b']]),
      entity('Component', 'b', [['dependsOn', 'component:default/a']]),
    ]);
    expect([...reach(loop, 'component:default/a', 'needs').keys()]).toEqual(['component:default/b']);
  });

  it('cuts a part of the graph with its neighbours', () => {
    const part = subgraph(graph, withNeighbours(graph, new Set(['resource:default/db'])));
    expect(part.nodes).toHaveLength(2);
    expect(part.edges).toHaveLength(1);
  });
});
