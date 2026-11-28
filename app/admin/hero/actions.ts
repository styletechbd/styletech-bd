
'use server';

import { prisma } from '@/lib/prisma';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';

const BUCKET_NAME = 'product-images';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const allowedTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const allowedSlideTypes = [
  'NEW_ARRIVALS',
  'FLASH_SALE',
  'SPECIAL_OFFER',
];

const allowedAnimations = [
  'PREMIUM',
  'FADE',
  'SLIDE',
  'ZOOM',
];

async function getBrand() {
  return prisma.brand.upsert({
    where: { slug: 'styletech-bd' },
    update: {},
    create: {
      name: 'StyleTech BD',
      slug: 'styletech-bd',
    },
    select: {
      id: true,
    },
  });
}

function isValidImageSignature(buffer: Buffer, type: string) {
  if (type === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (type === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      )
    );
  }

  if (type === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }

  return false;
}

async function uploadHeroImage(file: File, brandId: string) {
  if (
    file.size <= 0 ||
    file.size > MAX_IMAGE_SIZE ||
    !allowedTypes[file.type]
  ) {
    throw new Error('Invalid image file. Maximum size is 5MB.');
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (!isValidImageSignature(buffer, file.type)) {
    throw new Error('Invalid image format.');
  }

  const extension = allowedTypes[file.type];
  const filePath = `${brandId}/hero/${randomUUID()}.${extension}`;

  const { error } = await supabaseAdmin.storage
    .from(BUCKET_NAME)
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabaseAdmin.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return {
    publicUrl: data.publicUrl,
    path: filePath,
  };
}

function getOptionalDate(value: FormDataEntryValue | null) {
  const text = String(value || '').trim();

  if (!text) return null;

  const date = new Date(text);

  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date.');
  }

  return date;
}

function isValidButtonLink(value: string) {
  if (!value) return true;

  if (value.startsWith('/') && !value.startsWith('//')) {
    return true;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function saveHeroSettings(formData: FormData) {
  await requireAdmin();

  const heroEnabled = formData.get('heroEnabled') === 'on';
  const heroAutoplay = formData.get('heroAutoplay') === 'on';

  const heroMode = String(
    formData.get('heroMode') || 'MANUAL'
  );

  const heroAnimation = String(
    formData.get('heroAnimation') || 'PREMIUM'
  );

  const heroInterval = Number(
    formData.get('heroInterval') || 5000
  );

  if (
    !['MANUAL', 'AUTOMATIC'].includes(heroMode) ||
    !allowedAnimations.includes(heroAnimation) ||
    !Number.isInteger(heroInterval) ||
    heroInterval < 3000 ||
    heroInterval > 15000
  ) {
    redirect('/admin/hero?error=invalid');
  }

  const brand = await getBrand();

  await prisma.brand.update({
    where: { id: brand.id },
    data: {
      heroEnabled,
      heroMode,
      heroAutoplay,
      heroInterval,
      heroAnimation,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin/hero');

  redirect('/admin/hero?saved=1');
}

export async function saveHeroSlide(formData: FormData) {
  await requireAdmin();

  const brand = await getBrand();

  const id = String(formData.get('id') || '').trim();
  const type = String(formData.get('type') || 'NEW_ARRIVALS');
  const title = String(formData.get('title') || '').trim();
  const subtitle = String(formData.get('subtitle') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const buttonText = String(formData.get('buttonText') || '').trim();
  const buttonLink = String(formData.get('buttonLink') || '').trim();
  const productId = String(formData.get('productId') || '').trim();

  const sortOrder = Number(formData.get('sortOrder') || 0);
  const isActive = formData.get('isActive') === 'on';

  const existingImageUrl = String(
    formData.get('existingImageUrl') || ''
  ).trim();

  if (
    !allowedSlideTypes.includes(type) ||
    !title ||
    title.length > 150 ||
    subtitle.length > 250 ||
    description.length > 3000 ||
    buttonText.length > 60 ||
    !Number.isInteger(sortOrder) ||
    sortOrder < 0 ||
    sortOrder > 10000 ||
    !isValidButtonLink(buttonLink)
  ) {
    redirect('/admin/hero?error=invalid');
  }

  if (productId) {
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        brandId: brand.id,
      },
      select: { id: true },
    });

    if (!product) {
      redirect('/admin/hero?error=product');
    }
  }

  if (id) {
    const existingSlide = await prisma.heroSlide.findFirst({
      where: {
        id,
        brandId: brand.id,
      },
      select: { id: true },
    });

    if (!existingSlide) {
      redirect('/admin/hero?error=notfound');
    }
  }

  let startsAt: Date | null;
  let endsAt: Date | null;

  try {
    startsAt = getOptionalDate(formData.get('startsAt'));
    endsAt = getOptionalDate(formData.get('endsAt'));
  } catch {
    redirect('/admin/hero?error=date');
  }

  if (startsAt && endsAt && endsAt <= startsAt) {
    redirect('/admin/hero?error=date');
  }

  const imageFile = formData.get('imageFile');

  let imageUrl = existingImageUrl || null;
  let uploadedPath: string | null = null;

  try {
    if (imageFile instanceof File && imageFile.size > 0) {
      const uploaded = await uploadHeroImage(imageFile, brand.id);

      imageUrl = uploaded.publicUrl;
      uploadedPath = uploaded.path;
    }

    const data = {
      type,
      title,
      subtitle: subtitle || null,
      description: description || null,
      buttonText: buttonText || null,
      buttonLink: buttonLink || null,
      imageUrl,
      productId: productId || null,
      sortOrder,
      isActive,
      startsAt,
      endsAt,
    };

    if (id) {
      await prisma.heroSlide.update({
        where: { id },
        data,
      });
    } else {
      await prisma.heroSlide.create({
        data: {
          ...data,
          brandId: brand.id,
        },
      });
    }
  } catch (error) {
    console.error('SAVE HERO SLIDE ERROR:', error);

    if (uploadedPath) {
      await supabaseAdmin.storage
        .from(BUCKET_NAME)
        .remove([uploadedPath]);
    }

    redirect('/admin/hero?error=save');
  }

  revalidatePath('/');
  revalidatePath('/admin/hero');

  redirect('/admin/hero?saved=1');
}

export async function deleteHeroSlide(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();

  if (!id) {
    redirect('/admin/hero?error=invalid');
  }

  const brand = await getBrand();

  const slide = await prisma.heroSlide.findFirst({
    where: {
      id,
      brandId: brand.id,
    },
    select: {
      id: true,
    },
  });

  if (!slide) {
    redirect('/admin/hero?error=notfound');
  }

  await prisma.heroSlide.delete({
    where: { id: slide.id },
  });

  revalidatePath('/');
  revalidatePath('/admin/hero');

  redirect('/admin/hero?deleted=1');
}
