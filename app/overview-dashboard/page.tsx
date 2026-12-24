import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import MetricsBentoGrid from '../components/MetricsBentoGrid';
import SalesAnalyticsSection from '../components/SalesAnalyticsSection';
import RecentOrdersTable from '../components/RecentOrdersTable';
import QuickActionsBar from '../components/QuickActionsBar';

export default function AdminOverviewPage() {
  return (
    <AdminLayout currentPath="/overview-dashboard">
      <div className="space-y-6 pb-8">
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#123d2b] via-[#1c5a3b] to-[#287447] px-5 py-6 text-white shadow-[0_18px_45px_rgba(18,61,43,0.14)] sm:px-7 sm:py-7">
          <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[34px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-28 right-32 h-56 w-56 rounded-full bg-[#b7d9a8]/10 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#d5ead8]">PJHERBAL CLINIC · SEGEREA</span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Business overview</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">Your store performance, sales activity and daily operations in one workspace.</p>
            </div>
            <div className="inline-flex items-center gap-2 self-start rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white/85 sm:self-auto">
              <span className="h-2 w-2 rounded-full bg-[#a7e0ad] shadow-[0_0_0_4px_rgba(167,224,173,0.12)]" />
              Dashboard overview
            </div>
          </div>
        </section>

        <QuickActionsBar />
        <MetricsBentoGrid />
        <SalesAnalyticsSection />
        <RecentOrdersTable />
      </div>
    </AdminLayout>
  );
}
