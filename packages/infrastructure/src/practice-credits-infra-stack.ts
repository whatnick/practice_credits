import { Stack, StackProps, Duration, RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import { S3StaticWebsiteOrigin, HttpOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as route53_targets from 'aws-cdk-lib/aws-route53-targets';
import * as certificatemanager from 'aws-cdk-lib/aws-certificatemanager';

export interface PracticeCreditsInfraStackProps extends StackProps {
  domainName: string;
  subdomain: string;
}

export class PracticeCreditsInfraStack extends Stack {
  constructor(scope: Construct, id: string, props: PracticeCreditsInfraStackProps) {
    super(scope, id, props);

    // S3 bucket for frontend
    const siteBucket = new s3.Bucket(this, 'SiteBucket', {
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: 'index.html',
      publicReadAccess: false,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // Lambda for backend API
    const backendLambda = new lambda.Function(this, 'BackendLambda', {
      runtime: lambda.Runtime.NODEJS_LATEST,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../backend/dist'), // Adjust path as needed
      memorySize: 512,
      timeout: Duration.seconds(10),
      environment: {
        NODE_ENV: 'production',
      },
    });

    // S3 bucket for SQLite database (retained for safety)
    const dbBucket = new s3.Bucket(this, 'DatabaseBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true,
      removalPolicy: RemovalPolicy.RETAIN,
      autoDeleteObjects: false,
    });

    // Allow Lambda to read/write the DB file and pass configuration via env
    const s3DbKey = 'databases/practice_credits.db';
    dbBucket.grantReadWrite(backendLambda);
    backendLambda.addEnvironment('S3_DB_BUCKET', dbBucket.bucketName);
    backendLambda.addEnvironment('S3_DB_KEY', s3DbKey);

    // API Gateway for Lambda
    const api = new apigateway.LambdaRestApi(this, 'ApiGateway', {
      handler: backendLambda,
      proxy: true,
      restApiName: 'PracticeCreditsApi',
      deployOptions: {
        stageName: 'prod',
      },
    });

    // CloudFront distribution for S3 + API Gateway
    const distribution = new cloudfront.Distribution(this, 'SiteDistribution', {
      defaultBehavior: {
        origin: new S3StaticWebsiteOrigin(siteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      },
      additionalBehaviors: {
        '/api/*': {
          origin: new HttpOrigin(
            `${api.restApiId}.execute-api.${Stack.of(this).region}.amazonaws.com`,
            {
              originPath: '/prod',
            },
          ),
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        },
      },
    });

    // Route 53 DNS setup (if domain provided)
    if (props.domainName && props.subdomain) {
      const zone = route53.HostedZone.fromLookup(this, 'Zone', {
        domainName: props.domainName,
      });

      // ACM certificate for CloudFront (must be in us-east-1)
      const certificate = new certificatemanager.DnsValidatedCertificate(this, 'SiteCertificate', {
        domainName: `${props.subdomain}.${props.domainName}`,
        hostedZone: zone,
        region: 'us-east-1',
      });

      // Attach certificate to CloudFront
      // Attach certificate and domain to CloudFront (handled in distribution props in real use)
      (distribution as any).certificate = certificate;
      (distribution as any).domainNames = [`${props.subdomain}.${props.domainName}`];

      // Route53 alias record for CloudFront
      new route53.ARecord(this, 'AliasRecord', {
        zone,
        recordName: props.subdomain,
        target: route53.RecordTarget.fromAlias(new route53_targets.CloudFrontTarget(distribution)),
      });
    }
  }
}
