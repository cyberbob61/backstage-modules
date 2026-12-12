import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Progress, ResponseErrorPanel } from '@backstage/core-components';
import { RiArrowRightLine, RiCloseLine, RiSearchLine } from '@remixicon/react';
import { useEntityRefLink } from '@backstage/plugin-catalog-react';
import { buildGraph, Graph, GraphNode, reach, subgraph, withNeighbours } from './model';
import { EntityIcon, Lifecycle } from './parts';
import { TopologyView } from './TopologyView';
import { useEntities } from './useEntities';

type Select = (id?: string) => void;
const steps = (n: number) => (n === 1 ? 'Direct' : `${n} steps away`);

const NodeRow = ({ node, note, onSelect }: { node: GraphNode; note: string; onSelect: Select }) => (
  <button type="button" className="dg-row" onClick={() => onSelect(node.id)}>
    <EntityIcon entity={node.entity} />
    <span className="dg-row-main"><b>{node.title}</b><small>{note}</small></span>
  </button>
);

const Reached = (props: { graph: Graph; found: Map<string, number>; title: string; empty: string; tone: string; onSelect: Select }) => (
  <>
    <h3><i className={`dg-key is-${props.tone}`} />{props.title}<span className="dg-num">{props.found.size}</span></h3>
    {props.found.size === 0 && <p>{props.empty}</p>}
    {[...props.found].map(([id, distance]) => {
      const node = props.graph.nodes.find(n => n.id === id);
      return node && <NodeRow key={id} node={node} note={steps(distance)} onSelect={props.onSelect} />;
    })}
  </>
);

const Details = ({ graph, node, onSelect }: { graph: Graph; node: GraphNode; onSelect: Select }) => {
  const link = useEntityRefLink();
  return (
    <>
      <header>
        <EntityIcon entity={node.entity} />
        <Link to={link(node.entity)}>{node.title}<RiArrowRightLine size={14} /></Link>
        <button type="button" className="dg-btn" aria-label="Clear selection" onClick={() => onSelect()}><RiCloseLine size={17} /></button>
      </header>
      <p>{node.entity.metadata.description ?? 'No description'}</p>
      <div className="dg-facts">
        <span>{node.owner ?? 'No owner'}</span>
        <Lifecycle entity={node.entity} />
      </div>
      <Reached graph={graph} found={reach(graph, node.id, 'usedBy')} tone="used" title="Affected if it fails" empty="Nothing depends on it." onSelect={onSelect} />
      <Reached graph={graph} found={reach(graph, node.id, 'needs')} tone="needs" title="Needs to work" empty="It has no dependencies." onSelect={onSelect} />
    </>
  );
};

const Summary = ({ graph, onSelect }: { graph: Graph; onSelect: Select }) => {
  const top = useMemo(
    () =>
      graph.nodes
        .map(node => ({ node, count: reach(graph, node.id, 'usedBy').size }))
        .filter(x => x.count > 0)
        .sort((a, b) => b.count - a.count || a.node.title.localeCompare(b.node.title))
        .slice(0, 5),
    [graph],
  );
  return (
    <>
      <h3>Most depended on</h3>
      {top.length === 0 && <p>No dependencies declared in catalog-info.yaml.</p>}
      {top.map(({ node, count }) => <NodeRow key={node.id} node={node} note={`Affects ${count} if it fails`} onSelect={onSelect} />)}
      <h3>How to use</h3>
      <ul>
        <li>An arrow points to what is needed.</li>
        <li>Click a node to see what it affects.</li>
        <li>Drag a node or a whole system. It stays where you drop it.</li>
        <li>Double-click a node to release it.</li>
      </ul>
    </>
  );
};

export const GraphPage = () => {
  const { entities, loading, error } = useEntities();
  const [params, setParams] = useSearchParams();
  const get = (key: string) => params.get(key) ?? '';
  const set = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    next.delete('rootEntityRefs[]');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const full = useMemo(() => buildGraph(entities), [entities]);
  const system = get('system');
  const owner = get('owner');
  const graph = useMemo(() => {
    if (!system && !owner) return full;
    const ids = full.nodes.filter(n => (!system || n.system === system) && (!owner || n.owner === owner)).map(n => n.id);
    return subgraph(full, withNeighbours(full, new Set(ids)));
  }, [full, system, owner]);

  // "rootEntityRefs[]" keeps links made by other Backstage pages working.
  const wanted = get('focus') || get('rootEntityRefs[]');
  const selected = full.nodes.find(n => n.id === wanted);
  const onGraph = graph.nodes.some(n => n.id === selected?.id);
  const select: Select = id => set('focus', id);
  const q = get('q').trim().toLowerCase();
  const matches = useMemo(
    () => (q ? new Set(graph.nodes.filter(n => n.title.toLowerCase().includes(q) || n.id.includes(q)).map(n => n.id)) : undefined),
    [graph, q],
  );

  if (error) return <div className="dg dg-page"><ResponseErrorPanel error={error} /></div>;
  if (loading) return <Progress />;

  const owners = [...new Set(full.nodes.flatMap(n => (n.owner ? [n.owner] : [])))].sort((a, b) => a.localeCompare(b));
  const filter = (key: string, label: string, options: [string, string][]) => (
    <select aria-label={label} className={`dg-select ${get(key) ? 'is-set' : ''}`} value={get(key)} onChange={e => set(key, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );

  return (
    <div className="dg dg-page">
      <div className="dg-title">
        <div><h1>Dependency graph</h1><p>What each service needs, and what breaks with it</p></div>
      </div>
      <div className="dg-toolbar">
        <label className="dg-input">
          <RiSearchLine size={16} />
          <input
            aria-label="Find on the graph"
            placeholder="Find on the graph"
            value={get('q')}
            onChange={e => set('q', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && matches?.size && select([...matches][0])}
          />
        </label>
        {filter('system', 'System', Object.entries(full.systems).sort((a, b) => a[1].localeCompare(b[1])))}
        {filter('owner', 'Owner', owners.map(o => [o, o]))}
      </div>
      <div className="dg-frame">
        {graph.nodes.length === 0 ? (
          <p className="dg-empty">Nothing to show. Change the filters or register a component.</p>
        ) : (
          <TopologyView graph={graph} selected={onGraph ? selected?.id : undefined} matches={matches} onSelect={select} storageKey="dependency-graph.pins" />
        )}
        <aside className="dg-side">
          {selected ? <Details graph={full} node={selected} onSelect={select} /> : <Summary graph={full} onSelect={select} />}
        </aside>
      </div>
    </div>
  );
};
