'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity, AlertTriangle, ArrowRight,
  Boxes, RefreshCw, ShoppingBag, TrendingUp, Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

type OrderItem = { product_name: string; quantity: number };
type Order = {
  id: string;
  order_id: string;
  customer: string;
  total: number | null;
  payment_method: string | null;
  order_status: string;
  payment_status: string;
  created_at: string;
  order_items: OrderItem[] | null;
};
type Product = { id: string; stock_count: number | null; is_active: boolean };

const money = (value: number) => new Intl.NumberFormat('en-TZ', {
  style: 'currency', currency: 'TZS', maximumFractionDigits: 0,
}).format(value);

const dateLabel = (value: string) => new Date(value).toLocaleDateString('en-TZ', {
  day: '2-digit', month: 'short', year: 'numeric',
});

const paid = (order: Order) => order.payment_status === 'paid';

export default function LiveDashboardData() {
  const supabase = useMemo(() => createClient(), []);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [referralClickCount, setReferralClickCount] = useState<number | null>(null);
  const [referralOrderCount, setReferralOrderCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [ordersResult, productsResult, customersResult, referralClicksResult, referralOrdersResult] = await Promise.all([
      supabase.from('orders')
        .select('id, order_id, customer, total, payment_method, order_status, payment_status, created_at, order_items(product_name, quantity)')
        .order('created_at', { ascending: false })
        .limit(1000),
      supabase.from('products').select('id, stock_count, is_active'),
      supabase.from('customers').select('id', { count: 'exact', head: true }),
      supabase.from('referral_clicks').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('id', { count: 'exact', head: true }).not('referral_code', 'is', null),
    ]);

    const problems: string[] = [];
    if (ordersResult.error) problems.push('Orders: ' + ordersResult.error.message);
    if (productsResult.error) problems.push('Products: ' + productsResult.error.message);
    if (customersResult.error) problems.push('Customers: ' + customersResult.error.message);
    if (referralClicksResult.error) problems.push('Referral clicks: ' + referralClicksResult.error.message);
    if (referralOrdersResult.error) problems.push('Referral orders: ' + referralOrdersResult.error.message);

    if (!ordersResult.error) setOrders((ordersResult.data || []) as Order[]);
    if (!productsResult.error) setProducts((productsResult.data || []) as Product[]);
    if (!customersResult.error) setCustomerCount(customersResult.count ?? 0);
    if (!referralClicksResult.error) setReferralClickCount(referralClicksResult.count ?? 0);
    if (!referralOrdersResult.error) setReferralOrderCount(referralOrdersResult.count ?? 0);
    setError(problems.join(' • '));
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void load(); }, [load]);

  const stats = useMemo(() => {
    const paidOrders = orders.filter(paid);
    const revenue = paidOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const pending = orders.filter(order => ['Pending', 'Paid', 'Processing'].includes(order.order_status)).length;
    const lowStock = products.filter(product => product.is_active && Number(product.stock_count || 0) < 10).length;
    return {
      revenue,
      orders: orders.length,
      pending,
      lowStock,
      average: paidOrders.length ? revenue / paidOrders.length : 0,
    };
  }, [orders, products]);

  const monthly = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const amount = orders.filter(order => {
        const date = new Date(order.created_at);
        return paid(order) && date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
      }).reduce((sum, order) => sum + Number(order.total || 0), 0);
      return { label: month.toLocaleDateString('en', { month: 'short' }), amount };
    });
  }, [orders]);

  const maxMonthly = Math.max(...monthly.map(month => month.amount), 1);
  const cards = [
    { label: 'Paid revenue', value: money(stats.revenue), detail: 'From recorded paid orders', icon: TrendingUp, tone: 'green' },
    { label: 'Recorded orders', value: stats.orders.toLocaleString(), detail: 'All order statuses', icon: ShoppingBag, tone: 'blue' },
    { label: 'Awaiting completion', value: stats.pending.toLocaleString(), detail: 'Pending, paid or processing', icon: Activity, tone: 'amber' },
    { label: 'Active customers', value: customerCount === null ? '—' : customerCount.toLocaleString(), detail: 'Customer records in Supabase', icon: Users, tone: 'violet' },
    { label: 'Low stock products', value: stats.lowStock.toLocaleString(), detail: 'Fewer than 10 units in stock', icon: Boxes, tone: 'rose' },
    { label: 'Referral clicks', value: referralClickCount === null ? '—' : referralClickCount.toLocaleString(), detail: 'Recorded verified member link visits', icon: Activity, tone: 'blue' },
    { label: 'Referral orders', value: referralOrderCount === null ? '—' : referralOrderCount.toLocaleString(), detail: 'Orders carrying referral attribution', icon: TrendingUp, tone: 'green' },
  ];

  return (
    <div className="space-y-6 pb-8">
      <section className="pj-motion-enter pj-motion-glow relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#123d2b] via-[#1c5a3b] to-[#287447] px-5 py-6 text-white shadow-[0_18px_45px_rgba(18,61,43,0.14)] sm:px-7 sm:py-7">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[34px] border-white/5" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#d5ead8]">PJHERBAL CLINIC · SEGEREA</span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Business overview</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">Live business activity from your connected store records.</p>
          </div>
          <button onClick={() => void load()} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60 sm:self-auto">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh data
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div><p className="font-semibold">Some live data could not be loaded.</p><p className="mt-1 break-words text-xs">{error}</p></div>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {cards.map(({ label, value, detail, icon: Icon, tone }, index) => (
          <article key={label} className="pj-motion-enter pj-motion-card group rounded-2xl border border-[#e7eee9] bg-white p-4 shadow-[0_5px_22px_rgba(20,65,45,0.045)] sm:p-5" style={{ animationDelay: `${index * 90}ms` }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#718278]">{label}</p>
                <p className="mt-2 break-words text-xl font-extrabold tracking-tight text-[#173d2b] sm:text-2xl">{loading ? '…' : value}</p>
              </div>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone === 'green' ? 'bg-emerald-50 text-emerald-700' : tone === 'blue' ? 'bg-blue-50 text-blue-700' : tone === 'amber' ? 'bg-amber-50 text-amber-700' : tone === 'violet' ? 'bg-violet-50 text-violet-700' : 'bg-rose-50 text-rose-700'}`}>
                <Icon size={19} />
              </span>
            </div>
            <p className="mt-3 text-[11px] text-[#91a198]">{detail}</p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="pj-motion-enter pj-motion-delay-2 pj-motion-card rounded-2xl border border-[#e7eee9] bg-white p-4 shadow-[0_5px_22px_rgba(20,65,45,0.04)] sm:p-5 xl:col-span-3">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div><h2 className="text-sm font-bold text-[#1b4330] sm:text-base">Paid revenue trend</h2><p className="mt-1 text-xs text-[#8a9b91]">Last six calendar months · TZS</p></div>
            <span className="rounded-lg bg-[#f0f7f4] px-2.5 py-1.5 text-[10px] font-bold text-[#27613e]">Live records</span>
          </div>
          {loading ? <div className="h-48 animate-pulse rounded-xl bg-slate-100" /> : orders.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center"><Activity size={28} className="mb-2 text-slate-300" /><p className="text-sm font-semibold text-slate-600">No order data yet</p><p className="mt-1 text-xs text-slate-400">The chart will appear when real orders are recorded.</p></div>
          ) : (
            <div className="flex h-48 items-end gap-3 border-b border-slate-100 px-1">
              {monthly.map(month => (
                <div key={month.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[9px] font-semibold text-slate-500">{month.amount ? (month.amount >= 1000000 ? (month.amount / 1000000).toFixed(1) + 'm' : Math.round(month.amount / 1000) + 'k') : '—'}</span>
                  <div className="flex h-[72%] w-full items-end overflow-hidden rounded-t-lg bg-[#f0f7f4]">
                    <div className="w-full rounded-t-lg bg-gradient-to-t from-[#1b4d3e] to-[#5a9b70] transition-all" style={{ height: `${month.amount ? Math.max(5, month.amount / maxMonthly * 100) : 0}%` }} />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500">{month.label}</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-[10px] text-slate-400">Revenue includes only orders with payment_status = paid. Unpaid and cancelled orders are excluded.</p>
        </div>

        <div className="pj-motion-enter pj-motion-delay-3 pj-motion-card rounded-2xl border border-[#e7eee9] bg-white p-4 shadow-[0_5px_22px_rgba(20,65,45,0.04)] sm:p-5 xl:col-span-2">
          <h2 className="text-sm font-bold text-[#1b4330] sm:text-base">Store health</h2>
          <p className="mt-1 text-xs text-[#8a9b91]">Current operational indicators</p>
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold text-slate-700">Average paid order</p><p className="mt-1 text-[10px] text-slate-400">Across paid/completed orders</p></div><p className="text-sm font-extrabold text-[#1b4d3e]">{loading ? '…' : money(stats.average)}</p></div>
            <div className="h-px bg-slate-100" />
            <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold text-slate-700">Active products</p><p className="mt-1 text-[10px] text-slate-400">Available in the catalogue</p></div><p className="text-sm font-extrabold text-[#1b4d3e]">{loading ? '…' : products.filter(product => product.is_active).length}</p></div>
            <div className="h-px bg-slate-100" />
            <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold text-slate-700">Out of stock</p><p className="mt-1 text-[10px] text-slate-400">Active products with zero units</p></div><p className="text-sm font-extrabold text-rose-600">{loading ? '…' : products.filter(product => product.is_active && Number(product.stock_count || 0) === 0).length}</p></div>
            <Link href="/admin/products" className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#1b4d3e] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#286348]">Manage products <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      <section className="pj-motion-enter pj-motion-delay-3 overflow-hidden rounded-2xl border border-[#e7eee9] bg-white shadow-[0_5px_22px_rgba(20,65,45,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf2ee] px-4 py-4 sm:px-5">
          <div><h2 className="text-sm font-bold text-[#1b4330] sm:text-base">Recent orders</h2><p className="mt-1 text-xs text-[#8a9b91]">Latest 1,000 orders stored in your database</p></div>
          <Link href="/orders-management" className="inline-flex items-center gap-1 text-xs font-bold text-[#1b4d3e] hover:underline">View all orders <ArrowRight size={13} /></Link>
        </div>
        {loading ? <div className="space-y-3 p-5">{[1, 2, 3].map(item => <div key={item} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}</div> : orders.length === 0 ? (
          <div className="px-5 py-12 text-center"><ShoppingBag size={30} className="mx-auto mb-2 text-slate-300" /><p className="text-sm font-semibold text-slate-600">No orders have been recorded</p><p className="mt-1 text-xs text-slate-400">New customer orders will appear here.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-[#f7faf7] text-[10px] uppercase tracking-wide text-[#829188]"><tr><th className="px-4 py-3 font-bold">Order</th><th className="px-4 py-3 font-bold">Customer</th><th className="px-4 py-3 font-bold">Items</th><th className="px-4 py-3 text-right font-bold">Total</th><th className="px-4 py-3 font-bold">Status</th><th className="px-4 py-3 font-bold">Date</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {orders.slice(0, 8).map(order => (
                  <tr key={order.id} className="transition hover:bg-[#f8fbf8]">
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-[#1b4d3e]">#{order.order_id}</td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{order.customer || 'Customer'}</td>
                    <td className="max-w-[220px] px-4 py-3 text-slate-500">{(order.order_items || []).map(item => `${item.product_name} ×${item.quantity}`).join(', ') || 'Items not available'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-800">{money(Number(order.total || 0))}</td>
                    <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${order.order_status === 'Delivered' || order.order_status === 'Paid' ? 'bg-emerald-50 text-emerald-700' : order.order_status === 'Cancelled' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{order.order_status}</span></td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{dateLabel(order.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
