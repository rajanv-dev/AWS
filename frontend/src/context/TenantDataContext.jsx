import { createContext, useContext, useState } from 'react';
import {
  INITIAL_ACTIVITY_LOGS,
  INITIAL_EMPLOYEES,
  INITIAL_ORGANIZATIONS
} from '../services/mockData';

const TenantDataContext = createContext(null);

export function TenantDataProvider({ children }) {
  const [organizations, setOrganizations] = useState(INITIAL_ORGANIZATIONS);
  const [employees, setEmployees] = useState(INITIAL_EMPLOYEES);
  const [activityLogs, setActivityLogs] = useState(INITIAL_ACTIVITY_LOGS);

  const appendLog = ({ tenantId, tenantName, actor, role, action, resource, severity = 'INFO' }) => {
    const newLog = {
      recordId: `log_${Date.now()}`,
      tenantId,
      tenantName,
      actor,
      role,
      action,
      resource,
      severity,
      timestamp: new Date().toISOString()
    };
    setActivityLogs((prev) => [newLog, ...prev]);
  };

  const createOrganization = (orgInput, actor) => {
    const slug = orgInput.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 12);
    const tenantId = `org_${slug}_${Math.floor(10 + Math.random() * 90)}`;
    const newOrg = {
      ...orgInput,
      tenantId,
      status: 'ACTIVE',
      employeeCount: 1,
      storageUsedMb: 12,
      createdAt: new Date().toISOString()
    };
    setOrganizations((prev) => [newOrg, ...prev]);
    appendLog({
      tenantId: 'platform',
      tenantName: 'Platform',
      actor: actor.email,
      role: actor.role,
      action: 'ORG_CREATED',
      resource: `${newOrg.name} (${tenantId})`
    });
    return newOrg;
  };

  const updateOrganization = (tenantId, updates, actor) => {
    setOrganizations((prev) =>
      prev.map((org) => (org.tenantId === tenantId ? { ...org, ...updates } : org))
    );
    appendLog({
      tenantId: 'platform',
      tenantName: 'Platform',
      actor: actor.email,
      role: actor.role,
      action: 'ORG_UPDATED',
      resource: `${updates.name || tenantId}`
    });
  };

  const toggleOrganizationStatus = (tenantId, actor) => {
    let nextStatus = 'ACTIVE';
    let orgName = tenantId;
    setOrganizations((prev) =>
      prev.map((org) => {
        if (org.tenantId !== tenantId) return org;
        nextStatus = org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        orgName = org.name;
        return { ...org, status: nextStatus };
      })
    );
    appendLog({
      tenantId: 'platform',
      tenantName: 'Platform',
      actor: actor.email,
      role: actor.role,
      action: nextStatus === 'SUSPENDED' ? 'ORG_SUSPENDED' : 'ORG_ACTIVATED',
      resource: `${orgName} (${tenantId})`,
      severity: nextStatus === 'SUSPENDED' ? 'WARNING' : 'INFO'
    });
    return nextStatus;
  };

  const deleteOrganization = (tenantId, actor) => {
    const target = organizations.find((o) => o.tenantId === tenantId);
    setOrganizations((prev) => prev.filter((org) => org.tenantId !== tenantId));
    appendLog({
      tenantId: 'platform',
      tenantName: 'Platform',
      actor: actor.email,
      role: actor.role,
      action: 'ORG_DELETED',
      resource: `${target?.name || tenantId}`,
      severity: 'WARNING'
    });
  };

  const addEmployee = (empInput, actor) => {
    const newEmp = {
      ...empInput,
      recordId: `emp_${Date.now().toString().slice(-5)}`,
      tenantId: actor.tenantId,
      status: 'ACTIVE',
      joinedAt: new Date().toISOString().slice(0, 10)
    };
    setEmployees((prev) => [newEmp, ...prev]);
    appendLog({
      tenantId: actor.tenantId,
      tenantName: actor.tenantName,
      actor: actor.email,
      role: actor.role,
      action: 'EMPLOYEE_ADDED',
      resource: `${newEmp.name} (${newEmp.department})`
    });
    return newEmp;
  };

  const updateEmployee = (recordId, updates, actor) => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.recordId === recordId ? { ...emp, ...updates } : emp))
    );
    appendLog({
      tenantId: actor.tenantId,
      tenantName: actor.tenantName,
      actor: actor.email,
      role: actor.role,
      action: 'EMPLOYEE_UPDATED',
      resource: `${updates.name || recordId}`
    });
  };

  const deleteEmployee = (recordId, actor) => {
    const target = employees.find((e) => e.recordId === recordId);
    setEmployees((prev) => prev.filter((emp) => emp.recordId !== recordId));
    appendLog({
      tenantId: actor.tenantId,
      tenantName: actor.tenantName,
      actor: actor.email,
      role: actor.role,
      action: 'EMPLOYEE_DELETED',
      resource: `${target?.name || recordId}`,
      severity: 'WARNING'
    });
  };

  return (
    <TenantDataContext.Provider
      value={{
        organizations,
        employees,
        activityLogs,
        createOrganization,
        updateOrganization,
        toggleOrganizationStatus,
        deleteOrganization,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        appendLog
      }}
    >
      {children}
    </TenantDataContext.Provider>
  );
}

export function useTenantData() {
  const ctx = useContext(TenantDataContext);
  if (!ctx) throw new Error('useTenantData must be used within TenantDataProvider');
  return ctx;
}
