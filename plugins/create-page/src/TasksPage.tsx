import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Progress, ResponseErrorPanel } from '@backstage/core-components';
import { useApi } from '@backstage/frontend-plugin-api';
import { scaffolderApiRef, ScaffolderTask } from '@backstage/plugin-scaffolder-react';
import { RiRestartLine, RiSearchLine } from '@remixicon/react';
import { ago, iconOf, isActive, nameOf, rerunPath, statusOf, taskTitle, uniq } from './lib';
import { Person, Pill, Search, Select, TypeIcon } from './ui';
import { useBase } from './useBase';

const CHUNK = 50;
type Owner = 'owned' | 'all';
const personOf = ({ spec: { user } }: ScaffolderTask) => user?.entity?.metadata.title ?? nameOf(user?.ref);

export const TasksPage = () => {
  const api = useApi(scaffolderApiRef);
  const navigate = useNavigate();
  const base = useBase();
  const [owner, setOwner] = useState<Owner>('owned');
  const [limit, setLimit] = useState(CHUNK);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [data, setData] = useState<{ tasks: ScaffolderTask[]; total: number }>();
  const [error, setError] = useState<Error>();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const load = async () => {
      try {
        const r = await api.listTasks({ filterByOwnership: owner, limit });
        if (stopped) return;
        setData({ tasks: r.tasks, total: r.totalTasks ?? r.tasks.length });
        setError(undefined);
        // Keeps the status fresh while something is running.
        if (r.tasks.some(isActive)) timer = setTimeout(load, 4000);
      } catch (e) {
        if (!stopped) setError(e as Error);
      }
    };
    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [api, owner, limit]);

  const tasks = data?.tasks ?? [];
  const q = query.toLowerCase();
  const rows = tasks
    .filter(t => !status || t.status === status)
    .filter(t => [taskTitle(t), t.id, personOf(t)].some(v => v?.toLowerCase().includes(q)));
  const known = uniq(tasks.map(t => t.status));
  const whose = (value: Owner, title: string) => (
    <button type="button" aria-pressed={owner === value} onClick={() => setOwner(value)}>{title}</button>
  );

  return (
    <>
      <div className="cp-toolbar">
        <Search value={query} label="Find a run" icon={<RiSearchLine size={16} />} onChange={setQuery} />
        <span className="cp-switch" role="group" aria-label="Whose runs">{whose('owned', 'Mine')}{whose('all', 'Everyone')}</span>
        {(known.length > 1 || status) && (
          <Select value={status} label="Status" options={uniq([...known, status]).map(s => [s, statusOf(s)[0]])} onChange={setStatus} />
        )}
      </div>
      {error && <ResponseErrorPanel error={error} />}
      {!data && !error && <Progress />}
      {data && tasks.length === 0 && (
        <div className="cp-panel cp-empty">
          <b>{owner === 'owned' ? 'You have not run any templates yet' : 'Nobody has run a template yet'}</b>
          <p>Each run appears here with its status and log.</p>
          <Link to={`${base}/templates`} className="cp-btn">Choose a template</Link>
        </div>
      )}
      {tasks.length > 0 && rows.length === 0 && <div className="cp-panel cp-empty"><b>Nothing matches these filters</b></div>}
      {rows.length > 0 && (
        <div className="cp-panel cp-table-wrap">
          <table className="cp-table">
            <thead><tr><th>Template</th><th>Status</th><th>Started by</th><th>Started</th><th aria-label="Run again" /></tr></thead>
            <tbody>
              {rows.map(t => {
                const [label, tone] = statusOf(t.status);
                const to = `${base}/tasks/${t.id}`;
                const rerun = rerunPath(base, t);
                return (
                  <tr key={t.id} onClick={() => navigate(to)}>
                    <td>
                      <span className="cp-name">
                        <TypeIcon icon={iconOf(t.spec.templateInfo?.entity)} />
                        <span><Link to={to} onClick={e => e.stopPropagation()}>{taskTitle(t)}</Link><small title={t.id}>{t.id.slice(0, 8)}</small></span>
                      </span>
                    </td>
                    <td><Pill tone={tone}>{label}</Pill></td>
                    <td><Person name={personOf(t)} /></td>
                    <td title={new Date(t.createdAt).toLocaleString()}>{ago(t.createdAt)}</td>
                    <td>
                      {rerun && !isActive(t) && (
                        <Link to={rerun} className="cp-rerun" title="Opens the form with the same answers" onClick={e => e.stopPropagation()}>
                          <RiRestartLine size={15} />Run again
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data && data.total > tasks.length && (
        <p className="cp-more">
          The latest {tasks.length} of {data.total}
          <button type="button" className="cp-btn" onClick={() => setLimit(limit + CHUNK)}>Show more</button>
        </p>
      )}
    </>
  );
};
