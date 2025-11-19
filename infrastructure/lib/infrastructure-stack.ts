import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';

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

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'Agentcore API URL',
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: agentTable.tableName,
      description: 'DynamoDB Table Name',
    });
  }
}
