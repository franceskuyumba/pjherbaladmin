'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Package, LogOut, ShoppingBag, Phone, MessageCircle, ArrowRight, Loader2, Leaf, Heart, Download, RotateCcw, Copy, Check, Gift, X, Link2, Save } from 'lucide-react';
import AppLogo from '@/components/ui/AppLogo';
import MobileBottomNav from '@/components/MobileBottomNav';
import WhatsAppContactButton from '@/components/WhatsAppContactButton';
import { toast } from 'sonner';


interface Order {
  id: string;
  order_id: string;
  total: number;
  order_status: string;
  created_at: string;
  payment_method: string;
  payment_status: string;
  items?: OrderItem[];
}

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

interface WishlistProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  image_url: string;
  stock_count: number;
}

interface ReferralCommission {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  order_subtotal: number;
  commission_amount: number;
  status: string;
  created_at: string;
  paid_at: string | null;
  payment_reference: string | null;
}

const STATUS_COLORS: Record<string, string> = {
  Pending: 'bg-amber-100 text-amber-700',
  Paid: 'bg-blue-100 text-blue-700',
  Processing: 'bg-orange-100 text-orange-700',
  Dispatched: 'bg-purple-100 text-purple-700',
  Delivered: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-700',
};

type ActiveTab = 'orders' | 'wishlist' | 'referral' | 'profile';

export default function CustomerDashboardPage() {
  const { user, signOut, loading: authLoading } = useAuth();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('orders');
  const [wishlistProducts, setWishlistProducts] = useState<WishlistProduct[]>([]);
  const [loadingWishlist, setLoadingWishlist] = useState(false);
  const [referralCopied, setReferralCopied] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [socialLinks, setSocialLinks] = useState({ tiktok_url: '', facebook_url: '', instagram_url: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState('');
  const [eternalMembership, setEternalMembership] = useState<{ id: string; eternal_id: string; status: string } | null>(null);
  const [referralCommissions, setReferralCommissions] = useState<ReferralCommission[]>([]);
  const [paymentReferences, setPaymentReferences] = useState<Record<string, string>>({});
  const [paymentStatuses, setPaymentStatuses] = useState<Record<string, string>>({});
  const [savingPaymentFor, setSavingPaymentFor] = useState<string | null>(null);
  const [referralClicks, setReferralClicks] = useState(0);
  const [referralConversions, setReferralConversions] = useState(0);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    const fetchOrders = async () => {
      const { data } = await supabase
        .from('orders')
        .select('id, order_id, total, order_status, created_at, payment_method, payment_status')
        .eq('email', user.email)
        .order('created_at', { ascending: false })
        .limit(10);
      setOrders(data || []);
      const { data: submissions } = await supabase.from('payment_submissions')
        .select('order_id, status').eq('user_id', user.id);
      const statuses: Record<string, string> = {};
      (submissions || []).forEach((submission: any) => { statuses[submission.order_id] = submission.status; });
      setPaymentStatuses(statuses);
      setLoadingOrders(false);
    };
    fetchOrders();
  }, [user, supabase]);

  useEffect(() => {
    if (activeTab !== 'wishlist' || !user) return;
    const loadWishlist = async () => {
      setLoadingWishlist(true);
      try {
        const slugs: string[] = JSON.parse(localStorage.getItem('pjherbal_wishlist') || '[]');
        if (slugs.length === 0) { setWishlistProducts([]); setLoadingWishlist(false); return; }
        const { data } = await supabase
          .from('products')
          .select('id, name, slug, price, image_url, stock_count')
          .in('slug', slugs)
          .eq('is_active', true);
        setWishlistProducts(data || []);
      } catch {}
      setLoadingWishlist(false);
    };
    loadWishlist();
  }, [activeTab, user, supabase]);

  useEffect(() => {
    if (!user) return;
    const loadProfile = async () => {
      const { data: customer, error: customerError } = await supabase
        .from('customers').select('id, referral_code')
        .eq('auth_user_id', user.id).maybeSingle();
      if (customerError) {
        toast.error('Could not load customer profile', { description: customerError.message });
        return;
      }
      if (!customer) return;
      setCustomerId(customer.id);
      setReferralCode(customer.referral_code || '');
      if (customer.referral_code) {
        const [clickResult, conversionResult] = await Promise.all([
          supabase.from('referral_clicks').select('id', { count: 'exact', head: true }).eq('referral_code', customer.referral_code),
          supabase.from('referral_clicks').select('id', { count: 'exact', head: true }).eq('referral_code', customer.referral_code).eq('converted', true),
        ]);
        if (!clickResult.error) setReferralClicks(clickResult.count || 0);
        if (!conversionResult.error) setReferralConversions(conversionResult.count || 0);
      }
      const [socialResult, eternalResult] = await Promise.all([
        supabase.from('customer_social_profiles').select('tiktok_url, facebook_url, instagram_url')
          .eq('auth_user_id', user.id).maybeSingle(),
        supabase.from('eternal_memberships').select('id, eternal_id, status')
          .eq('auth_user_id', user.id).maybeSingle(),
      ]);
      if (!socialResult.error && socialResult.data) setSocialLinks({
        tiktok_url: socialResult.data.tiktok_url || '',
        facebook_url: socialResult.data.facebook_url || '',
        instagram_url: socialResult.data.instagram_url || '',
      });
      if (!eternalResult.error && eternalResult.data) {
        setEternalMembership(eternalResult.data);
        if (eternalResult.data.status === 'verified') {
          setReferralCode(eternalResult.data.eternal_id);
          const [clickResult, conversionResult, commissionResult] = await Promise.all([
            supabase.from('referral_clicks').select('id', { count: 'exact', head: true }).eq('referral_code', eternalResult.data.eternal_id),
            supabase.from('referral_clicks').select('id', { count: 'exact', head: true }).eq('referral_code', eternalResult.data.eternal_id).eq('converted', true),
            supabase.from('member_referral_commissions')
              .select('id, order_code, customer_name, customer_phone, order_subtotal, commission_amount, status, created_at, paid_at, payment_reference')
              .eq('member_id', eternalResult.data.id)
              .order('created_at', { ascending: false })
              .limit(50),
          ]);
          if (!clickResult.error) setReferralClicks(clickResult.count || 0);
          if (!conversionResult.error) setReferralConversions(conversionResult.count || 0);
          if (!commissionResult.error) setReferralCommissions((commissionResult.data || []) as ReferralCommission[]);
          else toast.error('Could not load referral earnings', { description: commissionResult.error.message });
        }
      }
    };
    void loadProfile();
  }, [user, supabase]);

  const saveSocialLinks = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    if (!customerId) {
      setSavingProfile(false);
      toast.error('Customer profile is not ready yet. Please sign out and sign in again.');
      return;
    }
    const { error } = await supabase.from('customer_social_profiles').upsert({
      customer_id: customerId,
      auth_user_id: user.id,
      ...socialLinks,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'auth_user_id' });
    setSavingProfile(false);
    if (error) {
      toast.error('Could not save social media links', { description: error.message });
      return;
    }
    toast.success('Social media links saved');
  };

  const submitPaymentReference = async (orderId: string) => {
    if (!user) return;
    const reference = (paymentReferences[orderId] || '').trim();
    if (reference.length < 4) {
      toast.error('Enter a valid transaction ID.');
      return;
    }
    setSavingPaymentFor(orderId);
    const { error } = await supabase.from('payment_submissions').insert({
      order_id: orderId,
      user_id: user.id,
      transaction_reference: reference,
    });
    setSavingPaymentFor(null);
    if (error) {
      toast.error(error.code === '23505' ? 'This transaction ID has already been submitted.' : 'Could not submit transaction ID', { description: error.message });
      return;
    }
    setPaymentStatuses(previous => ({ ...previous, [orderId]: 'pending' }));
    toast.success('Transaction ID submitted. Awaiting administrator verification.');
  };

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  const handleReorder = async (order: Order) => {
    setReorderingId(order.id);
    try {
      // Fetch order items
      const { data: items } = await supabase
        .from('order_items')
        .select('id, product_name, quantity, unit_price, product_id')
        .eq('order_id', order.id);

      if (items && items.length > 0) {
        const cart = JSON.parse(localStorage.getItem('pjherbal_cart') || '[]');
        items.forEach((item: any) => {
          const existing = cart.findIndex((c: any) => c.id === item.product_id);
          if (existing >= 0) {
            cart[existing].quantity = (cart[existing].quantity || 1) + item.quantity;
          } else {
            cart.push({
              id: item.product_id,
              name: item.product_name,
              price: item.unit_price,
              quantity: item.quantity,
              slug: item.product_id,
              imageUrl: '',
              category: '',
            });
          }
        });
        localStorage.setItem('pjherbal_cart', JSON.stringify(cart));
        router.push('/cart');
      } else {
        router.push('/shop');
      }
    } catch {
      router.push('/shop');
    }
    setReorderingId(null);
  };

  const handleDownloadInvoice = async (order: Order) => {
    setDownloadingId(order.id);
    try {
      const { data: items } = await supabase
        .from('order_items')
        .select('product_name, quantity, unit_price')
        .eq('order_id', order.id);

      const orderDate = new Date(order.created_at).toLocaleDateString('en-TZ', {
        day: 'numeric', month: 'long', year: 'numeric'
      });

      const rows = (items || []).map((item: any) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;">${item.product_name}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:center;">${item.quantity}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;">TZS ${Number(item.unit_price).toLocaleString()}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;">TZS ${(item.quantity * item.unit_price).toLocaleString()}</td>
        </tr>`
      ).join('');

      const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Invoice ${order.order_id}</title>
      <style>body{font-family:Arial,sans-serif;color:#222;margin:0;padding:24px;}
      .header{background:linear-gradient(135deg,#1b4d3e,#4e9f3d);color:white;padding:24px;border-radius:12px;margin-bottom:24px;}
      .header h1{margin:0;font-size:22px;} .header p{margin:4px 0;font-size:12px;opacity:.8;}
      .meta{display:flex;justify-content:space-between;margin-bottom:20px;font-size:13px;}
      .meta div{background:#f9f8f6;padding:12px 16px;border-radius:8px;flex:1;margin:0 4px;}
      .meta div:first-child{margin-left:0;} .meta div:last-child{margin-right:0;}
      .meta label{font-size:10px;color:#888;text-transform:uppercase;letter-spacing:.5px;}
      .meta p{margin:2px 0;font-weight:bold;}
      table{width:100%;border-collapse:collapse;font-size:13px;}
      thead{background:#1b4d3e;color:white;}
      thead th{padding:10px 12px;text-align:left;font-weight:600;}
      thead th:nth-child(2){text-align:center;} thead th:nth-child(3),thead th:nth-child(4){text-align:right;}
      .total-row{background:#f0f7f4;font-weight:bold;}
      .total-row td{padding:10px 12px;}
      .footer{margin-top:24px;text-align:center;font-size:11px;color:#888;}
      </style></head><body>
      <div class="header"><h1>PJHERBAL CLINIC</h1><p>Segerea Branch, Dar es Salaam, Tanzania</p><p>Tel: 0765 754 024 | 0763 963 644</p></div>
      <div class="meta">
        <div><label>Invoice No</label><p>${order.order_id}</p></div>
        <div><label>Date</label><p>${orderDate}</p></div>
        <div><label>Status</label><p>${order.order_status}</p></div>
        <div><label>Payment</label><p>${order.payment_method || 'N/A'}</p></div>
      </div>
      <table><thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr class="total-row"><td colspan="3" style="text-align:right;padding:10px 12px;">TOTAL</td><td style="text-align:right;padding:10px 12px;">TZS ${order.total.toLocaleString()}</td></tr></tfoot>
      </table>
      <div class="footer"><p>Thank you for choosing PJHERBAL CLINIC. For support: wa.me/255763963644</p></div>
      </body></html>`;

      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Invoice-${order.order_id}.html`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
    setDownloadingId(null);
  };

  const removeFromWishlist = (slug: string) => {
    try {
      const wishlist: string[] = JSON.parse(localStorage.getItem('pjherbal_wishlist') || '[]');
      const updated = wishlist.filter(s => s !== slug);
      localStorage.setItem('pjherbal_wishlist', JSON.stringify(updated));
      setWishlistProducts(prev => prev.filter(p => p.slug !== slug));
    } catch {}
  };

  const addWishlistToCart = (product: WishlistProduct) => {
    try {
      const cart = JSON.parse(localStorage.getItem('pjherbal_cart') || '[]');
      const existing = cart.findIndex((i: any) => i.id === product.id);
      if (existing >= 0) {
        cart[existing].quantity = (cart[existing].quantity || 1) + 1;
      } else {
        cart.push({ id: product.id, name: product.name, price: product.price, quantity: 1, slug: product.slug, imageUrl: product.image_url, category: '' });
      }
      localStorage.setItem('pjherbal_cart', JSON.stringify(cart));
      router.push('/cart');
    } catch {}
  };

  const referralLink = user && referralCode && eternalMembership?.status === 'verified' ? `${process.env.NEXT_PUBLIC_SITE_URL || 'https://www.pjherbalclinic.online'}/?ref=${encodeURIComponent(referralCode)}` : '';

  const copyReferralFor = (platform: 'facebook' | 'instagram' | 'tiktok') => {
    if (!referralLink) return;
    const url = `${referralLink}&source=${platform}`;
    navigator.clipboard.writeText(url).then(() => toast.success(`${platform} tracking link copied`));
  };

  const copyReferral = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink).then(() => {
      setReferralCopied(true);
      setTimeout(() => setReferralCopied(false), 2500);
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f9f8f6] flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-[#1b4d3e]" />
      </div>
    );
  }

  if (!user) return null;

  const userEmail = user.email || '';
  const userName = user.user_metadata?.full_name || userEmail.split('@')[0];
  const initials = userName.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-[#f9f8f6]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#e8e4dc] shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/"><AppLogo size={30} /></Link>
          <h1 className="text-sm font-bold text-[#222]">My Account</h1>
          <button onClick={handleSignOut} className="flex items-center gap-1.5 text-xs text-[#888] hover:text-red-600 transition-colors">
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Personalized welcome card */}
        <section className="pj-motion-enter pj-motion-glow relative isolate overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-[#103b2d] via-[#1b4d3e] to-[#4e9f3d] p-5 text-white shadow-[0_20px_55px_rgba(27,77,62,.2)] sm:p-7">
          <div className="pj-motion-orbit pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[28px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-20 -left-12 h-48 w-48 rounded-full bg-[#d4af37]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/10 p-2 shadow-lg backdrop-blur-sm">
                <AppLogo size={48} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/70">PJ Herbal Clinic · Customer space</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">Welcome back, {userName}</h2>
                <p className="mt-1 truncate text-xs text-white/75">{userEmail}</p>
              </div>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-md">
              <p className="text-[9px] font-bold uppercase tracking-[.16em] text-white/65">Membership</p>
              <p className="mt-1 text-sm font-bold">PJ Herbal Member</p>
              {eternalMembership && (
                <p className="mt-1 text-[11px] font-semibold text-[#ffe08a]">Eternal ID: {eternalMembership.eternal_id} · {eternalMembership.status === 'verified' ? 'Verified' : 'Pending verification'}</p>
              )}
              {eternalMembership?.status === 'verified' && (
                <p className="mt-1 text-[10px] font-extrabold text-white">5% member discount active at checkout</p>
              )}
            </div>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-2">
            <Link href="/shop" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#1b4d3e] transition hover:-translate-y-0.5 hover:bg-[#fff8df]">
              <ShoppingBag size={15} /> Explore products <ArrowRight size={14} />
            </Link>
            <span className="inline-flex min-h-10 items-center rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white/90">Your account, orders and saved items</span>
          </div>
        </section>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Link href="/shop" className="pj-motion-card bg-white rounded-xl border border-[#e8e4dc] p-4 flex items-center gap-3 hover:border-[#1b4d3e]/30 hover:shadow-sm transition-all">
            <div className="w-9 h-9 rounded-lg bg-[#f0f7f4] flex items-center justify-center">
              <ShoppingBag size={16} className="text-[#1b4d3e]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#222]">Shop</p>
              <p className="text-[10px] text-[#888]">Browse products</p>
            </div>
          </Link>
          <a
            href="https://wa.me/255763963644?text=Hello%20PJHERBAL%2C%20I%20need%20support."
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white rounded-xl border border-[#e8e4dc] p-4 flex items-center gap-3 hover:border-[#25D366]/40 hover:shadow-sm transition-all"
          >
            <div className="w-9 h-9 rounded-lg bg-[#f0fdf4] flex items-center justify-center">
              <MessageCircle size={16} className="text-[#25D366]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#222]">Support</p>
              <p className="text-[10px] text-[#888]">WhatsApp us</p>
            </div>
          </a>
        </div>

        {/* Tabs */}
        <div className="pj-motion-enter pj-motion-delay-2 pj-motion-card bg-white rounded-xl border border-[#e8e4dc] overflow-hidden">
          <div className="flex border-b border-[#e8e4dc]">
            {[
              { key: 'orders', label: 'My Orders', icon: Package },
              { key: 'wishlist', label: 'Wishlist', icon: Heart },
              { key: 'referral', label: 'Refer & Earn', icon: Gift },
              { key: 'profile', label: 'Social Links', icon: Link2 },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key as ActiveTab)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold transition-colors ${
                  activeTab === key
                    ? 'text-[#1b4d3e] border-b-2 border-[#1b4d3e] bg-[#f0f7f4]'
                    : 'text-[#888] hover:text-[#555]'
                }`}
              >
                <Icon size={13} />
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">{label.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <>
              {loadingOrders ? (
                <div className="flex items-center justify-center py-10 gap-2">
                  <Loader2 size={18} className="animate-spin text-[#1b4d3e]" />
                  <span className="text-xs text-[#888]">Loading orders…</span>
                </div>
              ) : orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-3">
                  <Leaf size={32} className="text-[#ccc]" />
                  <p className="text-sm font-semibold text-[#555]">No orders yet</p>
                  <Link href="/shop" className="text-xs text-[#1b4d3e] font-bold hover:underline flex items-center gap-1">
                    Start Shopping <ArrowRight size={12} />
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#f0f0f0]">
                  {orders.map(order => (
                    <div key={order.id} className="px-5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-[#222]">{order.order_id}</p>
                          <p className="text-[10px] text-[#888] mt-0.5">
                            {new Date(order.created_at).toLocaleDateString('en-TZ', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-[#1b4d3e]">TZS {order.total.toLocaleString()}</p>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${STATUS_COLORS[order.order_status] || 'bg-gray-100 text-gray-600'}`}>
                            {order.order_status}
                          </span>
                        </div>
                      </div>
                      {order.payment_method === 'Lipa Namba' && order.payment_status !== 'paid' && (
                        <div className="mt-3 rounded-xl border border-[#e8dfc6] bg-[#fffaf0] p-3">
                          <p className="text-[10px] font-bold text-[#5f512d]">Lipa Namba · 58822674 · PETRO PETRO BETWERI</p>
                          {paymentStatuses[order.id] ? (
                            <p className="mt-1 text-[10px] font-semibold text-[#8a6a17]">Transaction ID submitted · {paymentStatuses[order.id] === 'verified' ? 'Verified' : paymentStatuses[order.id] === 'rejected' ? 'Rejected — contact support' : 'Awaiting verification'}</p>
                          ) : (
                            <form onSubmit={event => { event.preventDefault(); void submitPaymentReference(order.id); }} className="mt-2 flex flex-col gap-2 sm:flex-row">
                              <input value={paymentReferences[order.id] || ''} onChange={event => setPaymentReferences(previous => ({ ...previous, [order.id]: event.target.value }))} placeholder="Enter mobile money transaction ID" className="min-w-0 flex-1 rounded-lg border border-[#e8dfc6] bg-white px-3 py-2 text-xs outline-none focus:border-[#1b4d3e]" />
                              <button type="submit" disabled={savingPaymentFor === order.id} className="rounded-lg bg-[#1b4d3e] px-3 py-2 text-xs font-bold text-white disabled:opacity-60">{savingPaymentFor === order.id ? 'Submitting…' : 'Submit ID'}</button>
                            </form>
                          )}
                        </div>
                      )}
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          onClick={() => handleReorder(order)}
                          disabled={reorderingId === order.id}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f0f7f4] text-[#1b4d3e] text-[10px] font-bold hover:bg-[#1b4d3e] hover:text-white transition-colors disabled:opacity-50"
                        >
                          {reorderingId === order.id ? <Loader2 size={10} className="animate-spin" /> : <RotateCcw size={10} />}
                          Reorder
                        </button>
                        <button
                          onClick={() => handleDownloadInvoice(order)}
                          disabled={downloadingId === order.id}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f9f8f6] border border-[#e8e4dc] text-[#555] text-[10px] font-bold hover:border-[#1b4d3e] hover:text-[#1b4d3e] transition-colors disabled:opacity-50"
                        >
                          {downloadingId === order.id ? <Loader2 size={10} className="animate-spin" /> : <Download size={10} />}
                          Invoice
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Wishlist Tab */}
          {activeTab === 'wishlist' && (
            <>
              {loadingWishlist ? (
                <div className="flex items-center justify-center py-10 gap-2">
                  <Loader2 size={18} className="animate-spin text-[#1b4d3e]" />
                  <span className="text-xs text-[#888]">Loading wishlist…</span>
                </div>
              ) : wishlistProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-3">
                  <Heart size={32} className="text-[#ccc]" />
                  <p className="text-sm font-semibold text-[#555]">Your wishlist is empty</p>
                  <Link href="/shop" className="text-xs text-[#1b4d3e] font-bold hover:underline flex items-center gap-1">
                    Browse Products <ArrowRight size={12} />
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#f0f0f0]">
                  {wishlistProducts.map(product => (
                    <div key={product.id} className="px-5 py-4 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#1b4d3e] to-[#4e9f3d] flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                          <Leaf size={16} className="text-white/60" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link href={`/product/${product.slug}`} className="text-xs font-bold text-[#222] hover:text-[#1b4d3e] truncate block">{product.name}</Link>
                        <p className="text-xs text-[#1b4d3e] font-semibold mt-0.5">TZS {product.price.toLocaleString()}</p>
                        {product.stock_count === 0 && <p className="text-[9px] text-red-500 font-semibold">Out of Stock</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        {product.stock_count > 0 && (
                          <button
                            onClick={() => addWishlistToCart(product)}
                            className="px-3 py-1.5 rounded-lg bg-[#1b4d3e] text-white text-[10px] font-bold hover:bg-[#4e9f3d] transition-colors"
                          >
                            Add to Cart
                          </button>
                        )}
                        <button
                          onClick={() => removeFromWishlist(product.slug)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-[#ccc] hover:text-red-500 transition-colors"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Referral Tab */}
          {activeTab === 'referral' && (
            <div className="p-5 space-y-4">
              <div className="text-center">
                <div className="w-14 h-14 rounded-full bg-[#f0f7f4] flex items-center justify-center mx-auto mb-3">
                  <Gift size={24} className="text-[#1b4d3e]" />
                </div>
                <h3 className="text-sm font-bold text-[#222]">Refer Friends & Earn</h3>
                <p className="text-xs text-[#888] mt-1">Share your unique link. When a friend registers and orders, you both benefit!</p>
              </div>

              {eternalMembership?.status === 'verified' ? (
                <>
                  <div className="bg-[#f0f7f4] border border-[#1b4d3e]/20 rounded-xl p-4">
                    <p className="text-[10px] text-[#888] font-semibold uppercase tracking-wide mb-2">Your verified Eternal referral link</p>
                    <div className="flex items-center gap-2">
                      <p className="flex-1 text-[10px] text-[#1b4d3e] font-mono bg-white border border-[#e8e4dc] rounded-lg px-3 py-2 truncate">{referralLink}</p>
                      <button onClick={copyReferral} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-bold ${referralCopied ? 'bg-green-500 text-white' : 'bg-[#1b4d3e] text-white'}`}>
                        {referralCopied ? <Check size={11} /> : <Copy size={11} />}{referralCopied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {(['facebook','instagram','tiktok'] as const).map(platform => (
                        <button key={platform} onClick={() => copyReferralFor(platform)} className="rounded-lg border border-[#dce9df] bg-white px-2 py-2 text-[10px] font-bold capitalize text-[#1b4d3e] hover:border-[#1b4d3e]">Copy {platform} link</button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#e8e4dc] bg-white p-3 text-center"><p className="text-[10px] text-[#888]">Tracked clicks</p><p className="mt-1 text-xl font-extrabold text-[#1b4d3e]">{referralClicks}</p></div>
                    <div className="rounded-xl border border-[#e8e4dc] bg-white p-3 text-center"><p className="text-[10px] text-[#888]">Attributed orders</p><p className="mt-1 text-xl font-extrabold text-[#1b4d3e]">{referralCommissions.length || referralConversions}</p></div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-[#e8e4dc] bg-white p-3"><p className="text-[9px] text-[#888]">Commission earned</p><p className="mt-1 text-sm font-extrabold text-[#1b4d3e]">TZS {referralCommissions.reduce((sum, row) => sum + row.commission_amount, 0).toLocaleString()}</p></div>
                    <div className="rounded-xl border border-[#e8e4dc] bg-white p-3"><p className="text-[9px] text-[#888]">Awaiting payout</p><p className="mt-1 text-sm font-extrabold text-amber-700">TZS {referralCommissions.filter(row => row.status === 'pending').reduce((sum, row) => sum + row.commission_amount, 0).toLocaleString()}</p></div>
                    <div className="rounded-xl border border-[#e8e4dc] bg-white p-3"><p className="text-[9px] text-[#888]">Paid</p><p className="mt-1 text-sm font-extrabold text-[#1b4d3e]">TZS {referralCommissions.filter(row => row.status === 'paid').reduce((sum, row) => sum + row.commission_amount, 0).toLocaleString()}</p></div>
                  </div>
                  <div className="rounded-xl border border-[#e8e4dc] bg-white p-4">
                    <h4 className="text-xs font-extrabold text-[#1b4d3e]">Referral sales & commission history</h4>
                    {referralCommissions.length === 0 ? (
                      <p className="mt-2 text-[11px] text-[#888]">Your confirmed referral commissions will appear here after referred orders are paid.</p>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {referralCommissions.map(row => (
                          <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0f0f0] pt-3">
                            <div><p className="text-[11px] font-bold text-[#333]">{row.customer_name} · {row.order_code}</p><p className="mt-0.5 text-[10px] text-[#888]">{new Date(row.created_at).toLocaleDateString('en-TZ')} · Sale TZS {row.order_subtotal.toLocaleString()}</p></div>
                            <div className="text-right"><p className="text-xs font-extrabold text-[#1b4d3e]">+ TZS {row.commission_amount.toLocaleString()}</p><span className={`text-[9px] font-bold uppercase ${row.status === 'paid' ? 'text-green-700' : 'text-amber-700'}`}>{row.status === 'paid' ? `Paid by admin · ${row.paid_at ? new Date(row.paid_at).toLocaleDateString('en-TZ') : 'date not recorded'}` : 'Pending payout'}</span>{row.status === 'paid' && row.payment_reference && <p className="mt-1 text-[9px] text-[#888]">Ref: {row.payment_reference}</p>}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-[#e8e4dc] bg-[#fafaf8] p-4 text-center">
                  <p className="text-xs font-bold text-[#1b4d3e]">Eternal membership required</p>
                  <p className="mt-1 text-[11px] text-[#888]">Submit your Eternal ID during registration and wait for administrator verification to activate your tracked referral links.</p>
                </div>
              )}


              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Share Link', desc: 'Send to friends', step: '1' },
                  { label: 'Friend Registers', desc: 'They sign up', step: '2' },
                  { label: 'Both Benefit', desc: 'Discount on next order', step: '3' },
                ].map(({ label, desc, step }) => (
                  <div key={step} className="bg-[#f9f8f6] rounded-xl p-3">
                    <div className="w-7 h-7 rounded-full bg-[#1b4d3e] text-white text-xs font-bold flex items-center justify-center mx-auto mb-2">{step}</div>
                    <p className="text-[10px] font-bold text-[#222]">{label}</p>
                    <p className="text-[9px] text-[#888] mt-0.5">{desc}</p>
                  </div>
                ))}
              </div>

              {eternalMembership?.status === 'verified' && (
                <div className="flex gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Shop natural herbal products at PJHERBAL CLINIC! Use my link: ${referralLink}&source=whatsapp`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    <MessageCircle size={13} /> Share on WhatsApp
                  </a>
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <form onSubmit={saveSocialLinks} className="p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#222]">Your social media links</h3>
                <p className="mt-1 text-xs text-[#888]">Add profile links for your account. PJHERBAL administrators can view and manage these links.</p>
              </div>
              {([
                { key: 'tiktok_url', label: 'TikTok' },
                { key: 'facebook_url', label: 'Facebook' },
                { key: 'instagram_url', label: 'Instagram' },
              ] as const).map(({ key, label }) => (
                <div key={key}>
                  <label htmlFor={key} className="mb-1.5 block text-xs font-semibold text-[#444]">{label}</label>
                  <input
                    id={key}
                    type="url"
                    value={socialLinks[key]}
                    onChange={event => setSocialLinks(previous => ({ ...previous, [key]: event.target.value }))}
                    placeholder={`https://${label.toLowerCase()}.com/your-profile`}
                    className="w-full rounded-lg border border-[#e0e0e0] px-3.5 py-2.5 text-sm focus:border-[#1b4d3e] focus:outline-none focus:ring-2 focus:ring-[#1b4d3e]/30"
                  />
                </div>
              ))}
              <button type="submit" disabled={savingProfile} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b4d3e] py-3 text-sm font-bold text-white transition-colors hover:bg-[#163d30] disabled:opacity-60">
                {savingProfile ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {savingProfile ? 'Saving…' : 'Save social links'}
              </button>
            </form>
          )}
        </div>

        {/* Contact */}
        <div className="bg-white rounded-xl border border-[#e8e4dc] p-4">
          <p className="text-xs font-bold text-[#222] mb-3">Contact PJHERBAL CLINIC</p>
          <div className="space-y-2">
            {[
              { label: 'Head Office', number: '0763 963 644' },
              { label: 'Alt Line', number: '0750 405 256' },
              { label: 'Specialist', number: '0765 754 024' },
            ].map(({ label, number }) => (
              <a key={number} href={`tel:+255${number.replace(/\s/g, '').slice(1)}`} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-[#f9f8f6] transition-colors">
                <div className="flex items-center gap-2">
                  <Phone size={13} className="text-[#1b4d3e]" />
                  <span className="text-xs text-[#555]">{label}</span>
                </div>
                <span className="text-xs font-bold text-[#1b4d3e]">{number}</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      <MobileBottomNav />
      <WhatsAppContactButton />
    </div>
  );
}
