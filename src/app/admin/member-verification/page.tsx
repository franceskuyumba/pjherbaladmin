'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { createClient } from '@/lib/supabase/client';
import { CheckCircle2, Clock3, CreditCard, RefreshCw, ShieldCheck, Users, XCircle } from 'lucide-react';
import { toast } from 'sonner';

type PaymentRow = {
  id: string; order_id: string; user_id: string; transaction_reference: string;
  status: string; submitted_at: string; orders: { order_id: string; customer: string; total: number; payment_method: string; payment_status: string } | null;
};
type MemberRow = {
  id: string; eternal_id: string; status: string; submitted_at: string; auth_user_id: string;
  customers: { full_name: string; phone: string; email: string | null } | null;
};
type CommissionRow = {
  id: string; member_id: string; order_code: string; customer_name: string;
  customer_phone: string; order_subtotal: number; commission_amount: number;
  status: string; created_at: string; paid_at: string | null; payment_reference: string | null; eternal_memberships: { eternal_id: string } | null;
};

export default function MemberPaymentVerificationPage() {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<'payments' | 'members' | 'commissions'>('payments');
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [commissions, setCommissions] = useState<CommissionRow[]>([]);
  const [payoutReferences, setPayoutReferences] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const [paymentResult, memberResult, commissionResult] = await Promise.all([
      supabase.from('payment_submissions')
        .select('id, order_id, user_id, transaction_reference, status, submitted_at, orders(order_id, customer, total, payment_method, payment_status)')
        .order('submitted_at', { ascending: false }),
      supabase.from('eternal_memberships')
        .select('id, eternal_id, status, submitted_at, auth_user_id, customers(full_name, phone, email)')
        .order('submitted_at', { ascending: false }),
      supabase.from('member_referral_commissions')
        .select('id, member_id, order_code, customer_name, customer_phone, order_subtotal, commission_amount, status, created_at, paid_at, payment_reference, eternal_memberships(eternal_id)')
        .order('created_at', { ascending: false }),
    ]);
    if (paymentResult.error) toast.error('Could not load payment submissions', { description: paymentResult.error.message });
    else setPayments((paymentResult.data || []) as unknown as PaymentRow[]);
    if (memberResult.error) toast.error('Could not load Eternal applications', { description: memberResult.error.message });
    else setMembers((memberResult.data || []) as unknown as MemberRow[]);
    if (commissionResult.error) toast.error('Could not load member commissions', { description: commissionResult.error.message });
    else setCommissions((commissionResult.data || []) as unknown as CommissionRow[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void load(); }, [load]);

  const reviewPayment = async (row: PaymentRow, status: 'verified' | 'rejected') => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error('Admin session not found.'); return; }
    setBusyId(row.id);
    const { error } = await supabase.from('payment_submissions').update({
      status, verified_by: status === 'verified' ? user.id : null,
      verified_at: status === 'verified' ? new Date().toISOString() : null,
      admin_notes: notes[row.id]?.trim() || null,
    }).eq('id', row.id);
    setBusyId(null);
    if (error) { toast.error('Could not update payment', { description: error.message }); return; }
    toast.success(status === 'verified' ? 'Payment verified and order marked paid.' : 'Payment submission rejected.');
    await load();
  };

  const reviewMember = async (row: MemberRow, status: 'verified' | 'rejected') => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error('Admin session not found.'); return; }
    setBusyId(row.id);
    const { error } = await supabase.from('eternal_memberships').update({
      status, verified_by: status === 'verified' ? user.id : null,
      verified_at: status === 'verified' ? new Date().toISOString() : null,
    }).eq('id', row.id);
    setBusyId(null);
    if (error) { toast.error('Could not update membership', { description: error.message }); return; }
    toast.success(status === 'verified' ? 'Eternal membership verified.' : 'Eternal membership rejected.');
    await load();
  };

  const markCommissionPaid = async (row: CommissionRow) => {
    setBusyId(row.id);
    const { error } = await supabase.rpc('mark_member_commission_paid', {
      p_commission_id: row.id,
      p_payment_reference: payoutReferences[row.id]?.trim() || null,
      p_admin_note: notes[row.id]?.trim() || null,
    });
    setBusyId(null);
    if (error) { toast.error('Could not record member payout', { description: error.message }); return; }
    toast.success('Member commission marked as paid.');
    await load();
  };

  const pendingPayments = payments.filter(row => row.status === 'pending').length;
  const pendingMembers = members.filter(row => row.status === 'pending').length;
  const pendingCommissions = commissions.filter(row => row.status === 'pending').length;

  return (
    <AdminLayout currentPath="/admin/member-verification">
      <div className="space-y-6 pb-8">
        <section className="rounded-[26px] bg-gradient-to-br from-[#123d2b] via-[#1c5a3b] to-[#287447] p-5 text-white shadow-lg sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/70">PJ Herbal · Secure review</p>
              <h1 className="mt-2 text-2xl font-extrabold">Verification centre</h1>
              <p className="mt-1 text-sm text-white/75">Review customer payment references and Eternal membership IDs.</p>
            </div>
            <button onClick={() => void load()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold"><RefreshCw size={14}/> Refresh</button>
          </div>
        </section>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e7eee9] bg-white p-4"><div className="flex items-center gap-2 text-[#1b4d3e]"><CreditCard size={18}/><span className="text-xs font-bold">Pending payments</span></div><p className="mt-2 text-2xl font-extrabold text-[#173d2b]">{pendingPayments}</p></div>
          <div className="rounded-2xl border border-[#e7eee9] bg-white p-4"><div className="flex items-center gap-2 text-[#1b4d3e]"><Users size={18}/><span className="text-xs font-bold">Pending Eternal IDs</span></div><p className="mt-2 text-2xl font-extrabold text-[#173d2b]">{pendingMembers}</p></div>
          <div className="rounded-2xl border border-[#e7eee9] bg-white p-4"><div className="flex items-center gap-2 text-[#1b4d3e]"><CreditCard size={18}/><span className="text-xs font-bold">Member payouts awaiting action</span></div><p className="mt-2 text-2xl font-extrabold text-[#173d2b]">{pendingCommissions}</p></div>
        </div>
        <div className="flex gap-2 rounded-xl bg-[#edf4ef] p-1">
          <button onClick={() => setTab('payments')} className={`flex-1 rounded-lg px-3 py-2.5 text-xs font-bold ${tab === 'payments' ? 'bg-white text-[#1b4d3e] shadow-sm' : 'text-[#718278]'}`}>Payment references</button>
          <button onClick={() => setTab('members')} className={`flex-1 rounded-lg px-3 py-2.5 text-xs font-bold ${tab === 'members' ? 'bg-white text-[#1b4d3e] shadow-sm' : 'text-[#718278]'}`}>Eternal membership IDs</button>
          <button onClick={() => setTab('commissions')} className={`flex-1 rounded-lg px-3 py-2.5 text-xs font-bold ${tab === 'commissions' ? 'bg-white text-[#1b4d3e] shadow-sm' : 'text-[#718278]'}`}>Member commissions</button>
        </div>
        {loading ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#718278]">Loading verification records…</div> : tab === 'payments' ? (
          <div className="space-y-3">
            {payments.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#718278]">No payment submissions yet.</div> : payments.map(row => (
              <article key={row.id} className="rounded-2xl border border-[#e7eee9] bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="text-xs font-bold text-[#1b4d3e]">Order {row.orders?.order_id || row.order_id}</p><p className="mt-1 text-sm font-semibold text-[#233d2e]">{row.orders?.customer || 'Customer'}</p><p className="mt-1 text-xs text-[#718278]">Lipa Namba · 58822674 · PETRO PETRO BETWERI</p></div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase text-amber-800">{row.status}</span>
                </div>
                <div className="mt-3 grid gap-2 rounded-xl bg-[#f7faf7] p-3 sm:grid-cols-3">
                  <div><p className="text-[10px] text-[#91a198]">Transaction ID</p><p className="break-all text-sm font-extrabold text-[#173d2b]">{row.transaction_reference}</p></div>
                  <div><p className="text-[10px] text-[#91a198]">Order total</p><p className="text-sm font-bold text-[#173d2b]">TZS {(row.orders?.total || 0).toLocaleString()}</p></div>
                  <div><p className="text-[10px] text-[#91a198]">Submitted</p><p className="text-xs font-semibold text-[#385443]">{new Date(row.submitted_at).toLocaleString()}</p></div>
                </div>
                {row.status === 'pending' && <><textarea value={notes[row.id] || ''} onChange={event => setNotes(prev => ({ ...prev, [row.id]: event.target.value }))} placeholder="Optional review note" rows={2} className="mt-3 w-full rounded-xl border border-[#e1e9e3] p-3 text-xs outline-none focus:border-[#1b4d3e]"/><div className="mt-3 flex gap-2"><button disabled={busyId === row.id} onClick={() => void reviewPayment(row,'verified')} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1b4d3e] px-3 text-xs font-bold text-white disabled:opacity-50"><CheckCircle2 size={14}/> Verify payment</button><button disabled={busyId === row.id} onClick={() => void reviewPayment(row,'rejected')} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-700 disabled:opacity-50"><XCircle size={14}/> Reject</button></div></>}
              </article>
            ))}
          </div>
        ) : tab === 'members' ? (
          <div className="space-y-3">
            {members.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#718278]">No Eternal ID applications yet.</div> : members.map(row => (
              <article key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7eee9] bg-white p-4 sm:p-5">
                <div><p className="text-xs font-bold text-[#718278]">{row.customers?.full_name || 'Customer'} · {row.customers?.phone || ''}</p><p className="mt-1 text-xl font-extrabold tracking-wide text-[#1b4d3e]">{row.eternal_id}</p><p className="mt-1 text-[10px] text-[#91a198]">{row.customers?.email || ''} · {new Date(row.submitted_at).toLocaleDateString()}</p><p className="mt-1 text-[10px] font-bold uppercase text-amber-700">{row.status}</p></div>
                {row.status === 'pending' && <div className="flex gap-2"><button disabled={busyId === row.id} onClick={() => void reviewMember(row,'verified')} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#1b4d3e] px-3 text-xs font-bold text-white"><ShieldCheck size={14}/> Verify</button><button disabled={busyId === row.id} onClick={() => void reviewMember(row,'rejected')} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-700"><XCircle size={14}/> Reject</button></div>}
              </article>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {commissions.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#718278]">No referral commissions have been generated yet. Commissions appear after a referred order is marked as paid.</div>
            ) : commissions.map(row => (
              <article key={row.id} className="rounded-2xl border border-[#e7eee9] bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#1b4d3e]">Eternal ID: {row.eternal_memberships?.eternal_id || row.member_id}</p>
                    <p className="mt-1 text-sm font-semibold text-[#233d2e]">{row.customer_name} · Order {row.order_code}</p>
                    <p className="mt-1 text-[10px] text-[#718278]">{row.customer_phone} · {new Date(row.created_at).toLocaleString()}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${row.status === 'paid' ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-800'}`}>{row.status}</span>
                </div>
                <div className="mt-3 grid gap-2 rounded-xl bg-[#f7faf7] p-3 sm:grid-cols-2">
                  <div><p className="text-[10px] text-[#91a198]">Referred sale</p><p className="text-sm font-bold text-[#173d2b]">TZS {row.order_subtotal.toLocaleString()}</p></div>
                  <div><p className="text-[10px] text-[#91a198]">Member commission (3%)</p><p className="text-sm font-extrabold text-[#1b4d3e]">TZS {row.commission_amount.toLocaleString()}</p></div>
                </div>
                {row.status === 'pending' && (
                  <div className="mt-3 space-y-2">
                    <input value={payoutReferences[row.id] || ''} onChange={event => setPayoutReferences(previous => ({ ...previous, [row.id]: event.target.value }))} placeholder="Payment transaction/reference (optional)" className="w-full rounded-xl border border-[#e1e9e3] p-3 text-xs outline-none focus:border-[#1b4d3e]"/>
                    <textarea value={notes[row.id] || ''} onChange={event => setNotes(previous => ({ ...previous, [row.id]: event.target.value }))} placeholder="Optional admin payout note" rows={2} className="w-full rounded-xl border border-[#e1e9e3] p-3 text-xs outline-none focus:border-[#1b4d3e]"/>
                    <button disabled={busyId === row.id} onClick={() => void markCommissionPaid(row)} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#1b4d3e] px-3 text-xs font-bold text-white disabled:opacity-50"><CheckCircle2 size={14}/> {busyId === row.id ? 'Saving…' : 'Confirm commission paid'}</button>
                  </div>
                )}
                {row.status === 'paid' && <p className="mt-3 text-[10px] font-semibold text-green-700">Payout recorded {row.paid_at ? `on ${new Date(row.paid_at).toLocaleString()}` : 'by an administrator'}.{row.payment_reference ? ` Reference: ${row.payment_reference}` : ''}</p>}
              </article>
            ))}
          </div>
        )}
        <p className="text-[10px] leading-5 text-[#91a198]">Only authenticated administrators with the required database role can read or update these records. Member commission payments are recorded through an administrator-only database function.</p>
      </div>
    </AdminLayout>
  );
}
