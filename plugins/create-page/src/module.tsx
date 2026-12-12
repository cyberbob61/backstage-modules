import { Entity } from '@backstage/catalog-model';
import { FilterPredicate, filterPredicateToFilterFunction } from '@backstage/filter-predicates';
import { coreExtensionData, createFrontendModule } from '@backstage/frontend-plugin-api';
import scaffolderPlugin from '@backstage/plugin-scaffolder/alpha';
import { ScaffolderTemplateFilterBlueprint } from '@backstage/plugin-scaffolder-react/alpha';
import { Frame } from './Frame';
import { ActionsPage, ExtensionsPage } from './Reference';
import { TasksPage } from './TasksPage';
import { TemplatesPage } from './TemplatesPage';
import './create.css';

const { reactElement } = coreExtensionData;
const toFilter = (predicate: unknown) =>
  filterPredicateToFilterFunction(predicate as FilterPredicate) as (e: Entity) => boolean;

// Every override keeps the stock page for the inner screens: the form, the log of a run, the editor.
const page = scaffolderPlugin.getExtension('page:scaffolder').override({
  factory: originalFactory => originalFactory({ params: { noHeader: true } }),
});

const templates = scaffolderPlugin.getExtension('sub-page:scaffolder/templates').override({
  factory: (originalFactory, { config, inputs }) => {
    const original = originalFactory();
    const list = (
      <TemplatesPage
        groups={(config.groups ?? []).map(g => ({ title: g.title, filter: toFilter(g.filter) }))}
        templateFilter={config.templateFilter === undefined ? undefined : toFilter(config.templateFilter)}
        useTemplateFilter={inputs.templateFilter?.get(ScaffolderTemplateFilterBlueprint.dataRefs.useTemplateFilter)}
      />
    );
    return [...original, reactElement(<Frame tab="templates" first={list}>{original.get(reactElement)}</Frame>)];
  },
});

const tasks = scaffolderPlugin.getExtension('sub-page:scaffolder/tasks').override({
  factory: originalFactory => {
    const original = originalFactory();
    return [...original, reactElement(<Frame tab="tasks" first={<TasksPage />}>{original.get(reactElement)}</Frame>)];
  },
});

const actions = scaffolderPlugin.getExtension('sub-page:scaffolder/actions').override({
  factory: originalFactory => [...originalFactory(), reactElement(<Frame tab="actions" first={<ActionsPage />} />)],
});

const editor = scaffolderPlugin.getExtension('sub-page:scaffolder/editor').override({
  factory: originalFactory => {
    const original = originalFactory();
    return [...original, reactElement(<Frame tab="edit">{original.get(reactElement)}</Frame>)];
  },
});

const extensions = scaffolderPlugin.getExtension('sub-page:scaffolder/templating-extensions').override({
  factory: originalFactory => [
    ...originalFactory(),
    reactElement(<Frame tab="templating-extensions" first={<ExtensionsPage />} />),
  ],
});

export default createFrontendModule({
  pluginId: 'scaffolder',
  extensions: [page, templates, tasks, actions, editor, extensions],
});
