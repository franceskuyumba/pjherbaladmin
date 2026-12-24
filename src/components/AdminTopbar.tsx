'use client';

import React from 'react';
import { Menu, ExternalLink, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

interface AdminTopbarProps {
  mobileMenuOpen: boolean;
  onMenuClick: () => void;
}

export default function AdminTopbar({ mobileMenuOpen, onMenuClick }: AdminTopbarProps) {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const email = user?.email || 'Signed-in account';

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      router.replace('/admin-login');
    }
  };

  return (
    <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-[#e7eee9] bg-white/95 px-3 shadow-[0_3px_18px_rgba(20,65,45,0.035)] backdrop-blur-xl sm:px-5 lg:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          className="rounded-lg p-2 text-[#66786d] transition hover:bg-[#f0f6f1] lg:hidden"
          onClick={onMenuClick}
          aria-label={mobileMenuOpen ? 'Close admin navigation' : 'Open admin navigation'}
          aria-controls="admin-mobile-nav"
          aria-expanded={mobileMenuOpen}
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <p className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-[#91a198] sm:block">PJHERBAL CLINIC</p>
          <p className="truncate text-sm font-bold text-[#183c2c]">Management workspace</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Link href="/" target="_blank" rel="noopener noreferrer" className="hidden min-h-9 items-center gap-1.5 rounded-lg border border-[#e4ece6] px-3 py-2 text-xs font-semibold text-[#52665a] transition hover:border-[#1b4d3e] hover:text-[#1b4d3e] sm:inline-flex">
          <ExternalLink size={13} /> Storefront
        </Link>
        <div className="hidden max-w-[190px] truncate text-right sm:block">
          <p className="text-[10px] font-semibold text-[#183c2c]">Signed in</p>
          <p className="truncate text-[10px] text-[#829188]">{email}</p>
        </div>
        <button onClick={handleSignOut} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#f0e2e2] px-2.5 py-2 text-xs font-semibold text-[#a33b3b] transition hover:bg-red-50 sm:px-3" title="Sign out">
          <LogOut size={14} /><span className="hidden xs:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
