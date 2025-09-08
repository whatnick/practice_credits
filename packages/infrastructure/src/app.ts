import { App } from 'aws-cdk-lib';
import {
  PracticeCreditsInfraStack,
  PracticeCreditsInfraStackProps,
} from './practice-credits-infra-stack';

const app = new App();

const domainName = app.node.tryGetContext('domainName') || '';
const subdomain = app.node.tryGetContext('subdomain') || '';

new PracticeCreditsInfraStack(app, 'PracticeCreditsInfraStack', {
  domainName,
  subdomain,
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
} as PracticeCreditsInfraStackProps);
