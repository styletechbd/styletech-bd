
'use server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

export async function createLandingPage(formData: FormData) {
  // Admin authentication
  await requireAdmin();

  const title = String(formData.get('title') || '').trim();
  const productId = String(formData.get('productId') || '').trim();

  if (title.length < 3 || title.length > 100) {
    throw new Error('Campaign name must be between 3 and 100 characters.');
  }

  if (!productId) {
    throw new Error('Please select a product.');
  }

  // Find StyleTech BD brand
  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    throw new Error('StyleTech BD brand not found.');
  }

  // Verify selected product belongs to this brand
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      brandId: brand.id,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
    },
  });

  if (!product) {
    throw new Error('Selected product is not available.');
  }

  // Generate a unique URL slug
  const baseSlug =
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 70) || 'campaign';

  let slug = baseSlug;
  let counter = 1;

  while (
    await prisma.landingPage.findFirst({
      where: {
        brandId: brand.id,
        slug,
      },
      select: { id: true },
    })
  ) {
    counter++;
    slug = `${baseSlug}-${counter}`;
  }

  // Create campaign as Draft
  await prisma.landingPage.create({
    data: {
      brandId: brand.id,
      productId: product.id,
      title,
      slug,
      status: 'DRAFT',
      content: {
        theme: 'WHITE_LUXURY_GLASSMORPHISM',
        version: 1,
        productName: product.name,
        sections: {
          hero: true,
          gallery: true,
          productDetails: true,
          sizeGuide: true,
          benefits: true,
          deliveryInformation: true,
          orderForm: true,
        },
      },
    },
  });

  revalidatePath('/admin/landing-pages');

  redirect('/admin/landing-pages');
}
