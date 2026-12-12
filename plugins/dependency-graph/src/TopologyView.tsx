import { KeyboardEvent, PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RiAddLine, RiFocus3Line, RiRestartLine, RiSubtractLine } from '@remixicon/react';
import { entityLook } from './parts';
import { Graph, reach } from './model';
import { Body, createPhysics, edgePath, outline, Physics, Point } from './physics';
import './graph.css';

type Props = {
  graph: Graph;
  selected?: string;
  /** Nodes to keep bright while the rest is dimmed. */
  matches?: Set<string>;
  onSelect: (id?: string) => void;
  /** Remembers hand-placed nodes in the browser under this key. */
  storageKey?: string;
  /** Inside a scrolling page the wheel zooms only together with Ctrl. */
  embedded?: boolean;
};
type Drag = { bodies: Body[]; node?: string; start: Point; last: Point; moved: boolean };

const readPins = (key?: string): Record<string, Point> => {
  try {
    return JSON.parse((key && localStorage.getItem(key)) || '{}');
  } catch {
    return {};
  }
};
const short = (text: string) => (text.length > 20 ? `${text.slice(0, 19)}…` : text);
const closest = (e: { target: EventTarget }, kind: 'node' | 'system') =>
  (e.target as Element).closest<SVGGElement>(`[data-${kind}]`)?.dataset[kind];

export const TopologyView = ({ graph, selected, matches, onSelect, storageKey, embedded }: Props) => {
  const svg = useRef<SVGSVGElement>(null);
  const world = useRef<SVGGElement>(null);
  const physics = useRef<Physics>();
  const known = useRef(new Map<string, Body>());
  const pins = useRef(readPins(storageKey));
  const view = useRef({ x: 0, y: 0, k: 1, touched: false });
  const drag = useRef<Drag>();
  const lastClick = useRef({ id: '', time: 0 });
  const [hovered, setHovered] = useState<string>();
  const [pinned, setPinned] = useState(() => new Set(Object.keys(pins.current)));

  const systems = useMemo(() => {
    const ids = new Set(graph.nodes.flatMap(n => (n.system ? [n.system] : [])));
    return [...ids].map(id => ({ id, title: graph.systems[id] ?? id.split('/').pop()! }));
  }, [graph]);

  const savePins = useCallback(() => {
    setPinned(new Set(Object.keys(pins.current)));
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(pins.current));
  }, [storageKey]);

  // Positions change on every frame, so they go straight to the DOM and skip React.
  const paint = useCallback(() => {
    const root = world.current;
    const p = physics.current;
    if (!root || !p) return;
    root.setAttribute('transform', `translate(${view.current.x} ${view.current.y}) scale(${view.current.k})`);
    root.querySelectorAll<SVGGElement>('[data-node]').forEach(el => {
      const b = p.byId.get(el.dataset.node!);
      if (b) el.setAttribute('transform', `translate(${b.x} ${b.y})`);
    });
    const springs = new Map(p.springs.map(s => [s.id, s]));
    root.querySelectorAll<SVGPathElement>('[data-edge]').forEach(el => {
      const s = springs.get(el.dataset.edge!);
      if (s) el.setAttribute('d', edgePath(s.source, s.target));
    });
    root.querySelectorAll<SVGGElement>('[data-system]').forEach(el => {
      const members = p.bodies.filter(b => b.group === el.dataset.system);
      if (members.length === 0) return;
      const points = outline(members);
      el.querySelector('path')!.setAttribute('d', `M${points.map(q => `${q.x} ${q.y}`).join('L')}Z`);
      const top = Math.min(...points.map(q => q.y));
      const highest = members.reduce((a, b) => (b.y < a.y ? b : a));
      const label = el.querySelector('text')!;
      label.setAttribute('x', String(highest.x));
      label.setAttribute('y', String(top - 22));
    });
  }, []);

  const fit = useCallback(() => {
    const p = physics.current;
    const box = svg.current?.getBoundingClientRect();
    if (!p || !box || !box.width || p.bodies.length === 0) return;
    const xs = p.bodies.map(b => b.x);
    const ys = p.bodies.map(b => b.y);
    const [left, right] = [Math.min(...xs) - 80, Math.max(...xs) + 80];
    const [top, bottom] = [Math.min(...ys) - 75, Math.max(...ys) + 70];
    const k = Math.min(1.15, box.width / (right - left), box.height / (bottom - top));
    view.current = {
      k,
      touched: false,
      x: box.width / 2 - ((left + right) / 2) * k,
      y: box.height / 2 - ((top + bottom) / 2) * k,
    };
    paint();
  }, [paint]);

  const zoom = useCallback((factor: number, at?: Point) => {
    const box = svg.current!.getBoundingClientRect();
    const v = view.current;
    const c = at ?? { x: box.width / 2, y: box.height / 2 };
    const k = Math.min(3, Math.max(0.15, v.k * factor));
    view.current = { k, touched: true, x: c.x - ((c.x - v.x) * k) / v.k, y: c.y - ((c.y - v.y) * k) / v.k };
    paint();
  }, [paint]);

  const run = useCallback((p: Physics) => {
    physics.current = p;
    // Settle first, so the page opens on a calm picture.
    p.simulation.alpha(1).tick(320);
    for (const b of p.bodies) known.current.set(b.id, b);
    p.simulation.on('tick', paint);
    fit();
  }, [fit, paint]);

  useEffect(() => {
    run(createPhysics(graph, known.current, pins.current, embedded));
    return () => { physics.current?.simulation.on('tick', null).stop(); };
  }, [graph, run, embedded]);

  useEffect(() => {
    const el = svg.current!;
    const observer = new ResizeObserver(() => {
      if (!view.current.touched) fit();
    });
    observer.observe(el);
    const onWheel = (e: WheelEvent) => {
      if (embedded && !e.ctrlKey) return;
      e.preventDefault();
      const box = el.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * 0.0015), { x: e.clientX - box.left, y: e.clientY - box.top });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener('wheel', onWheel);
    };
  }, [embedded, fit, zoom]);

  const pin = (bodies: Body[]) => {
    for (const b of bodies) pins.current[b.id] = { x: b.x, y: b.y };
    savePins();
  };
  const unpin = (id: string) => {
    const body = physics.current?.byId.get(id);
    if (!body || !pins.current[id]) return;
    body.fx = null;
    body.fy = null;
    delete pins.current[id];
    savePins();
    physics.current!.simulation.alpha(0.4).restart();
  };
  const reset = () => {
    physics.current?.simulation.on('tick', null).stop();
    pins.current = {};
    savePins();
    known.current.clear();
    run(createPhysics(graph, known.current, {}, embedded));
  };

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const node = closest(e, 'node');
    const system = closest(e, 'system');
    const bodies = physics.current!.bodies.filter(b => (node ? b.id === node : b.group === system));
    const at = { x: e.clientX, y: e.clientY };
    drag.current = { bodies, node, start: at, last: at, moved: false };
    svg.current!.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.start.x, e.clientY - d.start.y) < 4) return;
      d.moved = true;
      svg.current!.classList.add('is-dragging');
      for (const b of d.bodies) { b.fx = b.x; b.fy = b.y; }
      if (d.bodies.length > 0) physics.current!.simulation.alphaTarget(0.35).restart();
    }
    const dx = e.clientX - d.last.x;
    const dy = e.clientY - d.last.y;
    d.last = { x: e.clientX, y: e.clientY };
    view.current.touched = true;
    if (d.bodies.length === 0) {
      view.current.x += dx;
      view.current.y += dy;
      paint();
      return;
    }
    for (const b of d.bodies) { b.fx! += dx / view.current.k; b.fy! += dy / view.current.k; }
  };
  const endDrag = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    drag.current = undefined;
    svg.current!.classList.remove('is-dragging');
    if (!d) return;
    if (d.moved) {
      if (d.bodies.length === 0) return;
      physics.current!.simulation.alphaTarget(0);
      for (const b of d.bodies) { b.x = b.fx!; b.y = b.fy!; }
      pin(d.bodies);
      return;
    }
    if (e.type === 'pointercancel') return;
    const repeated = d.node && lastClick.current.id === d.node && e.timeStamp - lastClick.current.time < 350;
    lastClick.current = { id: d.node ?? '', time: e.timeStamp };
    if (repeated) unpin(d.node!);
    else onSelect(d.node);
  };
  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'Escape') onSelect(undefined);
    const id = closest(e, 'node');
    const body = id && physics.current!.byId.get(id);
    if (!body) return;
    const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (step) {
      e.preventDefault();
      body.x += step[0];
      body.y += step[1];
      body.fx = body.x;
      body.fy = body.y;
      pin([body]);
      physics.current!.simulation.alpha(0.4).restart();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(id);
    }
  };

  const focus = selected ?? hovered;
  const { needs, usedBy } = useMemo(() => {
    // Hover shows direct links only, a selected node shows the whole chain.
    const depth = selected ? Infinity : 1;
    return {
      needs: focus ? reach(graph, focus, 'needs', depth) : new Map<string, number>(),
      usedBy: focus ? reach(graph, focus, 'usedBy', depth) : new Map<string, number>(),
    };
  }, [graph, focus, selected]);

  const edgeRole = (source: string, target: string) => {
    if (!focus) return '';
    if ((source === focus || needs.has(source)) && needs.has(target)) return 'is-needs';
    if ((target === focus || usedBy.has(target)) && usedBy.has(source)) return 'is-used';
    if (source === focus || target === focus) return 'is-needs';
    return 'is-dim';
  };
  const isDim = (id: string) =>
    focus ? id !== focus && !needs.has(id) && !usedBy.has(id) : Boolean(matches && !matches.has(id));

  return (
    <div className="dg-canvas">
      <svg
        ref={svg}
        role="group"
        aria-label="Dependency graph"
        className={embedded ? 'is-embedded' : ''}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerOver={e => !drag.current && setHovered(closest(e, 'node'))}
        onPointerLeave={() => setHovered(undefined)}
        onKeyDown={onKeyDown}
      >
        <defs>
          {['base', 'needs', 'used'].map(name => (
            <marker key={name} id={`dg-arrow-${name}`} className={`dg-arrow-${name}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
              <path d="M0 0L8 4L0 8Z" />
            </marker>
          ))}
        </defs>
        <g ref={world}>
          {systems.map(s => (
            <g key={s.id} data-system={s.id} className="dg-system">
              <path />
              <text textAnchor="middle">{s.title}</text>
            </g>
          ))}
          {graph.edges.map(e => (
            <path key={e.id} data-edge={e.id} className={`dg-edge ${edgeRole(e.source, e.target)}`} />
          ))}
          {graph.nodes.map(n => {
            const [Icon, tone] = entityLook(n.entity);
            return (
              <g
                key={n.id}
                data-node={n.id}
                role="button"
                tabIndex={0}
                aria-label={`${n.title}, ${n.entity.spec?.type ?? ''} ${n.entity.kind}`}
                aria-pressed={n.id === selected}
                className={`dg-node ${isDim(n.id) ? 'is-dim' : ''} ${n.id === selected ? 'is-selected' : ''}`}
                style={{ color: `var(--_${tone})` }}
              >
                <title>{n.title}</title>
                <rect className="dg-back" x={-22} y={-22} width={44} height={44} rx={12} />
                <rect className="dg-tile" x={-22} y={-22} width={44} height={44} rx={12} style={{ fill: `var(--_${tone}-soft)` }} />
                <Icon x={-11} y={-11} size={22} aria-hidden />
                {pinned.has(n.id) && <circle className="dg-pin" cx={20} cy={-20} r={4.5} />}
                <text className="dg-label" y={38} textAnchor="middle">{short(n.title)}</text>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="dg-tools">
        <button type="button" className="dg-btn" aria-label="Zoom in" title="Zoom in" onClick={() => zoom(1.25)}><RiAddLine size={17} /></button>
        <button type="button" className="dg-btn" aria-label="Zoom out" title="Zoom out" onClick={() => zoom(0.8)}><RiSubtractLine size={17} /></button>
        <button type="button" className="dg-btn" aria-label="Fit to screen" title="Fit to screen" onClick={fit}><RiFocus3Line size={17} /></button>
        <button type="button" className="dg-btn" aria-label="Reset layout" title="Reset layout" onClick={reset}><RiRestartLine size={17} /></button>
      </div>
    </div>
  );
};
