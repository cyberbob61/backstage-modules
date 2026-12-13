import { ReactElement } from 'react';
import access from './aws/access.svg';
import ai from './aws/ai.svg';
import cache from './aws/cache.svg';
import dynamodb from './aws/dynamodb.svg';
import ecs from './aws/ecs.svg';
import environment from './aws/environment.svg';
import lambda from './aws/lambda.svg';
import postgresql from './aws/postgresql.svg';
import bucket from './aws/s3.svg';
import awsSecret from './aws/secret.svg';
import queue from './aws/sqs.svg';
import website from './aws/website.svg';
import extend from './change/extend.svg';
import lock from './change/lock.svg';
import release from './change/release.svg';
import remove from './change/remove.svg';
import restart from './change/restart.svg';
import cronjob from './kubernetes/cronjob.svg';
import deployment from './kubernetes/deploy.svg';
import autoscaler from './kubernetes/hpa.svg';
import namespace from './kubernetes/ns.svg';
import pod from './kubernetes/pod.svg';
import secret from './kubernetes/secret.svg';

const image = (src: string) => <img src={src} alt="" style={{ width: '1em', height: '1em', objectFit: 'contain' }} />;

/** Keys of the app icons. The AWS ones are our own drawings: AWS does not let other products show its logos. */
export const icons: Record<string, ReactElement> = {
  'aws-s3': image(bucket),
  'aws-postgresql': image(postgresql),
  'aws-dynamodb': image(dynamodb),
  'aws-sqs': image(queue),
  'aws-cache': image(cache),
  'aws-secret': image(awsSecret),
  'aws-lambda': image(lambda),
  'aws-ecs': image(ecs),
  'aws-access': image(access),
  'aws-website': image(website),
  'aws-ai': image(ai),
  'aws-environment': image(environment),
  'kubernetes-namespace': image(namespace),
  'kubernetes-deployment': image(deployment),
  'kubernetes-pod': image(pod),
  'kubernetes-cronjob': image(cronjob),
  'kubernetes-secret': image(secret),
  'kubernetes-autoscaler': image(autoscaler),
  'change-extend': image(extend),
  'change-lock': image(lock),
  'change-release': image(release),
  'change-remove': image(remove),
  'change-restart': image(restart),
};
