import { Entity } from '@backstage/catalog-model';
import { ScaffolderTask } from '@backstage/plugin-scaffolder-react';
import { ago, latestRuns, ownerOf, rerunPath, sortBy, split, stepsOf } from './lib';

const template = (name: string, spec = {}): Entity => ({
  apiVersion: 'scaffolder.backstage.io/v1beta3',
  kind: 'Template',
  metadata: { name },
  spec,
});
const task = (id: string, createdAt: string, entityRef?: string, parameters = {}) =>
  ({ id, status: 'completed', createdAt, spec: { templateInfo: entityRef && { entityRef }, parameters } }) as unknown as ScaffolderTask;

describe('lib', () => {
  it('names steps and marks the conditional ones', () => {
    const steps = stepsOf(template('a', { steps: [{ id: 'x', action: 'debug:log' }, { name: 'Publish', if: '${{ parameters.p }}' }] }));
    expect(steps.map(s => [s.name, s.action, s.conditional])).toEqual([['x', 'debug:log', false], ['Publish', '', true]]);
    expect(stepsOf(template('a'))).toEqual([]);
  });

  it('puts templates without a group last', () => {
    const items = [template('a'), template('b')];
    const groups = [{ title: 'A', filter: (e: Entity) => e.metadata.name === 'a' }, { title: 'Empty', filter: () => false }];
    expect(split(items, groups).map(g => [g.title, g.items.length])).toEqual([['A', 1], ['Other', 1]]);
    expect(split(items, [])).toEqual([{ title: '', items }]);
  });

  it('sorts and leaves items without a value last', () => {
    const items = ['b', '', 'a'];
    expect(sortBy(items, i => i, false)).toEqual(['a', 'b', '']);
    expect(sortBy(items, i => i, true)).toEqual(['b', 'a', '']);
  });

  it('keeps the newest run of every template', () => {
    const runs = latestRuns([
      task('old', '2026-01-01T00:00:00Z', 'template:default/a'),
      task('new', '2026-01-02T00:00:00Z', 'template:default/A'),
      task('none', '2026-01-03T00:00:00Z'),
    ]);
    expect([...runs].map(([ref, t]) => [ref, t.id])).toEqual([['template:default/a', 'new']]);
  });

  it('opens the form with the same answers', () => {
    const path = rerunPath('/create', task('a', '', 'template:web/site', { name: 'a&b' }))!;
    expect(path.split('?')[0]).toBe('/create/templates/web/site');
    expect(new URLSearchParams(path.split('?')[1]).get('formData')).toBe('{"name":"a&b"}');
    expect(rerunPath('/create', task('a', ''))).toBeUndefined();
  });

  it('reads the owner from relations first', () => {
    const e = template('a', { owner: 'group:web' });
    expect(ownerOf(e)).toBe('web');
    expect(ownerOf({ ...e, relations: [{ type: 'ownedBy', targetRef: 'group:default/data' }] })).toBe('data');
  });

  it('tells the time', () => {
    const now = Date.parse('2026-01-02T00:00:00Z');
    expect(ago('2026-01-01T23:59:30Z', now)).toBe('just now');
    expect(ago('2026-01-01T23:55:00Z', now)).toBe('5 minutes ago');
    expect(ago('2025-12-30T00:00:00Z', now)).toBe('3 days ago');
  });
});
