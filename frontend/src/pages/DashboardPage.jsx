import { useAuth } from '../context/AuthContext';
import SuperAdminDashboard from './dashboards/SuperAdminDashboard';
import OrgAdminDashboard from './dashboards/OrgAdminDashboard';
import EmployeeDashboard from './dashboards/EmployeeDashboard';

export default function DashboardPage() {
  const { user } = useAuth();

  if (user.role === 'SUPER_ADMIN') return <SuperAdminDashboard />;
  if (user.role === 'ORG_ADMIN') return <OrgAdminDashboard />;
  return <EmployeeDashboard />;
}
