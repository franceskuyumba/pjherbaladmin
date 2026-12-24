import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import LiveDashboardData from '../components/LiveDashboardData';

export default function AdminOverviewPage() {
  return (
    <AdminLayout currentPath="/overview-dashboard">
      <LiveDashboardData />
    </AdminLayout>
  );
}
