import {
  forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, SimulationLinkDatum, SimulationNodeDatum,
} from 'd3-force';
import { Graph } from './model';

export type Body = SimulationNodeDatum & { id: string; group: string; x: number; y: number };
export type Spring = SimulationLinkDatum<Body> & { id: string; source: Body; target: Body };
export type Point = { x: number; y: number };

/** Keeps members of one system together and different systems apart. */
const forceGroups = () => {
  let bodies: Body[] = [];
  const force = (alpha: number) => {
    const groups = new Map<string, { x: number; y: number; r: number; members: Body[] }>();
    for (const b of bodies) {
      const g = groups.get(b.group) ?? { x: 0, y: 0, r: 0, members: [] };
      g.members.push(b);
      g.x += b.x;
      g.y += b.y;
      groups.set(b.group, g);
    }
    const list = [...groups.values()];
    for (const g of list) {
      g.x /= g.members.length;
      g.y /= g.members.length;
      for (const b of g.members) {
        g.r = Math.max(g.r, Math.hypot(b.x - g.x, b.y - g.y));
        b.vx! += (g.x - b.x) * 0.22 * alpha;
        b.vy! += (g.y - b.y) * 0.22 * alpha;
      }
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const [a, b] = [list[i], list[j]];
        const dx = b.x - a.x || 1;
        const dy = b.y - a.y || 1;
        const distance = Math.hypot(dx, dy);
        const overlap = a.r + b.r + 130 - distance;
        if (overlap <= 0) continue;
        const push = (overlap / distance) * 0.35 * alpha;
        for (const m of a.members) { m.vx! -= dx * push; m.vy! -= dy * push; }
        for (const m of b.members) { m.vx! += dx * push; m.vy! += dy * push; }
      }
    }
  };
  force.initialize = (nodes: Body[]) => { bodies = nodes; };
  return force;
};

/** Nodes repel, edges pull like springs. Bodies known from the previous graph keep their place. */
export const createPhysics = (graph: Graph, previous: Map<string, Body>, pins: Record<string, Point>, wide = false) => {
  const bodies = graph.nodes.map(n => {
    const body = (previous.get(n.id) ?? { id: n.id }) as Body;
    body.group = n.system ?? n.id;
    const pin = pins[n.id];
    if (pin) Object.assign(body, { x: pin.x, y: pin.y, fx: pin.x, fy: pin.y });
    return body;
  });
  const byId = new Map(bodies.map(b => [b.id, b]));
  const springs: Spring[] = graph.edges.map(e => ({
    id: e.id, source: byId.get(e.source)!, target: byId.get(e.target)!,
  }));
  const simulation = forceSimulation(bodies)
    .velocityDecay(0.32)
    .force('link', forceLink<Body, Spring>(springs).distance(l => (l.source.group === l.target.group ? 115 : 190)).strength(0.3))
    .force('charge', forceManyBody<Body>().strength(-520).distanceMax(600))
    .force('collide', forceCollide<Body>(54))
    .force('groups', forceGroups())
    .force('x', forceX<Body>(0).strength(wide ? 0.02 : 0.035))
    .force('y', forceY<Body>(0).strength(wide ? 0.3 : 0.06))
    .stop();
  return { simulation, bodies, byId, springs };
};
export type Physics = ReturnType<typeof createPhysics>;

/** Free space around a node. The label takes more room below it. */
const edgeOfNode = (dx: number, dy: number) => {
  const height = dy > 0 ? 45 : 28;
  return Math.min(28 / (Math.abs(dx) || 0.01), height / (Math.abs(dy) || 0.01));
};

/** Line between two nodes that stops before their icons and labels. */
export const edgePath = (a: Point, b: Point) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const from = Math.min(0.45, edgeOfNode(dx, dy));
  const to = Math.min(0.45, edgeOfNode(-dx, -dy));
  return `M${a.x + dx * from} ${a.y + dy * from}L${b.x - dx * to} ${b.y - dy * to}`;
};

const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
const chain = (points: Point[]) => {
  const out: Point[] = [];
  for (const p of points) {
    while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
    out.push(p);
  }
  return out.slice(0, -1);
};

/** Convex outline around nodes and their labels. */
export const outline = (bodies: Point[]) => {
  const points = bodies
    .flatMap(({ x, y }) => [[-44, -18], [44, -18], [44, 34], [-44, 34]].map(([dx, dy]) => ({ x: x + dx, y: y + dy })))
    .sort((a, b) => a.x - b.x || a.y - b.y);
  return [...chain(points), ...chain([...points].reverse())];
};
