
'use server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function saveCampaignContent(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();

  const title = String(formData.get('title') || '').trim();
  const heroTitle = String(formData.get('heroTitle') || '').trim();
  const heroSubtitle = String(formData.get('heroSubtitle') || '').trim();
  const buttonText = String(formData.get('buttonText') || '').trim();

  const material = String(formData.get('material') || '').trim();
  const design = String(formData.get('design') || '').trim();
  const comfort = String(formData.get('comfort') || '').trim();
  const sole = String(formData.get('sole') || '').trim();
  const quality = String(formData.get('quality') || '').trim();

  const sizeGuideTitle = String(
    formData.get('sizeGuideTitle') || ''
  ).trim();

  const sizeGuideDescription = String(
    formData.get('sizeGuideDescription') || ''
  ).trim();

  if (!id) {
    throw new Error('Campaign ID is required.');
  }

  if (title.length < 3 || title.length > 100) {
    throw new Error('Campaign name must be between 3 and 100 characters.');
  }

  const textFields = [
    heroTitle,
    heroSubtitle,
    buttonText,
    material,
    design,
    comfort,
    sole,
    quality,
    sizeGuideTitle,
    sizeGuideDescription,
  ];

  if (textFields.some((value) => value.length > 1000)) {
    throw new Error('One or more fields are too long.');
  }

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    throw new Error('StyleTech BD brand not found.');
  }

  const campaign = await prisma.landingPage.findFirst({
    where: {
      id,
      brandId: brand.id,
    },
    select: {
      id: true,
      content: true,
    },
  });

  if (!campaign) {
    throw new Error('Campaign not found.');
  }

  const previousContent =
    campaign.content &&
    typeof campaign.content === 'object' &&
    !Array.isArray(campaign.content)
      ? campaign.content
      : {};

  await prisma.landingPage.update({
    where: {
      id: campaign.id,
    },
    data: {
      title,
      content: {
        ...previousContent,
        theme: 'WHITE_LUXURY_GLASSMORPHISM',
        version: 1,
        heroTitle,
        heroSubtitle,
        buttonText,
        productDetails: {
          material,
          design,
          comfort,
          sole,
          quality,
        },
        sizeGuide: {
          title: sizeGuideTitle,
          description: sizeGuideDescription,
        },
      },
    },
  });

  revalidatePath('/admin/landing-pages');
  revalidatePath(`/admin/landing-pages/${id}/edit`);

  redirect(`/admin/landing-pages/${id}/edit`);
}

export async function saveCampaignGallery(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();
  const rawImageIds = String(formData.get('imageIds') || '');

  if (!id || rawImageIds.length > 5000) {
    throw new Error('Invalid campaign gallery data.');
  }

  let imageIds: unknown;

  try {
    imageIds = JSON.parse(rawImageIds);
  } catch {
    throw new Error('Invalid image selection.');
  }

  if (
    !Array.isArray(imageIds) ||
    imageIds.length < 1 ||
    imageIds.length > 5 ||
    imageIds.some((item) => typeof item !== 'string') ||
    new Set(imageIds).size !== imageIds.length
  ) {
    throw new Error('Select between 1 and 5 unique images.');
  }

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    throw new Error('StyleTech BD brand not found.');
  }

  const campaign = await prisma.landingPage.findFirst({
    where: {
      id,
      brandId: brand.id,
    },
    select: {
      id: true,
      productId: true,
      content: true,
    },
  });

  if (!campaign || !campaign.productId) {
    throw new Error('Campaign product not found.');
  }

  const productImages = await prisma.productImage.findMany({
    where: {
      productId: campaign.productId,
    },
    select: {
      id: true,
    },
  });

  const validImageIds = new Set(
    productImages.map((image) => image.id)
  );

  if (imageIds.some((imageId) => !validImageIds.has(imageId))) {
    throw new Error('One or more selected images are invalid.');
  }

  const previousContent =
    campaign.content &&
    typeof campaign.content === 'object' &&
    !Array.isArray(campaign.content)
      ? campaign.content
      : {};

  await prisma.landingPage.update({
    where: {
      id: campaign.id,
    },
    data: {
      content: {
        ...previousContent,
        galleryImageIds: imageIds,
      },
    },
  });

  revalidatePath(`/admin/landing-pages/${id}/edit`);
  revalidatePath('/admin/landing-pages');

  redirect(`/admin/landing-pages/${id}/edit`);
}
