import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Keys } from '../../backend/services/dynamoKeys.js';
import {
  getEmployeeFromDb,
  listEmployeesFromDb,
  listOrganizationsFromDb,
  saveEmployeeToDb,
  saveOrganizationToDb
} from '../../backend/services/tenantRepository.js';

describe('Phase 6: DynamoDB Single-Table Keys & Repository', () => {
  it('builds deterministic PK/SK/GSI keys for all 6 logical entities', () => {
    assert.deepEqual(Keys.org('org_college_01'), {
      PK: 'ORG#org_college_01',
      SK: 'METADATA'
    });
    assert.deepEqual(Keys.orgGsi1('ACTIVE', 'org_college_01'), {
      GSI1PK: 'ENTITY#ORG',
      GSI1SK: 'ACTIVE#org_college_01'
    });
    assert.deepEqual(Keys.user('org_college_01', 'usr_01'), {
      PK: 'TENANT#org_college_01',
      SK: 'USER#usr_01'
    });
    assert.deepEqual(Keys.employee('org_college_01', 'emp_101'), {
      PK: 'TENANT#org_college_01',
      SK: 'EMP#emp_101'
    });
    assert.deepEqual(Keys.employeeGsi2('org_college_01', 'Computer Science', 'emp_101'), {
      GSI2PK: 'TENANT#org_college_01#DEPT#Computer Science',
      GSI2SK: 'EMP#emp_101'
    });
    assert.deepEqual(Keys.role('org_college_01', 'ORG_ADMIN'), {
      PK: 'TENANT#org_college_01',
      SK: 'ROLE#ORG_ADMIN'
    });
    assert.deepEqual(Keys.activityLog('org_college_01', '2026-12-11T10:00:00Z', 'log_01'), {
      PK: 'TENANT#org_college_01',
      SK: 'LOG#2026-12-11T10:00:00Z#log_01'
    });
    assert.deepEqual(Keys.file('org_college_01', 'file_01'), {
      PK: 'TENANT#org_college_01',
      SK: 'FILE#file_01'
    });
  });

  it('sends tenant-partitioned QueryCommand and GetCommand to DynamoDB DocumentClient', async () => {
    const sentCommands = [];
    const mockDocClient = {
      send: async (cmd) => {
        sentCommands.push(cmd);
        return { Items: [], Item: null };
      }
    };

    await listOrganizationsFromDb({ status: 'ACTIVE' }, mockDocClient);
    assert.equal(sentCommands[0].input.IndexName, 'GSI1');
    assert.equal(sentCommands[0].input.ExpressionAttributeValues[':pk'], 'ENTITY#ORG');
    assert.equal(sentCommands[0].input.ExpressionAttributeValues[':statusPrefix'], 'ACTIVE#');

    await listEmployeesFromDb('org_college_01', { department: 'ALL' }, mockDocClient);
    assert.equal(sentCommands[1].input.KeyConditionExpression, 'PK = :pk AND begins_with(SK, :empPrefix)');
    assert.equal(sentCommands[1].input.ExpressionAttributeValues[':pk'], 'TENANT#org_college_01');

    await listEmployeesFromDb('org_college_01', { department: 'Electronics' }, mockDocClient);
    assert.equal(sentCommands[2].input.IndexName, 'GSI2');
    assert.equal(
      sentCommands[2].input.ExpressionAttributeValues[':gsi2pk'],
      'TENANT#org_college_01#DEPT#Electronics'
    );

    await getEmployeeFromDb('org_hospital_02', 'emp_201', mockDocClient);
    assert.deepEqual(sentCommands[3].input.Key, {
      PK: 'TENANT#org_hospital_02',
      SK: 'EMP#emp_201'
    });
  });

  it('writes PutCommand items with single-table PK/SK and GSI attributes', async () => {
    const sentCommands = [];
    const mockDocClient = {
      send: async (cmd) => {
        sentCommands.push(cmd);
        return {};
      }
    };

    await saveOrganizationToDb(
      {
        tenantId: 'org_test_99',
        name: 'Test Org',
        type: 'College',
        status: 'ACTIVE'
      },
      mockDocClient
    );
    assert.equal(sentCommands[0].input.Item.PK, 'ORG#org_test_99');
    assert.equal(sentCommands[0].input.Item.SK, 'METADATA');
    assert.equal(sentCommands[0].input.Item.GSI1PK, 'ENTITY#ORG');
    assert.equal(sentCommands[0].input.Item.GSI1SK, 'ACTIVE#org_test_99');

    await saveEmployeeToDb(
      {
        recordId: 'emp_999',
        tenantId: 'org_test_99',
        name: 'Test User',
        department: 'Physics',
        status: 'ACTIVE'
      },
      mockDocClient
    );
    assert.equal(sentCommands[1].input.Item.PK, 'TENANT#org_test_99');
    assert.equal(sentCommands[1].input.Item.SK, 'EMP#emp_999');
    assert.equal(sentCommands[1].input.Item.GSI2PK, 'TENANT#org_test_99#DEPT#Physics');
  });
});
