import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About PJHERBAL CLINIC Segerea Branch',
  description: 'Learn about PJHERBAL CLINIC, our Segerea, Dar es Salaam location, customer support and herbal wellness product collection in Tanzania.',
  alternates: { canonical: '/about' },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
