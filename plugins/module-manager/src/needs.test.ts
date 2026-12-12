import { findNeeds, neededBy, withNeeds } from './needs';

const packages = [
  { name: 'signals', extensionIds: ['api:signals'] },
  { name: 'settings', extensionIds: ['api:app/storage'] },
  { name: 'catalog', extensionIds: ['api:catalog'] },
  { name: 'home', extensionIds: ['api:home/visits', 'page:home'] },
];
const apis = [
  { extensionId: 'api:signals', id: 'signal', deps: ['fetch'] },
  { extensionId: 'api:app/storage', id: 'storage', deps: ['signal', 'fetch'] },
  { extensionId: 'api:home/visits', id: 'visits', deps: ['storage', 'catalog'] },
  { extensionId: 'api:catalog', id: 'catalog', deps: ['signal'] },
  { extensionId: 'api:app/fetch', id: 'fetch', deps: [] },
];

describe('module manager needs', () => {
  const needs = findNeeds(packages, apis);

  it('links packages through the APIs they use', () => {
    expect(needs).toEqual({ settings: ['signals'], catalog: ['signals'], home: ['catalog'] });
  });

  it('does not need a package that only replaces an API of the app', () => {
    expect(Object.values(needs).flat()).not.toContain('settings');
  });

  it('turns on the whole chain', () => {
    expect(withNeeds('home', needs)).toEqual(['home', 'catalog', 'signals']);
    expect(withNeeds('a', { a: ['b'], b: ['a'] })).toEqual(['a', 'b']);
  });

  it('ignores packages that are off', () => {
    expect(neededBy('signals', needs, ['catalog'])).toEqual(['settings']);
    expect(neededBy('signals', needs, ['settings', 'catalog'])).toEqual([]);
  });
});
