'use client';

import React, { useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { createClient } from '@/lib/supabase/client';
import { FileText, ReceiptText, Search, RefreshCw, Printer, MessageCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

type BillingOrder = {
  id: string;
  order_id: string;
  customer: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  district?: string | null;
  region?: string | null;
  subtotal?: number | null;
  delivery_fee?: number | null;
  total: number;
  payment_method?: string | null;
  payment_status?: string | null;
  order_status?: string | null;
  payment_ref?: string | null;
  created_at: string;
  notes?: string | null;
};

const money = (value: number | null | undefined) =>
  `TZS ${Number(value || 0).toLocaleString('en-TZ')}`;

const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char] as string));

export default function AdminBillingPage() {
  const supabase = createClient();
  const [orders, setOrders] = useState<BillingOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);
      if (error) throw error;
      setOrders((data || []) as BillingOrder[]);
    } catch (error: any) {
      toast.error('Could not load customer orders', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadOrders(); }, []);

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter(order =>
      [order.order_id, order.customer, order.phone, order.email]
        .some(value => String(value || '').toLowerCase().includes(term))
    );
  }, [orders, search]);

  const printDocument = (order: BillingOrder, kind: 'INVOICE' | 'RECEIPT') => {
    if (kind === 'RECEIPT' && order.payment_status !== 'paid') {
      toast.error('A receipt can only be issued after payment is confirmed.');
      return;
    }
    const number = `${kind === 'INVOICE' ? 'INV' : 'RCT'}-${order.order_id}`;
    const date = new Date(order.created_at).toLocaleString('en-GB');
    const address = [order.address, order.district, order.region].filter(Boolean).join(', ');
    const rows = [
      ['Subtotal', money(order.subtotal)],
      ['Delivery', money(order.delivery_fee)],
      ['Total', money(order.total)],
    ].map(([label, value]) => `<tr><td>${label}</td><td class="amount">${value}</td></tr>`).join('');
    const title = kind === 'INVOICE' ? 'CUSTOMER INVOICE' : 'OFFICIAL PAYMENT RECEIPT';
    const paymentLine = kind === 'RECEIPT'
      ? '<div class="paid">PAYMENT RECEIVED · PAID</div>'
      : `<p><strong>Payment status:</strong> ${escapeHtml(order.payment_status || 'pending').toUpperCase()}</p>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${number}</title>
      <style>
        body{font:14px Arial,sans-serif;color:#26332d;margin:0;padding:36px;background:#fff}
        .sheet{max-width:760px;margin:auto}.brand{color:#174b37;font-size:24px;font-weight:800}
        .muted{color:#64736b}.top{display:flex;justify-content:space-between;gap:24px;border-bottom:3px solid #174b37;padding-bottom:20px}
        h1{font-size:20px;margin:28px 0 6px;color:#174b37}.grid{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:24px 0}
        table{width:100%;border-collapse:collapse;margin-top:28px}td{padding:12px;border-bottom:1px solid #e5ebe7}
        .amount{text-align:right;font-weight:700}.total td{font-size:18px;font-weight:800;background:#f0f6f2}
        .paid{margin-top:18px;padding:12px;background:#eaf7ee;color:#17633b;font-weight:800;border:1px solid #b8dfc4}
        .foot{margin-top:42px;padding-top:16px;border-top:1px solid #dce5df;text-align:center;color:#64736b;font-size:12px}
        @media print{body{padding:0}.sheet{max-width:none}}
      </style></head><body><main class="sheet">
      <header class="top"><div><div class="brand">PJHERBAL CLINIC</div><div class="muted">Segerea Branch · Tanzania</div><div class="muted">www.pjherbalclinic.online</div></div>
      <div style="text-align:right"><strong>${title}</strong><div>${number}</div><div class="muted">${escapeHtml(date)}</div></div></header>
      <h1>${title}</h1><section class="grid"><div><strong>Bill to</strong><p>${escapeHtml(order.customer)}<br>${escapeHtml(order.phone)}<br>${escapeHtml(order.email || '')}<br>${escapeHtml(address)}</p></div>
      <div><strong>Order details</strong><p>Order: ${escapeHtml(order.order_id)}<br>Payment: ${escapeHtml(order.payment_method || 'Not specified')}<br>Reference: ${escapeHtml(order.payment_ref || '—')}</p></div></section>
      ${paymentLine}<table><tbody>${rows}<tr class="total"><td>AMOUNT ${kind === 'RECEIPT' ? 'RECEIVED' : 'DUE'}</td><td class="amount">${money(order.total)}</td></tr></tbody></table>
      <div class="foot">Thank you for choosing PJHERBAL CLINIC.<br>For assistance, visit www.pjherbalclinic.online</div>
      </main><script>window.onload=()=>window.print()</script></body></html>`;
    const win = window.open('', '_blank', 'noopener,noreferrer');
    if (!win) { toast.error('Allow pop-ups to print or save this document as PDF.'); return; }
    win.document.write(html);
    win.document.close();
  };

  const shareWhatsApp = (order: BillingOrder, kind: 'invoice' | 'receipt') => {
    const text = kind === 'receipt'
      ? `Hello ${order.customer}, PJHERBAL CLINIC confirms receipt of ${money(order.total)} for order ${order.order_id}. Thank you. https://www.pjherbalclinic.online`
      : `Hello ${order.customer}, your PJHERBAL CLINIC invoice for order ${order.order_id} is ${money(order.total)}. Please contact us if you need assistance. https://www.pjherbalclinic.online`;
    const phone = String(order.phone || '').replace(/[^0-9]/g, '');
    if (!phone) { toast.error('This customer has no phone number.'); return; }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <AdminLayout currentPath="/admin/billing">
      <div className="space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">Invoices & Receipts</h1>
            <p className="mt-1 text-sm text-muted-foreground">Create printable customer invoices and payment receipts from existing orders.</p>
          </div>
          <button onClick={loadOrders} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:bg-muted">
            <RefreshCw size={15}/> Refresh orders
          </button>
        </header>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Orders available</p><p className="mt-1 text-2xl font-extrabold">{orders.length}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Paid orders</p><p className="mt-1 text-2xl font-extrabold text-emerald-700">{orders.filter(o => o.payment_status === 'paid').length}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Awaiting payment</p><p className="mt-1 text-2xl font-extrabold text-amber-700">{orders.filter(o => o.payment_status !== 'paid').length}</p></div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="font-bold">Customer orders</h2><p className="text-xs text-muted-foreground">Select an order to print an invoice or, after payment confirmation, a receipt.</p></div>
            <div className="relative w-full sm:max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search order, customer or phone" className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-emerald-600/20"/></div>
          </div>
          {loading ? <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"><Loader2 className="animate-spin" size={18}/> Loading orders…</div> :
            filteredOrders.length === 0 ? <div className="p-12 text-center text-sm text-muted-foreground">No matching customer orders.</div> :
            <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground"><tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Date</th><th className="p-3">Amount</th><th className="p-3">Payment</th><th className="p-3">Documents</th></tr></thead>
              <tbody>{filteredOrders.map(order => <tr key={order.id} className="border-t border-border hover:bg-muted/30">
                <td className="p-3 font-mono font-bold">{order.order_id}</td><td className="p-3"><div className="font-semibold">{order.customer}</div><div className="text-xs text-muted-foreground">{order.phone}</div></td>
                <td className="p-3 text-xs">{new Date(order.created_at).toLocaleDateString('en-GB')}</td><td className="p-3 font-bold">{money(order.total)}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${order.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{String(order.payment_status || 'pending').toUpperCase()}</span></td>
                <td className="p-3"><div className="flex flex-wrap gap-2">
                  <button onClick={() => printDocument(order, 'INVOICE')} className="inline-flex items-center gap-1 rounded-lg bg-[#174b37] px-3 py-2 text-xs font-bold text-white hover:bg-[#103b2b]"><FileText size={13}/> Invoice</button>
                  <button disabled={order.payment_status !== 'paid'} onClick={() => printDocument(order, 'RECEIPT')} title={order.payment_status !== 'paid' ? 'Confirm payment before issuing a receipt' : 'Print receipt'} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"><ReceiptText size={13}/> Receipt</button>
                  <button onClick={() => shareWhatsApp(order, order.payment_status === 'paid' ? 'receipt' : 'invoice')} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-bold hover:bg-muted"><MessageCircle size={13}/> WhatsApp</button>
                </div></td>
              </tr>)}</tbody>
            </table></div>}
        </section>
        <p className="text-xs text-muted-foreground">Use the browser print window to print or save a PDF. Receipts are enabled only for orders marked as paid. WhatsApp opens a prepared customer message; attach the saved PDF manually if you want to send the document itself.</p>
      </div>
    </AdminLayout>
  );
}
