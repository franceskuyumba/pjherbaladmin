import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import ProductDetailClient from './ProductDetailClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from('products')
    .select('name, description, image_url, category, price')
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (!data) {
    return {
      title: 'Product Not Found | PJHERBAL CLINIC',
    };
  }

  const title = `${data.name} | PJHERBAL CLINIC`;
  const description = data.description
    ? data.description.slice(0, 160)
    : `Buy ${data.name} – ${data.category} herbal supplement from PJHERBAL CLINIC. TZS ${Number(data.price).toLocaleString()}. Free delivery across Tanzania.`;
  const imageUrl = data.image_url || '/assets/images/app_logo.png';
  const siteUrl = 'https://www.pjherbalclinic.online';

  return {
    title,
    description,
    alternates: { canonical: `${siteUrl}/product/${encodeURIComponent(slug)}` },
    openGraph: {
      type: 'website',
      url: `${siteUrl}/product/${slug}`,
      title,
      description,
      images: [{ url: imageUrl, width: 800, height: 800, alt: `${data.name} – PJHERBAL herbal supplement` }],
      siteName: 'PJHERBAL CLINIC',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return <ProductDetailClient slug={slug} />;
}
