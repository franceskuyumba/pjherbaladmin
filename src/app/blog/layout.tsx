import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Herbal Wellness Articles and Guides',
  description: 'Read PJHERBAL CLINIC articles about herbal wellness, nutrition, product education and healthy lifestyle topics in Tanzania.',
  alternates: { canonical: '/blog' },
  openGraph: {
    title: 'Herbal Wellness Articles | PJHERBAL CLINIC',
    description: 'Wellness education and product information from PJHERBAL CLINIC.',
    url: 'https://www.pjherbalclinic.online/blog',
    type: 'website',
  },
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
