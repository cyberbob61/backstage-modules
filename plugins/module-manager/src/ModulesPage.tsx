import { useEffect, useMemo, useState } from 'react';
import { Content } from '@backstage/core-components';
import { appTreeApiRef, useApi } from '@backstage/frontend-plugin-api';
import { findNeeds, neededBy, readApis, rememberNeeds, withNeeds } from './needs';
import { listPackages, Package } from './packages';
import { apply, clearFailed, confirmStart, getDisabled, getFailed, SELF } from './state';
import './modules.css';

const Row = ({ item, enabled, changed, stuck, users, onChange }: {
  item: Package; enabled: boolean; changed: boolean; stuck: boolean; users: string; onChange: (enabled: boolean) => void;
}) => {
  const [info, setInfo] = useState<{ version?: string; description?: string }>({});
  useEffect(() => {
    let active = true;
    item.loadInfo?.().then(value => active && setInfo(value), () => {});
    return () => { active = false; };
  }, [item]);

  let note = '';
  if (item.name === SELF) note = 'This page. It cannot switch itself off.';
  else if (item.locked) note = 'This page lives in Settings, so it stays on.';
  else if (enabled && users) note = `${users} needs it. Switch that off first.`;
  else if (stuck) note = 'Still running: the app adds this package in its own code.';

  return (
    <li className={`mm-row${enabled ? '' : ' mm-off'}`}>
      <span className="mm-text">
        <span className="mm-title">
          <b>{item.title}</b>
          <span className="mm-tag">{item.type === 'Module' && item.pluginId ? `Module for ${item.pluginId}` : item.type}</span>
          {changed && <span className="mm-tag mm-changed">{enabled ? 'Will be on' : 'Will be off'}</span>}
        </span>
        <span className="mm-about">{info.description || (item.summary && `Contains ${item.summary}`)}</span>
        <code>{item.name}{info.version && ` ${info.version}`}</code>
        {note && <span className="mm-note">{note}</span>}
      </span>
      <input
        type="checkbox" role="switch" className="mm-switch" aria-label={item.title}
        checked={enabled} disabled={item.locked || (enabled && Boolean(users))} onChange={event => onChange(event.target.checked)}
      />
    </li>
  );
};

export const ModulesPage = () => {
  const { tree } = useApi(appTreeApiRef).getTree();
  const packages = useMemo(listPackages, []);
  const current = useMemo(getDisabled, []);
  const [disabled, setDisabled] = useState(current);
  const [failed, setFailed] = useState(getFailed);
  const [query, setQuery] = useState('');
  const needs = useMemo(() => rememberNeeds(findNeeds(packages, readApis(tree))), [packages, tree]);
  const running = useMemo(() => new Set(Array.from(tree.nodes.values(), node => node.spec.plugin?.pluginId)), [tree]);

  useEffect(confirmStart, []);

  const isChanged = (name: string) => disabled.includes(name) !== current.includes(name);
  const changes = packages.filter(p => isChanged(p.name)).length;
  const titles = (names: string[]) => names.map(name => packages.find(p => p.name === name)?.title ?? name).join(', ');
  const toggle = (name: string, on: boolean) =>
    setDisabled(names => {
      if (!on) return [...names, name];
      const wanted = withNeeds(name, needs);
      return names.filter(n => !wanted.includes(n));
    });
  const reload = () => {
    apply(disabled);
    window.location.reload();
  };

  const text = query.trim().toLowerCase();
  const found = packages.filter(p => `${p.title} ${p.name}`.toLowerCase().includes(text));
  const groups: [string, Package[]][] = [
    ['Added to this app', found.filter(p => !p.isBackstage)],
    ['Part of Backstage', found.filter(p => p.isBackstage)],
  ];

  if (!packages.length) {
    return (
      <Content>
        <div className="mm"><p className="mm-empty">
          No packages to show. This page lists packages that Backstage finds by itself, which needs <code>app.packages: all</code> in <code>app-config.yaml</code>.
        </p></div>
      </Content>
    );
  }

  return (
    <Content>
      <div className="mm">
        {failed.length > 0 && (
          <div className="mm-alert" role="alert">
            <span>The app does not work without {titles(failed)}, so the previous set is back.</span>
            <button type="button" onClick={() => { clearFailed(); setFailed([]); }}>Dismiss</button>
          </div>
        )}
        <div className="mm-head">
          <p>Interface modules installed in this app. Switching one off affects only you, in this browser.</p>
          <input type="search" value={query} placeholder="Find a module" aria-label="Find a module" onChange={e => setQuery(e.target.value)} />
        </div>
        {groups.filter(([, items]) => items.length).map(([label, items]) => (
          <section key={label}>
            <h3>{label} <small>{items.length}</small></h3>
            <ul className="mm-list">
              {items.map(item => (
                <Row
                  key={item.name} item={item} enabled={!disabled.includes(item.name)} changed={isChanged(item.name)}
                  stuck={item.type === 'Plugin' && current.includes(item.name) && disabled.includes(item.name) && running.has(item.pluginId)}
                  users={titles(neededBy(item.name, needs, disabled))}
                  onChange={on => toggle(item.name, on)}
                />
              ))}
            </ul>
          </section>
        ))}
        {!found.length && <p className="mm-empty">Nothing matches.</p>}
        {changes > 0 && (
          <div className="mm-bar" role="status">
            <span>{changes === 1 ? '1 change' : `${changes} changes`}, applied after a reload</span>
            <button type="button" onClick={() => setDisabled(current)}>Cancel</button>
            <button type="button" className="mm-primary" onClick={reload}>Reload</button>
          </div>
        )}
      </div>
    </Content>
  );
};
