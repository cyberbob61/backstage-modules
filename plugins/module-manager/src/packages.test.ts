import { listPackages, summaryOf, titleOf } from './packages';

describe('module manager packages', () => {
  it('makes readable titles', () => {
    expect(titleOf('@acme/backstage-plugin-cost-insights')).toBe('Cost insights');
    expect(titleOf('@acme/backstage-plugin-module-manager')).toBe('Module manager');
    expect(titleOf('@backstage/plugin-techdocs-module-addons-contrib')).toBe('Techdocs addons contrib');
  });

  it('counts extensions by kind', () => {
    expect(summaryOf(['page:x', 'entity-card:x/a', 'entity-card:x/b', 'app/layout'])).toBe('1 page, 2 entity cards');
  });

  it('joins both entry points of a package and skips the ones without features', () => {
    const plugin = { $$type: '@backstage/FrontendPlugin', pluginId: 'home', title: 'Home', extensions: [{ id: 'page:home' }] };
    (window as any)['__@backstage/discovered__'] = { modules: [
      { name: '@backstage/plugin-home', default: undefined },
      { name: '@backstage/plugin-home', export: './alpha', default: plugin },
      { name: '@acme/old-plugin', default: undefined },
      { name: '@acme/tables', default: { $$type: '@backstage/FrontendModule', pluginId: 'app', extensions: [] } },
    ] };
    expect(listPackages().map(p => [p.name, p.title, p.type, p.summary])).toEqual([
      ['@backstage/plugin-home', 'Home', 'Plugin', '1 page'],
      ['@acme/tables', 'Tables', 'Module', ''],
    ]);
  });
});
