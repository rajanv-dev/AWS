import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

export const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || 'TenantCloudTable';

let cachedDocClient = null;

export function getDocClient() {
  if (cachedDocClient) return cachedDocClient;

  const config = {
    region: process.env.AWS_REGION || 'ap-south-1'
  };

  if (process.env.DYNAMODB_ENDPOINT) {
    config.endpoint = process.env.DYNAMODB_ENDPOINT;
  }

  const rawClient = new DynamoDBClient(config);
  cachedDocClient = DynamoDBDocumentClient.from(rawClient, {
    marshallOptions: {
      removeUndefinedValues: true
    }
  });

  return cachedDocClient;
}
