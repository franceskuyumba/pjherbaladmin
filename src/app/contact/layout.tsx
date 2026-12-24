import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact PJHERBAL CLINIC in Segerea, Dar es Salaam',
  description: 'Contact PJHERBAL CLINIC Segerea Branch for product enquiries, customer support and online order assistance in Tanzania.',
  alternates: { canonical: '/contact' },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
