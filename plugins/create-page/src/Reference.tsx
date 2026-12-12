import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CodeSnippet, MarkdownContent, Progress, ResponseErrorPanel } from '@backstage/core-components';
import { useApi } from '@backstage/frontend-plugin-api';
import { ScaffolderApi, scaffolderApiRef, ScaffolderUsageExample } from '@backstage/plugin-scaffolder-react';
import { RiArrowLeftLine, RiSearchLine } from '@remixicon/react';
import { Field, summary, toTables, toValue } from './schema';
import { Search } from './ui';

type Section = { title: string; tables: Field[][] };
type Item = {
  id: string;
  group: string;
  description?: string;
  sections: Section[];
  examples?: ScaffolderUsageExample[];
  value?: unknown;
};

/** Properties of an object, or a single line for a plain value. */
const section = (title: string, schema: unknown): Section[] => {
  if (!schema) return [];
  const tables = toTables(schema);
  return [{ title, tables: tables.length > 0 ? tables : [[toValue(schema, 'value')]] }];
};
const argumentsSection = (list: unknown[] = []): Section[] => {
  const fields = list.flatMap((schema, i) => [
    toValue(schema, `${i + 1}`),
    ...toTables(schema).flat().map(f => ({ ...f, depth: f.depth + 1 })),
  ]);
  return fields.length > 0 ? [{ title: 'Arguments', tables: [fields] }] : [];
};

const loadActions = async (api: ScaffolderApi): Promise<Item[]> =>
  (await api.listActions())
    .filter(a => !a.id.startsWith('legacy:'))
    .map(a => ({
      id: a.id,
      group: a.id.includes(':') ? a.id.split(':')[0] : 'other',
      description: a.description,
      // An action without parameters still has an empty schema, so only real fields are shown.
      sections: [
        { title: 'Input', tables: toTables(a.schema?.input) },
        { title: 'Output', tables: toTables(a.schema?.output) },
      ].filter(s => s.tables.length > 0),
      examples: a.examples,
    }));

const loadExtensions = async (api: ScaffolderApi): Promise<Item[]> => {
  const { filters, globals } = await api.listTemplatingExtensions();
  return [
    ...Object.entries(filters).map(([id, f]) => ({
      id,
      group: 'Filters',
      description: f.description,
      sections: [
        ...section('Input', f.schema?.input),
        ...argumentsSection(f.schema?.arguments),
        ...section('Output', f.schema?.output),
      ],
      examples: f.examples,
    })),
    ...Object.entries(globals.functions).map(([id, f]) => ({
      id,
      group: 'Functions',
      description: f.description,
      sections: [...argumentsSection(f.schema?.arguments), ...section('Output', f.schema?.output)],
      examples: f.examples,
    })),
    ...Object.entries(globals.values).map(([id, v]) => ({
      id,
      group: 'Values',
      description: v.description,
      sections: [],
      value: v.value,
    })),
  ];
};

const Fields = ({ fields, output }: { fields: Field[]; output: boolean }) => (
  <dl className="cp-fields">
    {fields.map((f, i) => (
      <div key={`${i}-${f.name}`}>
        <dt style={{ paddingLeft: f.depth * 16 }}><code>{f.name}</code>{f.required && !output && <em>required</em>}</dt>
        <dd><span>{f.type}</span>{f.description && <MarkdownContent className="cp-md" content={f.description} />}</dd>
      </div>
    ))}
  </dl>
);

const Detail = ({ item, onBack }: { item: Item; onBack: () => void }) => (
  <article className="cp-panel cp-detail">
    <button type="button" className="cp-btn cp-back" onClick={onBack}><RiArrowLeftLine size={16} />Back to the list</button>
    <h2>{item.id}</h2>
    {item.description && <MarkdownContent className="cp-md" content={item.description} />}
    {item.value !== undefined && <CodeSnippet text={JSON.stringify(item.value, null, 2)} language="json" showCopyCodeButton />}
    {item.sections.map(s => (
      <section key={s.title}>
        <h3>{s.title}{s.tables.length > 1 && <small>one of {s.tables.length} variants</small>}</h3>
        {s.tables.map((fields, i) => <Fields key={i} fields={fields} output={s.title === 'Output'} />)}
      </section>
    ))}
    {item.examples && item.examples.length > 0 && (
      <section>
        <h3>Examples</h3>
        {item.examples.map((e, i) => (
          <details key={i} open={i === 0}>
            <summary>{summary(e.description) ?? `Example ${i + 1}`}</summary>
            <CodeSnippet text={e.example.trim()} language="yaml" showCopyCodeButton />
            {e.notes && <MarkdownContent className="cp-md" content={e.notes} />}
          </details>
        ))}
      </section>
    )}
  </article>
);

/** A list with search on the left, the selected item on the right. The address keeps the selection. */
const Reference = ({ load, label }: { load: (api: ScaffolderApi) => Promise<Item[]>; label: string }) => {
  const api = useApi(scaffolderApiRef);
  const { hash } = useLocation();
  const list = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Item[]>();
  const [error, setError] = useState<Error>();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(() => decodeURIComponent(hash.slice(1)));

  useEffect(() => {
    let active = true;
    load(api).then(
      r => active && setItems(r),
      e => active && setError(e),
    );
    return () => {
      active = false;
    };
  }, [api, load]);
  useEffect(() => {
    // Scrolls the list only. scrollIntoView would move the whole page as well.
    const box = list.current;
    const row = box?.querySelector<HTMLElement>('[aria-current]');
    if (box && row) box.scrollTop = row.offsetTop - box.clientHeight / 3;
  }, [items]);

  const groups = useMemo(() => {
    const q = query.toLowerCase();
    const found = (items ?? []).filter(i => i.id.toLowerCase().includes(q) || i.description?.toLowerCase().includes(q));
    return [...new Set(found.map(i => i.group))].map(name => ({ name, items: found.filter(i => i.group === name) }));
  }, [items, query]);

  if (error) return <ResponseErrorPanel error={error} />;
  if (!items) return <Progress />;

  const select = (id: string) => {
    setSelected(id);
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, '', `${pathname}${search}${id && `#${encodeURIComponent(id)}`}`);
  };
  const chosen = items.find(i => i.id === selected);
  const shown = chosen ?? groups[0]?.items[0];
  return (
    <div className={`cp-ref ${chosen ? 'is-open' : ''}`}>
      <div className="cp-ref-list">
        <Search value={query} label={label} icon={<RiSearchLine size={16} />} onChange={setQuery} />
        <div className="cp-panel cp-ref-items" ref={list}>
          {groups.length === 0 && <p className="cp-none">Nothing found</p>}
          {groups.map(g => (
            <section key={g.name}>
              <h3>{g.name}<small>{g.items.length}</small></h3>
              {g.items.map(i => (
                <button key={i.id} type="button" aria-current={i === shown ? 'true' : undefined} onClick={() => select(i.id)}>
                  <b>{i.id}</b>
                  {i.description && <small>{summary(i.description)}</small>}
                </button>
              ))}
            </section>
          ))}
        </div>
      </div>
      {shown && <Detail key={shown.id} item={shown} onBack={() => select('')} />}
    </div>
  );
};

export const ActionsPage = () => <Reference load={loadActions} label="Find an action" />;
export const ExtensionsPage = () => <Reference load={loadExtensions} label="Find an extension" />;
