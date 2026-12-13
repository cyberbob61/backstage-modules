import { Entity, parseEntityRef, RELATION_OWNED_BY } from '@backstage/catalog-model';
import { ScaffolderTask } from '@backstage/plugin-scaffolder-react';

export const titleOf = (e: Entity) => e.metadata.title ?? e.metadata.name;
export const typeOf = (e: Entity) => e.spec?.type?.toString();
export const iconOf = (e?: { metadata: Entity['metadata'] }) => e?.metadata.annotations?.['create-page/icon'];
export const tagsOf = (e: Entity) => e.metadata.tags ?? [];
export const nameOf = (ref?: string) => (ref ? parseEntityRef(ref, { defaultKind: 'unknown' }).name : undefined);
export const ownerOf = (e: Entity) =>
  nameOf(e.relations?.find(r => r.type === RELATION_OWNED_BY)?.targetRef ?? e.spec?.owner?.toString());

export type Step = { id: string; name: string; action: string; conditional: boolean };
export const stepsOf = (e: Entity): Step[] => {
  const steps = e.spec?.steps;
  if (!Array.isArray(steps)) return [];
  return steps.map((s: any, i) => ({
    id: String(s?.id ?? i),
    name: String(s?.name ?? s?.id ?? s?.action ?? `Step ${i + 1}`),
    action: String(s?.action ?? ''),
    conditional: s?.if !== undefined && s.if !== true,
  }));
};

export const uniq = (values: (string | undefined)[]) =>
  [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b));

/** Sorted by a text. Items without it go last in both directions. */
export const sortBy = <T,>(items: T[], value: (item: T) => string | undefined, down: boolean) =>
  [...items].sort((a, b) => {
    const [x, y] = [value(a), value(b)];
    if (!x || !y) return Number(!x) - Number(!y);
    return down ? y.localeCompare(x) : x.localeCompare(y);
  });

export type Group = { title: string; filter: (e: Entity) => boolean };
/** Splits templates into the configured groups. What fits none of them goes last. */
export const split = (templates: Entity[], groups: Group[]) => {
  if (groups.length === 0) return [{ title: '', items: templates }];
  const rest = templates.filter(e => !groups.some(g => g.filter(e)));
  return [
    ...groups.map(g => ({ title: g.title, items: templates.filter(g.filter) })),
    { title: 'Other', items: rest },
  ].filter(g => g.items.length > 0);
};

const statuses: Record<string, [string, string]> = {
  open: ['Waiting', 'neutral'],
  processing: ['Running', 'blue'],
  completed: ['Completed', 'green'],
  failed: ['Failed', 'red'],
  cancelled: ['Cancelled', 'amber'],
  skipped: ['Skipped', 'neutral'],
};
export const statusOf = (status: string) => statuses[status] ?? [status, 'neutral'];
export const isActive = (t: ScaffolderTask) => t.status === 'open' || t.status === 'processing';
export const taskTitle = (t: ScaffolderTask) =>
  t.spec.templateInfo?.entity?.metadata.title ?? nameOf(t.spec.templateInfo?.entityRef) ?? 'Unknown template';

/** The form of the same template with the same answers. Secrets are not part of the parameters. */
export const rerunPath = (base: string, t: ScaffolderTask) => {
  const ref = t.spec.templateInfo?.entityRef;
  if (!ref) return undefined;
  const { namespace, name } = parseEntityRef(ref);
  const query = new URLSearchParams({ formData: JSON.stringify(t.spec.parameters ?? {}) });
  return `${base}/templates/${namespace}/${name}?${query}`;
};

/** The latest run of every template, by entity ref. */
export const latestRuns = (tasks: ScaffolderTask[]) => {
  const result = new Map<string, ScaffolderTask>();
  for (const t of tasks) {
    const ref = t.spec.templateInfo?.entityRef?.toLocaleLowerCase('en-US');
    const known = ref && result.get(ref);
    if (ref && (!known || known.createdAt < t.createdAt)) result.set(ref, t);
  }
  return result;
};

export const ago = (date: string, now = Date.now()) => {
  const seconds = Math.max(0, (now - Date.parse(date)) / 1000);
  if (seconds < 60) return 'just now';
  const format = (n: number, unit: Intl.RelativeTimeFormatUnit) =>
    new Intl.RelativeTimeFormat('en').format(-Math.floor(n), unit);
  if (seconds < 3600) return format(seconds / 60, 'minute');
  if (seconds < 86400) return format(seconds / 3600, 'hour');
  return format(seconds / 86400, 'day');
};
