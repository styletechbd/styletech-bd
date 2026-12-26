
'use server';

import { prisma } from '@/lib/prisma';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { randomUUID } from 'node:crypto';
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
  const heroStyle = String(formData.get('heroStyle') || 'IMAGE_BACKGROUND');
  const heroEyebrow = String(formData.get('heroEyebrow') || '').trim();
  const heroAlignment = String(formData.get('heroAlignment') || 'CENTER');
  const heroHeight = String(formData.get('heroHeight') || 'STANDARD');
  const heroOverlay = String(formData.get('heroOverlay') || 'MEDIUM');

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

  if (!['IMAGE_BACKGROUND', 'SPLIT'].includes(heroStyle)) throw new Error('Invalid hero banner style.');
  if (!['CENTER', 'LEFT'].includes(heroAlignment)) throw new Error('Invalid hero text alignment.');
  if (!['COMPACT', 'STANDARD', 'TALL'].includes(heroHeight)) throw new Error('Invalid hero banner height.');
  if (!['LIGHT', 'MEDIUM', 'DARK'].includes(heroOverlay)) throw new Error('Invalid hero image overlay.');

  const textFields = [
    heroTitle,
    heroSubtitle,
    heroEyebrow,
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
      brandId: true,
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


  const campaignBrandId = campaign.brandId;

  const allowedTypes: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  async function uploadHeroImage(fieldName: string, label: string, existingUrl: unknown) {
    const file = formData.get(fieldName);
    if (!(file instanceof File) || file.size === 0) return typeof existingUrl === 'string' ? existingUrl : '';
    if (file.size > 5 * 1024 * 1024 || !allowedTypes[file.type]) {
      throw new Error(`${label} must be JPG, PNG or WEBP and no larger than 5MB.`);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const validSignature =
      (file.type === 'image/jpeg' && buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
      (file.type === 'image/png' && buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (file.type === 'image/webp' && buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP');
    if (!validSignature) throw new Error(`Invalid ${label.toLowerCase()}.`);
    const filePath = `${campaignBrandId}/campaign-hero/${randomUUID()}.${allowedTypes[file.type]}`;
    const { error } = await supabaseAdmin.storage.from('product-images').upload(filePath, buffer, { contentType: file.type, upsert: false });
    if (error) throw new Error(error.message);
    return supabaseAdmin.storage.from('product-images').getPublicUrl(filePath).data.publicUrl;
  }

  const heroImageUrl = await uploadHeroImage('heroImage', 'Desktop hero image', previousContent.heroImageUrl);
  const mobileHeroImageUrl = await uploadHeroImage('mobileHeroImage', 'Mobile hero image', previousContent.mobileHeroImageUrl);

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
        heroEyebrow,
        heroAlignment,
        heroHeight,
        heroOverlay,
        buttonText,
        heroImageUrl,
        mobileHeroImageUrl,
        heroStyle,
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
