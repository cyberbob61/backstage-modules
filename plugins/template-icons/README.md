# Template icons

Icons for [Backstage](https://backstage.io) templates that create AWS and Kubernetes resources.

![Templates with icons](docs/icons.png)

## Install

Requires a Backstage app on the new frontend system. Tested with Backstage 1.57.4. The package is not on npm, so copy the folder into your app:

```sh
git clone --depth 1 https://github.com/cyberbob61/backstage-modules.git
cp -r backstage-modules/plugins/template-icons my-backstage-app/plugins/
cd my-backstage-app
yarn workspace app add @cyberbob61/backstage-plugin-template-icons@workspace:^
yarn start
```

With `app.packages: all` in `app-config.yaml`, the default in a new app, Backstage finds the module by itself. Otherwise add it to `createApp({ features: [...] })`.

The icons are shown by [create-page](../create-page). The stock Create page has no place for them.

## Use

Name the icon in an annotation of the template:

```yaml
metadata:
  name: aws-s3-bucket
  annotations:
    create-page/icon: aws-s3
```

| AWS | Kubernetes |
|---|---|
| `aws-s3` | `kubernetes-namespace` |
| `aws-postgresql` | `kubernetes-deployment` |
| `aws-dynamodb` | `kubernetes-pod` |
| `aws-sqs` | `kubernetes-cronjob` |
| `aws-cache` | `kubernetes-secret` |
| `aws-secret` | `kubernetes-autoscaler` |
| `aws-access` | |
| `aws-website` | |
| `aws-lambda` | |
| `aws-ecs` | |
| `aws-ai` | |
| `aws-environment` | |

For actions with something that exists: `change-release`, `change-restart`, `change-extend`, `change-lock`, `change-remove`.

The icons are part of the app, so other plugins can show them with `useApi(iconsApiRef).icon('aws-s3')`.

## Your own icons

Any other icon of your app works in the annotation too. Add yours in a module of your app:

```tsx
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { IconBundleBlueprint } from '@backstage/plugin-app-react';
import bucket from './bucket.svg';

export default createFrontendModule({
  pluginId: 'app',
  extensions: [
    IconBundleBlueprint.make({
      name: 'our-icons',
      params: { icons: { 'our-bucket': <img src={bucket} alt="" style={{ width: '1em', height: '1em' }} /> } },
    }),
  ],
});
```

## Where the icons come from

- **Kubernetes**: the [Kubernetes Icons Set](https://github.com/kubernetes/community/tree/main/icons), unchanged, by the Kubernetes authors, under Apache License 2.0. The Kubernetes logo is a registered trademark of The Linux Foundation, its [rules](https://www.linuxfoundation.org/legal/trademark-usage) apply.
- **Actions**: drawn for this module.
- **AWS**: drawn for this module, not the official ones. The color shows the kind of resource: data, messages, security, code. AWS offers its [icons](https://aws.amazon.com/architecture/icons/) for architecture diagrams, and its [trademark guidelines](https://aws.amazon.com/trademark-guidelines/) ask others to refer to AWS in plain text only.

This module is not affiliated with or endorsed by AWS, Kubernetes or The Linux Foundation.

## License

Apache License 2.0, see [LICENSE](LICENSE).
