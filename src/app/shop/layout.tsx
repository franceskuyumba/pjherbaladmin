import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shop Herbal Wellness Products in Tanzania',
  description: 'Browse the PJHERBAL CLINIC online shop. Explore product categories, compare product information and prices in TZS, and order with customer support in Tanzania.',
  alternates: { canonical: '/shop' },
  openGraph: {
    title: 'Shop Herbal Wellness Products | PJHERBAL CLINIC',
    description: 'Explore the PJHERBAL CLINIC product collection in Tanzania.',
    url: 'https://www.pjherbalclinic.online/shop',
    type: 'website',
  },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
