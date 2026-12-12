import { ReactElement } from 'react';
import {
  RiBox3Line, RiCodeBoxLine, RiDatabase2Line, RiFlashlightLine, RiGlobalLine, RiInboxArchiveLine, RiKey2Line, RiLockPasswordLine, RiStackLine, RiTable2,
} from '@remixicon/react';
import cronjob from './kubernetes/cronjob.svg';
import deployment from './kubernetes/deploy.svg';
import autoscaler from './kubernetes/hpa.svg';
import namespace from './kubernetes/ns.svg';
import pod from './kubernetes/pod.svg';
import secret from './kubernetes/secret.svg';

const image = (src: string) => <img src={src} alt="" style={{ width: '1em', height: '1em', objectFit: 'contain' }} />;

/** Keys of the app icons. The AWS ones are plain drawings: AWS does not let other products show its logos. */
export const icons: Record<string, ReactElement> = {
  'aws-s3': <RiInboxArchiveLine size="1em" />,
  'aws-postgresql': <RiDatabase2Line size="1em" />,
  'aws-dynamodb': <RiTable2 size="1em" />,
  'aws-sqs': <RiStackLine size="1em" />,
  'aws-cache': <RiFlashlightLine size="1em" />,
  'aws-secret': <RiLockPasswordLine size="1em" />,
  'aws-lambda': <RiCodeBoxLine size="1em" />,
  'aws-ecs': <RiBox3Line size="1em" />,
  'aws-access': <RiKey2Line size="1em" />,
  'aws-website': <RiGlobalLine size="1em" />,
  'kubernetes-namespace': image(namespace),
  'kubernetes-deployment': image(deployment),
  'kubernetes-pod': image(pod),
  'kubernetes-cronjob': image(cronjob),
  'kubernetes-secret': image(secret),
  'kubernetes-autoscaler': image(autoscaler),
};
