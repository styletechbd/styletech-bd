
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import CampaignLandingClient from './campaign-landing-client';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ slug: string }>;
};

function getStringArray(value: unknown, key: string): string[] {
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    key in value
  ) {
    const result = (value as Record<string, unknown>)[key];

    if (Array.isArray(result)) {
      return result.filter(
        (item): item is string => typeof item === 'string'
      );
    }
  }

  return [];
}

export default async function CampaignLandingPage({
  params,
}: PageProps) {
  const { slug } = await params;

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
  });

  if (!brand) notFound();

  const campaign = await prisma.landingPage.findFirst({
    where: {
      slug,
      brandId: brand.id,
      status: 'PUBLISHED',
    },
    include: {
      product: {
        include: {
          category: true,
          images: {
            orderBy: { sortOrder: 'asc' },
          },
          sizes: {
            orderBy: { sortOrder: 'asc' },
          },
        },
      },
    },
  });

  if (!campaign || !campaign.product) notFound();

  const product = campaign.product;

  const relatedProducts = await prisma.product.findMany({
    where: {
      brandId: brand.id,
      isActive: true,
      id: { not: product.id },
      ...(product.categoryId ? { categoryId: product.categoryId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 4,
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      imageUrl: true,
      categoryId: true,
    },
  });

  const savedGalleryIds = getStringArray(
    campaign.content,
    'galleryImageIds'
  );

  const orderedImages = savedGalleryIds.length
    ? savedGalleryIds
        .map((id) => product.images.find((image) => image.id === id))
        .filter((image) => image !== undefined)
        .map((image) => image.url)
    : product.images.map((image) => image.url);

  const images = Array.from(
    new Set([
      ...orderedImages,
      ...(product.imageUrl ? [product.imageUrl] : []),
    ])
  );

  return (
    <CampaignLandingClient
      campaign={{
        id: campaign.id,
        title: campaign.title,
        slug: campaign.slug,
        content: campaign.content,
      }}
      relatedProducts={relatedProducts}
      product={{
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: product.price,
        compareAtPrice: product.compareAtPrice,
        stock: product.stock,
        sku: product.sku,
        categoryName: product.category?.name || 'NORASHA Collection',
        images,
        sizes: product.sizes.map((size) => size.value),
      }}
      brandName="NORASHA"
      logoUrl={brand.logoUrl}
      footerText={brand.footerText || brand.tagline}
      contactEmail={brand.contactEmail}
      contactAddress={brand.contactAddress}
      whatsappPhone={process.env.NORASHA_WHATSAPP_NUMBER || '8801601748748'}
    />
  );
}
