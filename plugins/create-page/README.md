# Create page for Backstage

Replaces the five tabs of the Create page with a compact version. Templates, forms and runs work as before.

![Templates](docs/templates.png)

- **Templates.** Search, filters that appear only when there is something to choose, starred templates first. A card shows how your last run ended. Four views: cards, small cards, a list, and a table that sorts by a column. The page remembers the choice in the browser.
- **Form.** A panel next to it lists the steps the template is going to take.
- **Tasks.** Your runs or everyone's, a status filter, statuses that update by themselves. **Run again** opens the form with the same answers.
- **Actions and Extensions.** A list with search on the left, parameters and examples on the right. Every item has its own link.
- **Editor.** The same tools in small cards.

| Form | Tasks |
|---|---|
| ![Form](docs/form.png) | ![Tasks](docs/tasks.png) |
| **Templates as a table** | **Templates as a list** |
| ![Table](docs/table.png) | ![List](docs/list.png) |
| **Actions** | **Editor** |
| ![Actions](docs/actions.png) | ![Editor](docs/editor.png) |

The screenshots use the Paper skin from [backstage-skins](https://github.com/cyberbob61/backstage-skins). In a stock app the module keeps the fonts and buttons of your theme.

## Install

Requires a Backstage app on the new frontend system. Tested with Backstage 1.57.4. The package is not on npm, so copy the folder into your app:

```sh
git clone --depth 1 https://github.com/cyberbob61/backstage-modules.git
cp -r backstage-modules/plugins/create-page my-backstage-app/plugins/
cd my-backstage-app
yarn workspace app add @cyberbob61/backstage-plugin-create-page@workspace:^
yarn start
```

With `app.packages: all` in `app-config.yaml`, the default in a new app, Backstage finds the module by itself. Otherwise add it to `createApp({ features: [...] })`.

To try it without GitHub, register [docs/example-templates.yaml](docs/example-templates.yaml).

## Settings

The options of the stock page still work. `groups` splits the templates into sections, the rest goes under Other. `enableBackstageUi` gives the forms bordered inputs, as in the screenshots.

```yaml
app:
  extensions:
    - sub-page:scaffolder/templates:
        config:
          enableBackstageUi: true
          groups:
            - title: Websites
              filter:
                spec.type: website
```

A template can have its own icon, any icon of your app works. The [template-icons](../template-icons) module adds some for AWS and Kubernetes.

```yaml
metadata:
  annotations:
    create-page/icon: kubernetes-namespace
```

## Colors and sizes

Light and dark themes are built in. To match your theme, set any of these variables on `body`:

- `--cp-surface`, `--cp-muted`, `--cp-hover`, `--cp-border`, `--cp-border-strong`, `--cp-text`, `--cp-text-2`, `--cp-text-3`, `--cp-accent`, `--cp-accent-soft`, `--cp-shadow`
- `--cp-blue`, `--cp-teal`, `--cp-violet`, `--cp-green`, `--cp-amber`, `--cp-red`, each with a `-soft` pair for the background
- `--cp-radius`, `--cp-control-radius`, `--cp-control-height`, `--cp-page-width`, `--cp-page-padding`, `--cp-title-size`, `--cp-title-weight`, `--cp-title-color`

## Limits

- Run again does not fill in secrets, Backstage does not keep them.
- Search and the status filter on Tasks cover the loaded runs, 50 at first. Show more loads the next ones.
- The form, the log of a run and the editor are stock screens with adjusted styles. A future Backstage version may change them.
