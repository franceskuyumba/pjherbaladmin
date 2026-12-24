'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { ShoppingCart, Star, Phone, MessageCircle, ChevronRight, Truck, Search, Plus, ArrowRight, BadgeCheck, Leaf } from 'lucide-react';
import AppLogo from '@/components/ui/AppLogo';
import MobileBottomNav from '@/components/MobileBottomNav';

interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  originalPrice?: number;
  stockCount: number;
  description: string;
  imageUrl: string;
  rating?: number;
}

const PROMO_BANNERS = [
  {
    id: 1,
    headline: 'FREE DELIVERY ACROSS TANZANIA',
    sub: 'No Minimum Order — All Regions Covered',
    bg: 'bg-[#1b4d3e]',
    accent: 'text-[#d4af37]',
    cta: 'Shop Now',
    href: '/shop',
  },
  {
    id: 2,
    headline: '100% Natural Herbal Products',
    sub: 'Explore our herbal wellness collection and shop online with ease',
    bg: 'bg-[#2d6a4f]',
    accent: 'text-[#f0e68c]',
    cta: 'View Products',
    href: '/shop',
  },
  {
    id: 3,
    headline: 'Men\'s Health Bestsellers',
    sub: 'Explore products selected for your wellness routine',
    bg: 'bg-[#1a3a2a]',
    accent: 'text-[#d4af37]',
    cta: 'Shop Men\'s Health',
    href: '/shop?category=Men%27s+Health',
  },
  {
    id: 4,
    headline: 'Women\'s Wellness Collection',
    sub: 'Explore the women’s wellness collection',
    bg: 'bg-[#3d1a2a]',
    accent: 'text-[#f9c6d0]',
    cta: 'Shop Women\'s',
    href: '/shop?category=Women%27s+Wellness',
  },
];

const CATEGORIES = [
  { name: "Mifupa & Viungo", icon: 'A', href: "/shop?category=bone-joints-body" },
  { name: "Moyo & Damu", icon: 'B', href: "/shop?category=heart-blood" },
  { name: "Ubongo & Akili", icon: 'C', href: "/shop?category=brain-mind" },
  { name: "Tumbo, Ini & Figo", icon: 'D', href: "/shop?category=digestive-liver-kidney" },
  { name: "Kinga & Nguvu", icon: 'E', href: "/shop?category=immunity-energy-respiratory" },
  { name: "Urembo & Macho", icon: 'F', href: "/shop?category=beauty-eyes-weight" },
  { name: "Uzazi & Afya", icon: 'G', href: "/shop?category=reproductive-health" },
];

export default function HomePage() {
  const supabase = createClient();
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const bannerTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    bannerTimer.current = setInterval(() => {
      setBannerIndex(i => (i + 1) % PROMO_BANNERS.length);
    }, 4000);
    return (
    <div className="min-h-screen bg-[#f5f7f4] text-[#20352b]">
      <header className="sticky top-0 z-40 border-b border-[#e4ebe5] bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-3 py-3 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <AppLogo size={38} />
            <span className="hidden text-xs font-black tracking-wide text-[#123d2c] sm:block">PJHERBAL CLINIC</span>
          </Link>
          <form onSubmit={handleSearch} className="flex min-w-0 flex-1 items-center rounded-xl border border-[#e2e9e3] bg-[#f7faf7] px-3 py-2.5 transition focus-within:border-[#198754] focus-within:ring-2 focus-within:ring-[#198754]/10">
            <Search size={17} className="shrink-0 text-[#718477]" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search products..." aria-label="Search products" className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-[#93a198]" />
            <button type="submit" className="hidden rounded-lg bg-[#123d2c] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#198754] sm:block">Search</button>
          </form>
          <Link href="/cart" aria-label="Shopping cart" className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e4ebe5] text-[#123d2c] transition hover:bg-[#edf5ef]">
            <ShoppingCart size={19} />
            {cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#198754] px-1 text-[10px] font-bold text-white">{cartCount > 9 ? "9+" : cartCount}</span>}
          </Link>
          <Link href="/login" className="hidden rounded-xl border border-[#dce7de] px-3 py-2.5 text-xs font-bold text-[#123d2c] transition hover:bg-[#edf5ef] sm:block">Account</Link>
        </div>
        <div className="border-t border-[#f0f3f0] bg-white">
          <nav className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-3 py-2.5 sm:px-6" aria-label="Shop categories" style={{scrollbarWidth:"none"}}>
            {CATEGORIES.map((category) => (
              <Link key={category.name} href={category.href} className="shrink-0 rounded-full border border-[#e1eae2] bg-[#f7faf7] px-3.5 py-2 text-[11px] font-semibold text-[#365846] transition hover:border-[#198754] hover:bg-[#eaf4ec] hover:text-[#123d2c]">{category.name}</Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3 pb-24 pt-4 sm:px-6 sm:pt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[.18em] text-[#198754]">PJ Herbal Clinic · Segerea Branch</p>
            <h1 className="text-xl font-extrabold tracking-tight text-[#123d2c] sm:text-2xl">Explore our products</h1>
            <p className="mt-1 text-xs text-[#718477]">Find the products you need, all in one place.</p>
          </div>
          <Link href="/shop" className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-[#167447] transition hover:bg-[#eaf4ec]">View all <ChevronRight size={15}/></Link>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#e1eae2] bg-white px-3 py-2.5 text-[11px] text-[#55705e]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#167447]"><Truck size={14}/> Delivery across Tanzania</span>
          <span className="text-[#c3cec5]">•</span>
          <span className="inline-flex items-center gap-1.5"><BadgeCheck size={14}/> Secure shopping</span>
          <span className="text-[#c3cec5]">•</span>
          <span className="inline-flex items-center gap-1.5"><Leaf size={14}/> Herbal collection</span>
        </div>

        {featuredProducts.length === 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-[#e4ebe5] bg-white"><div className="h-36 bg-[#edf2ed] sm:h-48"/><div className="space-y-2 p-3"><div className="h-3 w-3/4 rounded bg-[#edf2ed]"/><div className="h-3 w-1/2 rounded bg-[#edf2ed]"/><div className="h-8 rounded bg-[#edf2ed]"/></div></div>)}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {featuredProducts.map((product, index) => (
              <article key={product.id} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e4ebe5] bg-white shadow-[0_2px_10px_rgba(18,61,44,.035)] transition duration-300 hover:-translate-y-1 hover:border-[#b8d2bf] hover:shadow-[0_12px_28px_rgba(18,61,44,.10)]" style={{animation:"pjProductIn .45s ease both",animationDelay:(index%8)*45+"ms"}}>
                <Link href={`/product/${product.slug}`} className="block">
                  <div className="relative flex h-36 items-center justify-center overflow-hidden bg-[#f0f5f0] sm:h-48">
                    {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain p-2 transition duration-500 group-hover:scale-105"/> : <Leaf size={34} className="text-[#9bb5a0]"/>}
                    {product.stockCount <= 0 && <span className="absolute left-2 top-2 rounded-full bg-[#34433a] px-2 py-1 text-[9px] font-bold text-white">Out of stock</span>}
                    {product.stockCount > 0 && product.stockCount <= 5 && <span className="absolute left-2 top-2 rounded-full bg-[#fff3df] px-2 py-1 text-[9px] font-bold text-[#9a5a12]">Low stock</span>}
                    {product.originalPrice && product.originalPrice > product.price && <span className="absolute right-2 top-2 rounded-full bg-[#e8f4eb] px-2 py-1 text-[9px] font-extrabold text-[#167447]">SALE</span>}
                  </div>
                  <div className="px-3 pb-2 pt-3">
                    <p className="mb-1 truncate text-[9px] font-bold uppercase tracking-wide text-[#198754]">{product.category}</p>
                    <h2 className="line-clamp-2 min-h-9 text-xs font-bold leading-5 text-[#26372d] transition group-hover:text-[#167447] sm:text-sm">{product.name}</h2>
                    <div className="mt-2 flex items-center gap-1"><div className="flex text-[#d4af37]">{[1,2,3,4,5].map(star=><Star key={star} size={10} className={star <= Math.round(product.rating || 0) ? "fill-current" : "text-[#d9e0da]"}/>)}</div><span className="text-[9px] text-[#8a988e]">{product.rating ? product.rating.toFixed(1) : ""}</span></div>
                    <div className="mt-2 flex flex-wrap items-baseline gap-1.5"><span className="text-sm font-extrabold text-[#123d2c] sm:text-base">TZS {product.price.toLocaleString()}</span>{product.originalPrice && product.originalPrice > product.price && <span className="text-[10px] text-[#9aa59d] line-through">TZS {product.originalPrice.toLocaleString()}</span>}</div>
                  </div>
                </Link>
                <div className="mt-auto px-3 pb-3 pt-1">
                  <button onClick={e=>addToCart(product,e)} disabled={product.stockCount<=0} className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#123d2c] px-2 py-2 text-[10px] font-bold text-white transition hover:bg-[#198754] active:scale-[.98] disabled:cursor-not-allowed disabled:bg-[#aab6ad] sm:text-xs"><Plus size={13}/> Add to cart</button>
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="mt-7 flex justify-center"><Link href="/shop" className="inline-flex items-center gap-2 rounded-xl bg-[#123d2c] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#198754]">Browse all products <ArrowRight size={16}/></Link></div>
      </main>
      <style jsx>{`@keyframes pjProductIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } } @media (prefers-reduced-motion: reduce) { article { animation: none !important; transition: none !important; } }`}</style>
      <MobileBottomNav cartCount={cartCount} />
    </div>
  );
}
}