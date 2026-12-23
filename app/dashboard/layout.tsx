'use client';
import DashboardLayout from '@/frontend/modules/dashboard/DashboardLayout';
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
