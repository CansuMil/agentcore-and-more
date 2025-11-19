import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export class AgentcoreStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB table for agent data storage
    const agentTable = new dynamodb.Table(this, 'AgentTable', {
      tableName: 'agentcore-agents',
      partitionKey: { name: 'agentId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Lambda function for agent core logic
    const agentFunction = new lambda.Function(this, 'AgentFunction', {
      functionName: 'agentcore-handler',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        exports.handler = async (event) => {
          console.log('Event:', JSON.stringify(event, null, 2));
          return {
            statusCode: 200,
            body: JSON.stringify({
              message: 'Agentcore is running',
              timestamp: new Date().toISOString()
            }),
          };
        };
      `),
      environment: {
        TABLE_NAME: agentTable.tableName,
      },
    });

    // Grant Lambda permissions to access DynamoDB
    agentTable.grantReadWriteData(agentFunction);

    // API Gateway for REST API
    const api = new apigateway.RestApi(this, 'AgentcoreApi', {
      restApiName: 'Agentcore Service',
      description: 'API for Agentcore operations',
    });

    const agentIntegration = new apigateway.LambdaIntegration(agentFunction);
    api.root.addMethod('GET', agentIntegration);

    const agents = api.root.addResource('agents');
    agents.addMethod('GET', agentIntegration);
    agents.addMethod('POST', agentIntegration);

    // ========================================
    // Agentcore Gateway Infrastructure
    // ========================================

    // VPC for the gateway and targets
    const vpc = new ec2.Vpc(this, 'AgentcoreVpc', {
      vpcName: 'agentcore-vpc',
      maxAzs: 2,
      natGateways: 1,
      subnetConfiguration: [
        {
          cidrMask: 24,
          name: 'public',
          subnetType: ec2.SubnetType.PUBLIC,
        },
        {
          cidrMask: 24,
          name: 'private',
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
        },
      ],
    });

    // Application Load Balancer for Agentcore Gateway
    const agentcoreGateway = new elbv2.ApplicationLoadBalancer(this, 'AgentcoreGateway', {
      vpc,
      internetFacing: true,
      loadBalancerName: 'agentcore-gateway',
    });

    // Target Group 1: Primary Agent Services
    const primaryTargetGroup = new elbv2.ApplicationTargetGroup(this, 'PrimaryAgentTargets', {
      vpc,
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      targetGroupName: 'agentcore-primary-tg',
      healthCheck: {
        enabled: true,
        path: '/health',
        interval: cdk.Duration.seconds(30),
      },
    });

    // Target Group 2: Secondary Agent Services
    const secondaryTargetGroup = new elbv2.ApplicationTargetGroup(this, 'SecondaryAgentTargets', {
      vpc,
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      targetGroupName: 'agentcore-secondary-tg',
      healthCheck: {
        enabled: true,
        path: '/health',
        interval: cdk.Duration.seconds(30),
      },
    });

    // Target Group 3: Agent Processing Services
    const processingTargetGroup = new elbv2.ApplicationTargetGroup(this, 'ProcessingAgentTargets', {
      vpc,
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      targetGroupName: 'agentcore-processing-tg',
      healthCheck: {
        enabled: true,
        path: '/health',
        interval: cdk.Duration.seconds(30),
      },
    });

    // Gateway Listener
    const listener = agentcoreGateway.addListener('AgentcoreListener', {
      port: 80,
      open: true,
      defaultAction: elbv2.ListenerAction.fixedResponse(200, {
        contentType: 'application/json',
        messageBody: '{"message":"Agentcore Gateway is running"}',
      }),
    });

    // Add routing rules for different target groups
    listener.addTargetGroups('PrimaryTargets', {
      priority: 10,
      conditions: [
        elbv2.ListenerCondition.pathPatterns(['/api/primary/*']),
      ],
      targetGroups: [primaryTargetGroup],
    });

    listener.addTargetGroups('SecondaryTargets', {
      priority: 20,
      conditions: [
        elbv2.ListenerCondition.pathPatterns(['/api/secondary/*']),
      ],
      targetGroups: [secondaryTargetGroup],
    });

    listener.addTargetGroups('ProcessingTargets', {
      priority: 30,
      conditions: [
        elbv2.ListenerCondition.pathPatterns(['/api/processing/*']),
      ],
      targetGroups: [processingTargetGroup],
    });

    // Placeholder: ECS/Fargate services will be added here to register with target groups
    // Example:
    // const primaryService = new ecs.FargateService(this, 'PrimaryService', {...});
    // primaryTargetGroup.addTarget(primaryService);

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'Agentcore API URL',
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: agentTable.tableName,
      description: 'DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'GatewayUrl', {
      value: `http://${agentcoreGateway.loadBalancerDnsName}`,
      description: 'Agentcore Gateway URL',
    });

    new cdk.CfnOutput(this, 'VpcId', {
      value: vpc.vpcId,
      description: 'VPC ID for Agentcore',
    });

    new cdk.CfnOutput(this, 'PrimaryTargetGroupArn', {
      value: primaryTargetGroup.targetGroupArn,
      description: 'Primary Target Group ARN',
    });

    new cdk.CfnOutput(this, 'SecondaryTargetGroupArn', {
      value: secondaryTargetGroup.targetGroupArn,
      description: 'Secondary Target Group ARN',
    });

    new cdk.CfnOutput(this, 'ProcessingTargetGroupArn', {
      value: processingTargetGroup.targetGroupArn,
      description: 'Processing Target Group ARN',
    });
  }
}
