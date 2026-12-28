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
    return () => { if (bannerTimer.current) clearInterval(bannerTimer.current); };
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      const { data } = await supabase
        .from('products')
        .select('id, name, slug, category, price, original_price, stock_count, description, image_url, rating')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(8);
      if (data) {
        setFeaturedProducts(data.map(r => ({
          id: r.id, name: r.name, slug: r.slug, category: r.category,
          price: r.price, originalPrice: r.original_price || 0,
          stockCount: r.stock_count, description: r.description || '',
          imageUrl: r.image_url || '', rating: Number(r.rating || 0),
        })));
      }
    };
    fetchProducts();

    try {
      const cart = JSON.parse(localStorage.getItem('pjherbal_cart') || '[]');
      setCartCount(cart.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0));
    } catch {}
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/shop?search=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  const addToCart = (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const cart = JSON.parse(localStorage.getItem('pjherbal_cart') || '[]');
      const existing = cart.find((i: any) => i.id === product.id);
      if (existing) {
        existing.quantity = (existing.quantity || 1) + 1;
      } else {
        cart.push({ id: product.id, name: product.name, price: product.price, quantity: 1, imageUrl: product.imageUrl, slug: product.slug });
      }
      localStorage.setItem('pjherbal_cart', JSON.stringify(cart));
      setCartCount(cart.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0));
    } catch {}
  };

  const banner = PROMO_BANNERS[bannerIndex];

  return (
    <div className="min-h-screen bg-[#f5f7f4] text-[#20352b]">
      {/* ── HEADER ── */}
      <header className="sticky top-0 z-40 bg-white/95 border-b border-[#e4ebe5] shadow-sm backdrop-blur">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3 flex items-center justify-between gap-2">
          {/* Logo + Brand */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <AppLogo size={36} />
            <div>
              <p className="text-[11px] font-extrabold text-[#1b4d3e] leading-tight tracking-wide">PJHERBAL CLINIC</p>
              <p className="text-[8px] text-[#d4af37] font-semibold leading-tight tracking-widest uppercase hidden xs:block">Natural Care · Better Life</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#444]">
            <Link href="/shop" className="hover:text-[#1b4d3e] transition-colors">Shop</Link>
            <Link href="/about" className="hover:text-[#1b4d3e] transition-colors">About</Link>
            <Link href="/blog" className="hover:text-[#1b4d3e] transition-colors">Blog</Link>
            <Link href="/contact" className="hover:text-[#1b4d3e] transition-colors">Contact</Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1">
            <Link href="/cart" className="relative p-2.5 rounded-xl hover:bg-[#f0f0f0] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center">
              <ShoppingCart size={20} className="text-[#222]" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 min-w-[18px] min-h-[18px] rounded-full bg-[#1b4d3e] text-white text-[9px] font-bold flex items-center justify-center px-0.5">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </Link>
            <Link href="/login" className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#1b4d3e] text-[#1b4d3e] text-xs font-semibold hover:bg-[#1b4d3e] hover:text-white transition-all min-h-[40px]">
              Login
            </Link>
          </div>
        </div>
      </header>

      {/* ── PREMIUM WELLNESS HERO ── */}
      <section className="relative isolate overflow-hidden bg-[#123d2c] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,rgba(212,175,55,.20),transparent_42%),linear-gradient(115deg,#123d2c_0%,#1b4d3e_58%,#285b43_100%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-5 px-4 py-8 sm:px-6 sm:py-12 md:grid-cols-[1.05fr_.95fr] md:gap-10 md:py-16">
          <div className="pj-motion-enter max-w-xl">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-[#e6d59a]"><Leaf size={12} /> PJ Herbal Clinic · Segerea</p>
            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-4xl md:text-5xl">Natural care for your everyday wellness.</h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/75 sm:text-base">Explore the PJ Herbal Clinic collection and find product information, ordering and customer support in one place.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/shop" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-5 py-3 text-xs font-extrabold text-[#172b20] shadow-lg shadow-black/10 transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Explore the Shop <ArrowRight size={15} /></Link>
              <Link href="/contact" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/30 bg-white/5 px-5 py-3 text-xs font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Contact Our Team</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md md:max-w-none">
            <div className="absolute -inset-5 rounded-[2rem] bg-[#d4af37]/10 blur-2xl" />
            <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/10 p-3 shadow-2xl backdrop-blur-sm sm:min-h-[300px]">
              {featuredProducts[0]?.imageUrl ? <img src={featuredProducts[0].imageUrl} alt={featuredProducts[0].name} className="max-h-[280px] w-full object-contain drop-shadow-2xl sm:max-h-[340px]" loading="eager" fetchPriority="high" decoding="async" /> : <div className="flex flex-col items-center gap-3 py-10 text-white/70"><AppLogo size={76} /><span className="text-xs font-semibold tracking-[.2em]">PJHERBAL CLINIC</span></div>}
            </div>
            {featuredProducts[0] && <div className="relative mx-auto -mt-5 w-[88%] rounded-xl border border-white/15 bg-[#f8faf7] px-4 py-3 text-[#1b4d3e] shadow-xl"><p className="text-[9px] font-bold uppercase tracking-[.14em] text-[#789083]">From our product collection</p><p className="mt-1 line-clamp-1 text-sm font-extrabold">{featuredProducts[0].name}</p><p className="mt-1 text-xs font-bold">TZS {featuredProducts[0].price.toLocaleString()}</p></div>}
          </div>
        </div>
      </section>

      {/* ── SEARCH BAR ── */}
      <section className="bg-white border-b border-[#e4ebe5] px-3 py-3">
        <div className="max-w-2xl mx-auto">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 px-3 py-3 bg-[#f7faf7] border border-[#e1eae2] rounded-xl focus-within:border-[#198754] focus-within:ring-2 focus-within:ring-[#198754]/10 transition-all">
              <Search size={15} className="text-[#999] flex-shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search herbal products…"
                className="flex-1 bg-transparent text-sm text-[#333] placeholder-[#aaa] outline-none min-w-0"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#1b4d3e] text-white text-xs font-bold rounded-xl hover:bg-[#163d30] transition-colors whitespace-nowrap min-h-[42px]"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* ── FREE DELIVERY STRIP ── */}
      <div className="bg-[#f0f7f4] border-b border-[#c8e6c9] px-3 py-2 flex items-center justify-center gap-2">
        <Truck size={12} className="text-[#1b4d3e] flex-shrink-0" />
        <p className="text-[11px] font-semibold text-[#1b4d3e] text-center">FREE DELIVERY ACROSS TANZANIA — No Minimum Order</p>
      </div>

      {/* ── CATEGORIES HORIZONTAL SCROLL ── */}
      <section className="bg-white border-b border-[#e4ebe5] py-3 px-3">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {CATEGORIES.map(cat => (
              <Link
                key={cat.name}
                href={cat.href}
                className="pj-category-chip flex-shrink-0 flex flex-col items-center gap-1 px-4 py-2.5 rounded-full border border-[#e1eae2] bg-[#f7faf7] hover:border-[#198754] hover:bg-[#eaf4ec] active:bg-[#e8f5e9] hover:-translate-y-0.5 transition-all text-center min-w-[60px] min-h-[44px] justify-center"
              >
                <span className="text-lg leading-none">{cat.icon}</span>
                <span className="text-[9px] font-semibold text-[#333] leading-tight whitespace-nowrap">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── BESTSELLER PRODUCTS ── */}
      <section className="py-5 px-3">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#123d2c]">Explore our products</h2>
              <p className="text-[10px] text-[#888] mt-0.5">Discover products from our collection</p>
            </div>
            <Link href="/shop" className="text-xs font-semibold text-[#1b4d3e] flex items-center gap-0.5 hover:underline py-1 px-2 -mr-2">
              View All <ChevronRight size={13} />
            </Link>
          </div>

          {featuredProducts.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="rounded-xl border border-[#e8e4dc] overflow-hidden animate-pulse bg-white">
                  <div className="h-40 bg-[#f0f0f0]" />
                  <div className="p-3 space-y-2">
                    <div className="h-2.5 bg-[#f0f0f0] rounded w-3/4" />
                    <div className="h-2.5 bg-[#f0f0f0] rounded w-1/2" />
                    <div className="h-8 bg-[#f0f0f0] rounded mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {featuredProducts.map(product => (
                <div
                  key={product.id}
                  className="group bg-white rounded-2xl border border-[#e4ebe5] overflow-hidden shadow-[0_2px_10px_rgba(18,61,44,.035)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(18,61,44,.10)] hover:border-[#b8d2bf] active:scale-[0.98] transition-all duration-300 flex flex-col"
                >
                  <Link
                    href={`/product/${product.slug}`}
                    className="flex flex-col flex-1"
                  >
                    {/* Product Image */}
                    <div className="relative h-36 sm:h-48 bg-[#f0f5f0] flex items-center justify-center overflow-hidden">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={`${product.name} — PJ Herbal Clinic`}
                          className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-500"
                          onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                      ) : (
                        <span className="text-xl font-bold text-white">PJ</span>
                      )}
                      {product.stockCount === 0 && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <span className="text-[10px] font-bold text-white bg-red-600 px-2 py-0.5 rounded-full">Out of Stock</span>
                        </div>
                      )}
                      {product.stockCount > 0 && product.stockCount <= 5 && (
                        <span className="absolute top-1.5 left-1.5 text-[9px] font-bold text-white bg-orange-500 px-1.5 py-0.5 rounded-full">Low Stock</span>
                      )}
                      {product.originalPrice && product.originalPrice > product.price && (
                        <span className="absolute top-1.5 right-1.5 text-[9px] font-bold text-white bg-red-500 px-1.5 py-0.5 rounded-full">
                          -{Math.round((1 - product.price / product.originalPrice) * 100)}%
                        </span>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="p-2.5 flex flex-col flex-1">
                      <p className="text-[9px] font-semibold text-[#4e9f3d] mb-0.5 uppercase tracking-wide truncate">{product.category}</p>
                      <h3 className="text-xs font-bold text-[#222] leading-tight line-clamp-2 group-hover:text-[#1b4d3e] transition-colors flex-1 mb-1.5">{product.name}</h3>

                      {product.rating && product.rating > 0 ? (
                        <div className="mb-1.5 flex items-center gap-1 text-[10px] text-[#8a948d]" aria-label={`Customer rating ${product.rating} out of 5`}>
                          <Star size={10} className="fill-[#d4af37] text-[#d4af37]" />
                          <span>{product.rating.toFixed(1)} / 5</span>
                        </div>
                      ) : null}

                      {/* Price */}
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <p className="text-sm font-extrabold text-[#1b4d3e]">
                          TZS {product.price.toLocaleString()}
                        </p>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <p className="text-[10px] text-[#aaa] line-through">
                            {product.originalPrice.toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </Link>

                  {/* Actions — outside Link to avoid nested <a> */}
                  <div className="px-2.5 pb-2.5 flex gap-1.5">
                    <button
                      onClick={e => addToCart(product, e)}
                      disabled={product.stockCount === 0}
                      className="flex-1 flex items-center justify-center gap-1 py-2 bg-[#1b4d3e] text-white text-[10px] font-bold rounded-lg hover:bg-[#163d30] active:bg-[#0f2d22] transition-colors disabled:opacity-40 disabled:cursor-not-allowed min-h-[36px]"
                    >
                      <Plus size={11} /> Add to Cart
                    </button>
                    <a
                      href={`https://wa.me/255765754024?text=Hello%20PJHERBAL%2C%20I%20want%20to%20order%3A%20${encodeURIComponent(product.name)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center px-2.5 py-2 bg-[#25D366] text-white text-[10px] font-bold rounded-lg hover:bg-[#1ebe5d] active:bg-[#17a84f] transition-colors min-h-[36px] min-w-[36px]"
                      title="Order via WhatsApp"
                    >
                      <MessageCircle size={13} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 text-center">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#1b4d3e] text-white font-bold rounded-xl hover:bg-[#163d30] transition-all text-sm min-h-[48px]"
            >
              Browse All Products <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── TRUST BADGES ── */}
      <section className="bg-white border-t border-b border-[#e8e4dc] py-4 px-3">
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-2">
          {[
            { icon: Truck, label: 'Free Delivery', sub: 'All Tanzania' },
            { icon: Leaf, label: '100% Natural', sub: 'No chemicals' },
            { icon: BadgeCheck, label: 'Certified', sub: 'Quality assured' },
          ].map(({ icon, label, sub }) => (
            <div key={label} className="flex flex-col items-center text-center gap-1 py-1">
              {React.createElement(icon, { size: 24, className: 'text-[#1b4d3e]' })}
              <p className="text-xs font-bold text-[#222] leading-tight">{label}</p>
              <p className="text-[10px] text-[#888]">{sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CONTACT STRIP ── */}
      <section className="py-4 px-3 bg-[#1b4d3e]">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            <p className="text-white font-bold text-sm">Need Help? Contact Us</p>
            <p className="text-white/70 text-xs mt-0.5">PJHERBAL CLINIC – Segerea Branch, Dar es Salaam</p>
          </div>
          <div className="flex items-center gap-2">
            <a href="tel:+255765754024" className="flex items-center gap-1.5 px-3 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white text-xs font-medium hover:bg-white/20 transition-colors min-h-[42px]">
              <Phone size={13} /> 0765 754 024
            </a>
            <a
              href="https://wa.me/255765754024"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2.5 bg-[#d4af37] rounded-xl text-[#222] text-xs font-bold hover:bg-[#c9a430] transition-colors min-h-[42px]"
            >
              <MessageCircle size={13} /> WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-[#111] text-white/60 py-8 px-3 pb-24 md:pb-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 mb-6">
            <div className="col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <AppLogo size={30} />
                <div>
                  <p className="text-white font-bold text-xs leading-tight">PJHERBAL CLINIC</p>
                  <p className="text-[#d4af37] text-[9px] font-semibold leading-tight">Natural Care · Better Life</p>
                </div>
              </div>
              <p className="text-xs leading-relaxed">Natural herbal wellness products for Tanzanian families. Trusted since 2018.</p>
            </div>
            <div>
              <p className="text-white font-semibold text-xs mb-2">Shop</p>
              <div className="space-y-2">
                {["Men's Health", "Women's Wellness", "Weight Management", "All Products"].map(l => (
                  <Link key={l} href="/shop" className="block text-xs hover:text-white transition-colors py-0.5">{l}</Link>
                ))}
              </div>
            </div>
            <div>
              <p className="text-white font-semibold text-xs mb-2">Company</p>
              <div className="space-y-2">
                {[['About Us', '/about'], ['Blog', '/blog'], ['Contact', '/contact'], ['Privacy Policy', '/privacy-policy'], ['Terms & Conditions', '/terms'], ['Refund Policy', '/refund-policy']].map(([l, h]) => (
                  <Link key={l} href={h} className="block text-xs hover:text-white transition-colors py-0.5">{l}</Link>
                ))}
              </div>
            </div>
            <div>
              <p className="text-white font-semibold text-xs mb-2">Contact</p>
              <div className="space-y-2 text-xs">
                <p>Head Office: 0763 963 644</p>
                <p>Alt: 0750 405 256</p>
                <p>Specialist: 0765 754 024</p>
                <p>Segerea Branch, DSM</p>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <p>Copyright 2026 PJHERBAL CLINIC – Segerea Branch. All rights reserved.</p>
            <div className="flex gap-3">
              <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            </div>
          </div>
        </div>
      </footer>

      <MobileBottomNav cartCount={cartCount} />
    </div>
  );
}