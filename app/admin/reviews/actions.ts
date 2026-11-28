
'use server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

async function getDefaultBrand() {
  return prisma.brand.upsert({
    where: { slug: 'styletech-bd' },
    update: {},
    create: {
      name: 'StyleTech BD',
      slug: 'styletech-bd',
    },
  });
}

function refreshReviewPages() {
  revalidatePath('/');
  revalidatePath('/admin/reviews');
  revalidatePath('/admin');
}

export async function saveReview(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();
  const customerName = String(formData.get('customerName') || '').trim();
  const customerLocation = String(formData.get('customerLocation') || '').trim();
  const title = String(formData.get('title') || '').trim();
  const comment = String(formData.get('comment') || '').trim();
  const customerImage = String(formData.get('customerImage') || '').trim();
  const productId = String(formData.get('productId') || '').trim();

  const rating = Number(formData.get('rating'));
  const sortOrder = Number(formData.get('sortOrder') || 0);

  const isPublished = formData.get('isPublished') === 'on';
  const isFeatured = formData.get('isFeatured') === 'on';

  if (
    !customerName ||
    customerName.length > 120 ||
    customerLocation.length > 120 ||
    title.length > 200 ||
    !comment ||
    comment.length > 5000 ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    !Number.isSafeInteger(sortOrder) ||
    sortOrder < 0 ||
    sortOrder > 100000
  ) {
    redirect('/admin/reviews?error=invalid');
  }

  if (
    customerImage &&
    !/^https:\/\/[^\s]+$/i.test(customerImage)
  ) {
    redirect('/admin/reviews?error=image');
  }

  const brand = await getDefaultBrand();

  let validProductId: string | null = null;

  if (productId) {
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        brandId: brand.id,
      },
      select: { id: true },
    });

    if (!product) {
      redirect('/admin/reviews?error=product');
    }

    validProductId = product.id;
  }

  const data = {
    customerName,
    customerLocation: customerLocation || null,
    title: title || null,
    comment,
    customerImage: customerImage || null,
    productId: validProductId,
    rating,
    isPublished,
    isFeatured,
    sortOrder,
  };

  if (id) {
    const existing = await prisma.review.findFirst({
      where: {
        id,
        brandId: brand.id,
      },
      select: { id: true },
    });

    if (!existing) {
      redirect('/admin/reviews?error=missing');
    }

    await prisma.review.update({
      where: { id: existing.id },
      data,
    });
  } else {
    await prisma.review.create({
      data: {
        ...data,
        brandId: brand.id,
      },
    });
  }

  refreshReviewPages();

  redirect('/admin/reviews?saved=1');
}

export async function toggleReviewPublished(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();

  if (!id) {
    redirect('/admin/reviews?error=missing');
  }

  const brand = await getDefaultBrand();

  const review = await prisma.review.findFirst({
    where: {
      id,
      brandId: brand.id,
    },
    select: {
      id: true,
      isPublished: true,
    },
  });

  if (!review) {
    redirect('/admin/reviews?error=missing');
  }

  await prisma.review.update({
    where: { id: review.id },
    data: {
      isPublished: !review.isPublished,
    },
  });

  refreshReviewPages();

  redirect('/admin/reviews?updated=1');
}

export async function toggleReviewFeatured(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();

  if (!id) {
    redirect('/admin/reviews?error=missing');
  }

  const brand = await getDefaultBrand();

  const review = await prisma.review.findFirst({
    where: {
      id,
      brandId: brand.id,
    },
    select: {
      id: true,
      isFeatured: true,
    },
  });

  if (!review) {
    redirect('/admin/reviews?error=missing');
  }

  await prisma.review.update({
    where: { id: review.id },
    data: {
      isFeatured: !review.isFeatured,
    },
  });

  refreshReviewPages();

  redirect('/admin/reviews?updated=1');
}

export async function deleteReview(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();

  if (!id) {
    redirect('/admin/reviews?error=missing');
  }

  const brand = await getDefaultBrand();

  const review = await prisma.review.findFirst({
    where: {
      id,
      brandId: brand.id,
    },
    select: { id: true },
  });

  if (!review) {
    redirect('/admin/reviews?error=missing');
  }

  await prisma.review.delete({
    where: { id: review.id },
  });

  refreshReviewPages();

  redirect('/admin/reviews?deleted=1');
}
