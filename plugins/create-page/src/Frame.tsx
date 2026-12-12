import { ReactNode } from 'react';
import { Link, Route, Routes, useParams } from 'react-router-dom';
import { useRouteRef } from '@backstage/frontend-plugin-api';
import scaffolderPlugin from '@backstage/plugin-scaffolder/alpha';
import { RiArrowRightSLine, RiLinksLine } from '@remixicon/react';
import { RunPreview } from './RunPreview';
import { useBase } from './useBase';

const tabs = [
  { path: 'templates', title: 'Templates', hint: 'Start a new service, library or resource from a template' },
  { path: 'tasks', title: 'Tasks', hint: 'Templates that were run, and how they ended' },
  { path: 'actions', title: 'Actions', hint: 'What the steps of a template can do' },
  { path: 'edit', title: 'Editor', hint: 'Write a template and try it before publishing' },
  { path: 'templating-extensions', title: 'Extensions', hint: 'Filters, functions and values to use inside a template' },
];
const screens: Record<string, string> = {
  template: 'Edit template', 'template-form': 'Form playground', 'custom-fields': 'Field explorer',
};

type Props = { tab: string; first?: ReactNode; children?: ReactNode };

const First = ({ tab, first, children }: Props) => {
  const base = useBase();
  const register = useRouteRef(scaffolderPlugin.externalRoutes.registerComponent);
  return (
    <main className={`cp cp-page-${tab}`}>
      <header className="cp-title">
        <div><h1>Create</h1><p>{tabs.find(t => t.path === tab)?.hint}</p></div>
        {register && <Link to={register()} className="cp-btn"><RiLinksLine size={16} />Register existing</Link>}
      </header>
      <nav className="cp-tabs" aria-label="Create">
        {tabs.map(t => (
          <Link key={t.path} to={`${base}/${t.path}`} aria-current={t.path === tab ? 'page' : undefined}>{t.title}</Link>
        ))}
      </nav>
      {first ?? <div className="cp-stock">{children}</div>}
    </main>
  );
};

const Inner = (props: Props) => {
  const { tab, children } = props;
  const base = useBase();
  const path = (useParams()['*'] ?? '').split('/').filter(Boolean);
  const name = path[path.length - 1] ?? '';
  const isForm = tab === 'templates' && path.length === 2;
  // A namespace alone is not a page, breadcrumbs of an app can still link to it.
  if (tab === 'templates' && path.length === 1) return <First {...props} />;
  return (
    <main className={`cp cp-inner cp-page-${tab}`}>
      <nav className="cp-crumbs" aria-label="Breadcrumbs">
        <Link to={base}>Create</Link><RiArrowRightSLine size={14} aria-hidden />
        <Link to={`${base}/${tab}`}>{tabs.find(t => t.path === tab)?.title}</Link><RiArrowRightSLine size={14} aria-hidden />
        <span>{screens[name] ?? name}</span>
      </nav>
      {isForm ? (
        <div className="cp-form">
          <div className="cp-stock">{children}</div>
          <RunPreview namespace={path[0]} name={path[1]} />
        </div>
      ) : (
        <div className="cp-stock">{children}</div>
      )}
    </main>
  );
};

/** Title and tabs on the first screen of a tab, a path back to it on the inner screens. */
export const Frame = (props: Props) => (
  <Routes>
    <Route index element={<First {...props} />} />
    <Route path="*" element={props.children ? <Inner {...props} /> : <First {...props} />} />
  </Routes>
);
