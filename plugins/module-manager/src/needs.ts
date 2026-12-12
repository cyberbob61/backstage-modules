import { ApiBlueprint, AppTree } from '@backstage/frontend-plugin-api';
import { Package } from './packages';

/** Package name to the packages whose APIs it cannot work without. */
export type Needs = Record<string, string[]>;

const KEY = 'module-manager.needs';

type Api = { extensionId: string; id: string; deps: string[] };

export const readApis = (tree: AppTree): Api[] =>
  Array.from(tree.nodes.values()).flatMap(node => {
    const factory = node.instance?.getData(ApiBlueprint.dataRefs.factory);
    return factory ? [{ extensionId: node.spec.id, id: factory.api.id, deps: Object.values(factory.deps).map(dep => (dep as { id: string }).id) }] : [];
  });

export const findNeeds = (packages: Pick<Package, 'name' | 'extensionIds'>[], apis: Api[]): Needs => {
  // Later packages override earlier ones, so the last owner of an extension is the one in use.
  const owner = new Map(packages.flatMap(p => p.extensionIds.map(id => [id, p.name] as const)));
  // "api:app/..." replaces an API of the app itself, which is back once the package is off.
  const provider = new Map(apis.filter(api => !api.extensionId.startsWith('api:app/')).map(api => [api.id, owner.get(api.extensionId)]));
  const needs: Needs = {};
  for (const api of apis) {
    const name = owner.get(api.extensionId);
    for (const dep of api.deps) {
      const from = provider.get(dep);
      if (name && from && from !== name && !needs[name]?.includes(from)) needs[name] = [...(needs[name] ?? []), from];
    }
  }
  return needs;
};

/** A package that is off has no APIs to inspect, so keep what was seen while it was on. */
export const rememberNeeds = (found: Needs): Needs => {
  let known: Needs = {};
  try {
    known = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    localStorage.setItem(KEY, JSON.stringify({ ...known, ...found }));
  } catch {
    // Without storage only running packages are checked.
  }
  return { ...known, ...found };
};

/** Everything that must be on for this package to work, including itself. */
export const withNeeds = (name: string, needs: Needs, seen = new Set<string>()): string[] => {
  if (!seen.has(name)) {
    seen.add(name);
    needs[name]?.forEach(next => withNeeds(next, needs, seen));
  }
  return Array.from(seen);
};

export const neededBy = (name: string, needs: Needs, disabled: string[]) =>
  Object.keys(needs).filter(other => needs[other].includes(name) && !disabled.includes(other));
