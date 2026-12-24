'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

function ReferralCapture() {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  useEffect(() => {
    const code = searchParams.get('ref')?.trim();
    if (!code) return;
    const sourceValue = (searchParams.get('source') || 'direct').toLowerCase();
    const platform = ['facebook','instagram','tiktok','whatsapp'].includes(sourceValue) ? sourceValue : 'direct';
    const supabase = createClient();
    let visitorId = '';
    try {
      visitorId = sessionStorage.getItem('pjh_ref_visitor') || crypto.randomUUID();
      sessionStorage.setItem('pjh_ref_visitor', visitorId);
      sessionStorage.setItem('pjh_ref_code', code);
      sessionStorage.setItem('pjh_ref_platform', platform);
    } catch { return; }

    const marker = `pjh_ref_seen_${code}_${pathname}`;
    try {
      if (sessionStorage.getItem(marker)) return;
      sessionStorage.setItem(marker, '1');
    } catch { /* Continue without deduplication marker. */ }

    void supabase.from('referral_clicks').insert({
      referral_code: code,
      platform,
      landing_path: pathname,
      visitor_id: visitorId,
    }).then(({ error }) => {
      if (error) console.warn('Referral click could not be recorded:', error.message);
    });
  }, [searchParams, pathname]);

  return null;
}

export default function ReferralClickTracker() {
  return <Suspense fallback={null}><ReferralCapture /></Suspense>;
}
