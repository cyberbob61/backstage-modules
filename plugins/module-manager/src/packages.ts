import { LOCKED } from './state';

/** The parts of plugins and modules that Backstage keeps on the objects but does not type. */
type Feature = {
  $$type?: string;
  pluginId?: string;
  title?: string;
  extensions?: { id?: string }[];
  infoOptions?: { packageJson?: () => Promise<{ version?: string; description?: string }> };
};
type Discovered = { modules?: { name: string; default?: Feature }[] };

export type Package = {
  name: string;
  title: string;
  type: 'Plugin' | 'Module';
  pluginId: string;
  summary: string;
  locked: boolean;
  extensionIds: string[];
  isBackstage: boolean;
  loadInfo?: () => Promise<{ version?: string; description?: string }>;
};

/** "@acme/backstage-plugin-cost-insights" becomes "Cost insights". */
export const titleOf = (name: string) => {
  const words = name
    .replace(/^@[^/]+\//, '')
    .replace(/^(backstage-)?(community-)?(plugin-)?/, '')
    .replace(/(.)-module-/, '$1 ')
    .replace(/-/g, ' ');
  return words ? words[0].toUpperCase() + words.slice(1) : name;
};

const NAMES: Record<string, string> = { api: 'API', 'sub-page': 'tab', 'app-root-element': 'background feature' };

/** Says what a package contains, for example "1 page, 2 entity cards". */
export const summaryOf = (extensionIds: string[]) => {
  const counts = new Map<string, number>();
  for (const id of extensionIds) {
    if (!id.includes(':')) continue;
    const kind = id.split(':')[0];
    const name = NAMES[kind] ?? kind.replace(/-/g, ' ');
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return Array.from(counts, ([name, count]) => `${count} ${name}${count > 1 ? 's' : ''}`).join(', ');
};

export const listPackages = (): Package[] => {
  const discovered = (window as { '__@backstage/discovered__'?: Discovered })['__@backstage/discovered__'];
  const byName = new Map<string, Feature[]>();
  for (const { name, default: feature } of discovered?.modules ?? []) {
    if (feature?.$$type?.startsWith('@backstage/Frontend')) byName.set(name, [...(byName.get(name) ?? []), feature]);
  }
  return Array.from(byName, ([name, features]) => {
    const plugin = features.find(f => f.$$type === '@backstage/FrontendPlugin');
    const main = plugin ?? features[0];
    const extensionIds = features.flatMap(f => (f.extensions ?? []).map(e => e.id ?? ''));
    return {
      name,
      title: plugin?.title ?? titleOf(name),
      type: plugin ? 'Plugin' as const : 'Module' as const,
      pluginId: main.pluginId ?? '',
      summary: summaryOf(extensionIds),
      extensionIds,
      locked: LOCKED.includes(name),
      isBackstage: name.startsWith('@backstage/'),
      loadInfo: plugin?.infoOptions?.packageJson,
    };
  }).sort((a, b) => a.title.localeCompare(b.title));
};
