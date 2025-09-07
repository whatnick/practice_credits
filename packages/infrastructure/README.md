# Practice Credits CDK Infrastructure

This folder contains AWS CDK code and documentation to deploy the Practice Credits app using a modern serverless architecture:

- **Backend:** AWS Lambda (Node.js) + API Gateway (REST)
- **Frontend:** S3 (static site) + CloudFront (CDN)
- **DNS:** Route 53 (custom domain)

## Architecture Overview

```
[ Route 53 DNS ]
        |
   [ CloudFront CDN ]
        |
   [ S3 Static Site ]
        |
   [ API Gateway ]
        |
   [ Lambda (Backend API) ]
```

- **Frontend** is built and deployed to an S3 bucket, served globally via CloudFront.
- **Backend** is deployed as a Lambda function, exposed via API Gateway.
- **Custom domain** is managed by Route 53, with environment-based configuration for dev/stage/prod.

## Environment Configuration

- Route 53 domain and subdomain are set via environment variables or context during deployment.
- Example:
  - `DOMAIN_NAME=example.com`
  - `SUBDOMAIN=app`

## How to Deploy

1. Install dependencies:
   ```sh
   npm install
   ```
2. Bootstrap your AWS environment (once per account/region):
   ```sh
   npx cdk bootstrap
   ```
3. Deploy:
   ```sh
   npx cdk deploy --all --context domainName=example.com --context subdomain=app
   ```

See `cdk/` directory for the CDK app and stacks.
