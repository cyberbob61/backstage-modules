import { ReactNode } from 'react';
import { iconsApiRef, useApi } from '@backstage/frontend-plugin-api';
import {
  RiArchiveStackLine, RiBookOpenLine, RiBox3Line, RiCloudLine, RiDatabase2Line, RiDeleteBinLine, RiFileList3Line, RiGlobalLine,
  RiInstanceLine, RiServerLine, RiTimerLine,
} from '@remixicon/react';

const icons: Record<string, [typeof RiServerLine, string]> = {
  service: [RiServerLine, 'blue'],
  website: [RiGlobalLine, 'teal'],
  library: [RiBox3Line, 'violet'],
  documentation: [RiBookOpenLine, 'green'],
  resource: [RiDatabase2Line, 'amber'],
  database: [RiDatabase2Line, 'amber'],
  infrastructure: [RiArchiveStackLine, 'amber'],
  kubernetes: [RiInstanceLine, 'violet'],
  aws: [RiCloudLine, 'amber'],
  environment: [RiTimerLine, 'green'],
  removal: [RiDeleteBinLine, 'red'],
};

/** `icon` is the key of an app icon. When the app does not have it, the icon of the type is shown. */
export const TypeIcon = ({ type, icon }: { type?: string; icon?: string }) => {
  const custom = useApi(iconsApiRef).icon(icon ?? '');
  const [Icon, tone] = icons[type?.toLowerCase() ?? ''] ?? [RiFileList3Line, 'teal'];
  return <span className={`cp-icon cp-${tone}`} aria-hidden>{custom ?? <Icon size={17} />}</span>;
};

export const Pill = ({ tone = 'neutral', children }: { tone?: string; children: ReactNode }) => (
  <span className={`cp-pill cp-${tone}`}>{children}</span>
);

export const Person = ({ name }: { name?: string }) =>
  name ? (
    <span className="cp-person"><span aria-hidden>{name.slice(0, 2).toUpperCase()}</span>{name}</span>
  ) : (
    <span className="cp-dim">-</span>
  );

type SearchProps = { value: string; label: string; icon: ReactNode; onChange: (value: string) => void };
export const Search = ({ value, label, icon, onChange }: SearchProps) => (
  <label className="cp-search">
    {icon}
    <input type="search" value={value} placeholder={label} aria-label={label} onChange={e => onChange(e.target.value)} />
  </label>
);

type SelectProps = { value: string; label: string; options: [string, string][]; onChange: (value: string) => void };
export const Select = ({ value, label, options, onChange }: SelectProps) => (
  <select aria-label={label} className={`cp-control ${value ? 'is-set' : ''}`} value={value} onChange={e => onChange(e.target.value)}>
    <option value="">{label}</option>
    {options.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
  </select>
);
