import { ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RiArrowDownSLine, RiArrowRightLine, RiArrowUpSLine, RiGridLine, RiLayoutGridLine, RiListUnordered, RiTableLine } from '@remixicon/react';
import { ago, sortBy, statusOf } from './lib';
import { Person, Pill, TypeIcon } from './ui';

/** Everything the views show about a template. */
export type Item = {
  id: string;
  to: string;
  title: string;
  description?: string;
  type?: string;
  icon?: string;
  owner?: string;
  tags: string[];
  steps: number;
  run?: { status: string; createdAt: string };
  star: ReactNode;
};
export type Section = { title: string; items: Item[] };

const KEY = 'create-page.view';
const views = {
  cards: ['Cards', RiLayoutGridLine],
  compact: ['Small cards', RiGridLine],
  list: ['List', RiListUnordered],
  table: ['Table', RiTableLine],
} as const;
export type View = keyof typeof views;
const isView = (v: string | null): v is View => v !== null && Object.hasOwn(views, v);

const read = (): View => {
  try {
    const saved = localStorage.getItem(KEY);
    return isView(saved) ? saved : 'cards';
  } catch {
    return 'cards';
  }
};
/** The chosen view, remembered in this browser. */
export const useView = () => {
  const [view, setView] = useState(read);
  const choose = (next: View) => {
    setView(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Without storage the choice lives until the page is closed.
    }
  };
  return [view, choose] as const;
};

export const ViewSwitch = ({ view, onChange }: { view: View; onChange: (view: View) => void }) => (
  <span className="cp-switch cp-views" role="group" aria-label="View">
    {(Object.keys(views) as View[]).map(v => {
      const [label, Icon] = views[v];
      return (
        <button key={v} type="button" title={label} aria-label={label} aria-pressed={v === view} onClick={() => onChange(v)}>
          <Icon size={16} />
        </button>
      );
    })}
  </span>
);

const about = ({ type, steps }: Item) => [type, steps > 0 && `${steps} ${steps === 1 ? 'step' : 'steps'}`].filter(Boolean).join(', ');
const Run = ({ run, children }: { run: NonNullable<Item['run']>; children?: ReactNode }) => {
  const [label, tone] = statusOf(run.status);
  return <span className="cp-last"><Pill tone={tone}>{label}</Pill>{children}{ago(run.createdAt)}</span>;
};
const Tags = ({ tags, max }: { tags: string[]; max: number }) =>
  tags.length > 0 ? <span className="cp-tags" title={tags.join(', ')}>{tags.slice(0, max).map(t => <Pill key={t}>{t}</Pill>)}</span> : null;

const Card = ({ item }: { item: Item }) => (
  <Link to={item.to} className="cp-card">
    <span className="cp-card-head">
      <TypeIcon type={item.type} icon={item.icon} />
      <span><b title={item.title}>{item.title}</b><small>{about(item)}</small></span>
      {item.star}
    </span>
    <span className="cp-card-text">{item.description ?? 'No description'}</span>
    <Tags tags={item.tags} max={4} />
    {item.run && <Run run={item.run}>Your last run, </Run>}
    <span className="cp-card-foot"><Person name={item.owner} /><span className="cp-go">Use <RiArrowRightLine size={15} /></span></span>
  </Link>
);

const SmallCard = ({ item }: { item: Item }) => (
  <Link to={item.to} className="cp-card cp-small" title={item.description}>
    <span className="cp-card-head">
      <TypeIcon type={item.type} icon={item.icon} />
      <span><b title={item.title}>{item.title}</b></span>
      {item.star}
    </span>
  </Link>
);

const Row = ({ item }: { item: Item }) => (
  <Link to={item.to} className="cp-row">
    <TypeIcon type={item.type} icon={item.icon} />
    <span className="cp-row-text"><b title={item.title}>{item.title}</b><small title={item.description}>{item.description ?? 'No description'}</small></span>
    {item.run && <Run run={item.run} />}
    <Person name={item.owner} />
    {item.star}
  </Link>
);

const columns = {
  Template: (i: Item) => i.title,
  Type: (i: Item) => i.type,
  Owner: (i: Item) => i.owner,
  Tags: undefined,
  'Last run': (i: Item) => i.run?.createdAt,
};
type Column = keyof typeof columns;

/** One table for all sections, so that the columns stay in line. */
const Table = ({ sections }: { sections: Section[] }) => {
  const navigate = useNavigate();
  const [sort, setSort] = useState<{ by: Column; down: boolean }>();
  // The first click sorts up, the second down, the third returns starred templates to the top.
  const next = (by: Column) => {
    if (sort?.by !== by) setSort({ by, down: false });
    else setSort(sort.down ? undefined : { by, down: true });
  };
  const value = sort && columns[sort.by];
  return (
    <div className="cp-panel cp-table-wrap">
      <table className="cp-table cp-templates">
        <thead>
          <tr>
            {(Object.keys(columns) as Column[]).map(c => {
              const on = sort?.by === c;
              const order = sort?.down ? 'descending' : 'ascending';
              return (
                <th key={c} aria-sort={on ? order : undefined}>
                  {columns[c] ? (
                    <button type="button" onClick={() => next(c)}>
                      {c}{on && (sort.down ? <RiArrowDownSLine size={15} /> : <RiArrowUpSLine size={15} />)}
                    </button>
                  ) : c}
                </th>
              );
            })}
            <th aria-label="Star" />
          </tr>
        </thead>
        {sections.map(s => (
          <tbody key={s.title}>
            {s.title && <tr className="cp-section"><th colSpan={6} scope="rowgroup">{s.title}<small>{s.items.length}</small></th></tr>}
            {(value ? sortBy(s.items, value, sort.down) : s.items).map(i => (
              <tr key={i.id} onClick={() => navigate(i.to)}>
                <td>
                  <span className="cp-name">
                    <TypeIcon type={i.type} icon={i.icon} />
                    <span><Link to={i.to} title={i.title} onClick={e => e.stopPropagation()}>{i.title}</Link><small title={i.description}>{i.description}</small></span>
                  </span>
                </td>
                <td>{i.type ?? '-'}</td>
                <td><Person name={i.owner} /></td>
                <td><Tags tags={i.tags} max={2} /></td>
                <td>{i.run ? <Run run={i.run} /> : <span className="cp-dim">-</span>}</td>
                <td>{i.star}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
};

const bodies: Record<Exclude<View, 'table'>, (items: Item[]) => ReactNode> = {
  cards: items => <div className="cp-cards">{items.map(i => <Card key={i.id} item={i} />)}</div>,
  compact: items => <div className="cp-cards cp-smalls">{items.map(i => <SmallCard key={i.id} item={i} />)}</div>,
  list: items => <div className="cp-panel cp-list">{items.map(i => <Row key={i.id} item={i} />)}</div>,
};

export const Templates = ({ view, sections }: { view: View; sections: Section[] }) =>
  view === 'table' ? (
    <Table sections={sections} />
  ) : (
    <>
      {sections.map(s => (
        <section key={s.title}>
          {s.title && <h2 className="cp-group">{s.title}<small>{s.items.length}</small></h2>}
          {bodies[view](s.items)}
        </section>
      ))}
    </>
  );
