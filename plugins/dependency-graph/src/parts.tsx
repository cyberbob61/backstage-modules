import { Entity } from '@backstage/catalog-model';
import {
  RiAppsLine, RiBox3Line, RiCodeSSlashLine, RiDatabase2Line, RiGlobalLine, RiHardDrive2Line, RiServerLine, RiSmartphoneLine,
} from '@remixicon/react';

// Icon and color name by spec.type, then by kind.
const looks: Record<string, [typeof RiAppsLine, string]> = {
  service: [RiServerLine, 'blue'],
  website: [RiGlobalLine, 'teal'],
  mobile: [RiSmartphoneLine, 'teal'],
  library: [RiBox3Line, 'violet'],
  component: [RiAppsLine, 'blue'],
  api: [RiCodeSSlashLine, 'violet'],
  database: [RiDatabase2Line, 'amber'],
  resource: [RiHardDrive2Line, 'amber'],
};

export const entityLook = (entity: Entity) => {
  const kind = entity.kind.toLowerCase();
  const type = String(entity.spec?.type ?? '').toLowerCase();
  return (kind !== 'api' && looks[type]) || looks[kind] || looks.component;
};

export const EntityIcon = ({ entity }: { entity: Entity }) => {
  const [Icon, tone] = entityLook(entity);
  return (
    <span className="dg-icon" style={{ color: `var(--_${tone})`, background: `var(--_${tone}-soft)` }} aria-hidden>
      <Icon size={17} />
    </span>
  );
};

const lifecycleTone: Record<string, string> = { production: 'green', experimental: 'amber', deprecated: 'red' };

export const Lifecycle = ({ entity }: { entity: Entity }) => {
  const value = entity.spec?.lifecycle?.toString();
  if (!value) return null;
  const tone = lifecycleTone[value];
  return (
    <span className="dg-pill" style={tone ? { color: `var(--_${tone})`, background: `var(--_${tone}-soft)` } : undefined}>
      {value}
    </span>
  );
};
