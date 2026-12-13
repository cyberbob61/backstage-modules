import { MouseEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { Progress, ResponseErrorPanel } from '@backstage/core-components';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef, useStarredEntities } from '@backstage/plugin-catalog-react';
import { scaffolderApiRef, ScaffolderTask } from '@backstage/plugin-scaffolder-react';
import { RiSearchLine, RiStarFill, RiStarLine } from '@remixicon/react';
import { Group, iconOf, latestRuns, ownerOf, split, stepsOf, tagsOf, titleOf, typeOf, uniq } from './lib';
import { Item, Templates, useView, ViewSwitch } from './TemplateViews';
import { Search, Select } from './ui';
import { useBase } from './useBase';

type Props = {
  groups: Group[];
  templateFilter?: (e: Entity) => boolean;
  useTemplateFilter?: () => (e: any) => boolean;
};
const all = () => true;
const useAll = () => all;

export const TemplatesPage = ({ groups, templateFilter = all, useTemplateFilter = useAll }: Props) => {
  const catalogApi = useApi(catalogApiRef);
  const scaffolderApi = useApi(scaffolderApiRef);
  const base = useBase();
  const viewerFilter = useTemplateFilter();
  const { isStarredEntity, toggleStarredEntity } = useStarredEntities();
  const [templates, setTemplates] = useState<Entity[]>();
  const [runs, setRuns] = useState(new Map<string, ScaffolderTask>());
  const [error, setError] = useState<Error>();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useView();

  useEffect(() => {
    let active = true;
    catalogApi.getEntities({ filter: { kind: 'Template' } }).then(
      r => active && setTemplates(r.items),
      e => active && setError(e),
    );
    // The last run is an extra: without it the page is still useful.
    scaffolderApi.listTasks({ filterByOwnership: 'owned', limit: 100 }).then(
      r => active && setRuns(latestRuns(r.tasks)),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [catalogApi, scaffolderApi]);

  if (error) return <ResponseErrorPanel error={error} />;
  if (!templates) return <Progress />;

  const get = (key: string) => params.get(key) ?? '';
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const visible = templates.filter(e => templateFilter(e) && viewerFilter(e));
  const q = get('q').toLowerCase();
  const rows = visible
    .filter(e => [titleOf(e), e.metadata.name, e.metadata.description, ...tagsOf(e)].some(v => v?.toLowerCase().includes(q)))
    .filter(e => !get('type') || typeOf(e) === get('type'))
    .filter(e => !get('owner') || ownerOf(e) === get('owner'))
    .filter(e => !get('tag') || tagsOf(e).includes(get('tag')))
    .filter(e => !get('starred') || isStarredEntity(e))
    .sort((a, b) => Number(isStarredEntity(b)) - Number(isStarredEntity(a)) || titleOf(a).localeCompare(titleOf(b)));

  // A filter with a single value changes nothing, so it is not shown.
  const select = (key: string, label: string, options: string[]) =>
    (options.length > 1 || get(key)) && (
      <Select value={get(key)} label={label} options={options.map(o => [o, o])} onChange={v => set(key, v)} />
    );

  const item = (e: Entity): Item => {
    const id = stringifyEntityRef(e);
    const starred = isStarredEntity(e);
    const star = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      toggleStarredEntity(e);
    };
    return {
      id,
      to: `${base}/templates/${e.metadata.namespace ?? 'default'}/${e.metadata.name}`,
      title: titleOf(e),
      description: e.metadata.description,
      type: typeOf(e),
      icon: iconOf(e),
      owner: ownerOf(e),
      tags: tagsOf(e),
      steps: stepsOf(e).length,
      run: runs.get(id),
      star: (
        <button type="button" className="cp-star" aria-pressed={starred} aria-label={`Star ${titleOf(e)}`} onClick={star}>
          {starred ? <RiStarFill size={16} /> : <RiStarLine size={16} />}
        </button>
      ),
    };
  };

  if (visible.length === 0) {
    return <div className="cp-panel cp-empty"><b>No templates yet</b><p>Register a template file to see it here.</p></div>;
  }
  const starredOnly = Boolean(get('starred'));
  return (
    <>
      <div className="cp-toolbar">
        <Search value={get('q')} label="Find a template" icon={<RiSearchLine size={16} />} onChange={v => set('q', v)} />
        {select('type', 'Type', uniq(visible.map(typeOf)))}
        {select('owner', 'Owner', uniq(visible.map(ownerOf)))}
        {select('tag', 'Tag', uniq(visible.flatMap(tagsOf)))}
        <button type="button" className={`cp-control ${starredOnly ? 'is-set' : ''}`} aria-pressed={starredOnly} onClick={() => set('starred', starredOnly ? '' : '1')}>
          Starred
        </button>
        <ViewSwitch view={view} onChange={setView} />
      </div>
      {rows.length === 0 && <div className="cp-panel cp-empty"><b>Nothing matches these filters</b></div>}
      {rows.length > 0 && <Templates view={view} sections={split(rows, groups).map(g => ({ title: g.title, items: g.items.map(item) }))} />}
    </>
  );
};
