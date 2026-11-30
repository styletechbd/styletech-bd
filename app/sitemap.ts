
import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

const SITE_URL = 'https://www.shopstyletech.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const brand = await prisma.brand.findUnique({
    where: {
      slug: 'styletech-bd',
    },
    select: {
      id: true,
    },
  });

  if (!brand) {
    return [];
  }

  const [products, categories, landingPages] = await Promise.all([
    prisma.product.findMany({
      where: {
        brandId: brand.id,
        isActive: true,
      },
      select: {
        slug: true,
        updatedAt: true,
      },
    }),

    prisma.category.findMany({
      where: {
        brandId: brand.id,
      },
      select: {
        slug: true,
      },
    }),

    prisma.landingPage.findMany({
      where: {
        brandId: brand.id,
        status: 'PUBLISHED',
      },
      select: {
        slug: true,
        updatedAt: true,
      },
    }),
  ]);

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },

    ...categories.map((category) => ({
      url: `${SITE_URL}/category/${category.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),

    ...products.map((product) => ({
      url: `${SITE_URL}/product/${product.slug}`,
      lastModified: product.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),

    ...landingPages.map((page) => ({
      url: `${SITE_URL}/campaign/${page.slug}`,
      lastModified: page.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
