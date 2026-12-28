import Link from 'next/link';
import AppLogo from '@/components/ui/AppLogo';
import MobileBottomNav from '@/components/MobileBottomNav';
import { ArrowLeft, FileText } from 'lucide-react';

const sections = [
  {
    title: 'Returns within 7 days',
    body: 'Products may be returned within 7 days of delivery if they are unopened and in their original condition.',
  },
  {
    title: 'Damaged or defective products',
    body: 'Damaged or defective products will be replaced or refunded at no cost.',
  },
  {
    title: 'Opened products',
    body: 'We do not accept returns on opened products unless they are defective.',
  },
  {
    title: 'How to request a return',
    body: 'Contact PJHERBAL CLINIC via WhatsApp at +255 763 963 644 to initiate a return.',
  },
  {
    title: 'Refund processing',
    body: 'Refunds are processed within 5–7 business days after we receive the returned product.',
  },
];

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f9f8f6] pb-20 md:pb-0">
      <header className="sticky top-0 z-40 border-b border-[#e8e4dc] bg-white shadow-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-1.5 text-xs font-medium text-[#555] hover:text-[#1b4d3e]">
            <ArrowLeft size={16} /> Home
          </Link>
          <AppLogo size={28} />
          <span className="w-16" />
        </div>
      </header>
      <section className="bg-gradient-to-r from-[#1b4d3e] to-[#356f4d] px-4 py-10 text-center text-white">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
          <FileText size={22} />
        </div>
        <h1 className="text-2xl font-bold">Refund & Returns Policy</h1>
        <p className="mt-1 text-sm text-white/75">PJHERBAL CLINIC – Segerea Branch</p>
        <p className="mt-2 text-xs text-white/60">Policy details reproduced from our published Terms & Conditions.</p>
      </section>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6 rounded-xl border border-[#c8e6c9] bg-[#f0f7f4] p-4">
          <p className="text-sm leading-relaxed text-[#1b4d3e]">
            Please review the conditions below before requesting a return or refund. If you are unsure whether your order qualifies, contact our team.
          </p>
        </div>
        <div className="space-y-4">
          {sections.map(section => (
            <section key={section.title} className="rounded-xl border border-[#e8e4dc] bg-white p-5">
              <h2 className="mb-2 text-sm font-bold text-[#1b4d3e]">{section.title}</h2>
              <p className="text-sm leading-relaxed text-[#555]">{section.body}</p>
            </section>
          ))}
        </div>
        <section className="mt-6 rounded-xl bg-white p-5 text-sm text-[#555]">
          <h2 className="mb-2 font-bold text-[#1b4d3e]">Contact details</h2>
          <p>PJHERBAL CLINIC – Segerea Branch, Dar es Salaam, Tanzania</p>
          <p className="mt-1">WhatsApp: +255 763 963 644</p>
          <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-[#1b4d3e]">
            <Link href="/terms" className="hover:underline">Terms & Conditions</Link>
            <Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link>
            <Link href="/contact" className="hover:underline">Customer Support</Link>
          </div>
        </section>
      </main>
      <MobileBottomNav cartCount={0} />
    </div>
  );
}
