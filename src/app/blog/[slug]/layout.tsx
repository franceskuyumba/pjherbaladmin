import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';

interface BlogLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogLayoutProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from('blog_posts')
    .select('title, excerpt, cover_image_url, published_at, status')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (!data) {
    return { title: 'Article Not Found', robots: { index: false, follow: true } };
  }

  const title = data.title;
  const description = (data.excerpt || 'Read herbal wellness education and product information from PJHERBAL CLINIC.').slice(0, 160);
  const canonical = `/blog/${encodeURIComponent(slug)}`;
  const image = data.cover_image_url || '/assets/images/app_logo.png';

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      title,
      description,
      url: `https://www.pjherbalclinic.online${canonical}`,
      images: [{ url: image, alt: title }],
      publishedTime: data.published_at || undefined,
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default function BlogPostLayout({ children }: BlogLayoutProps) {
  return children;
}
