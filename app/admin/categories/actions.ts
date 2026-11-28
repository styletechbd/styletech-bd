
'use server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

async function getDefaultBrand() {
  return prisma.brand.upsert({
    where: { slug: 'styletech-bd' },
    update: {},
    create: { name: 'StyleTech BD', slug: 'styletech-bd' },
  });
}

function makeSlug(name: string) {
  const base = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return `${base || 'category'}-${Date.now().toString(36)}`;
}

export async function createCategory(formData: FormData) {
  // Verify Admin before creating a category.
  await requireAdmin();

  const name = String(formData.get('name') || '').trim();

  if (!name) redirect('/admin/categories?error=empty');

  const brand = await getDefaultBrand();

  await prisma.category.create({
    data: {
      name,
      slug: makeSlug(name),
      brandId: brand.id,
    },
  });

  revalidatePath('/admin/categories');
  revalidatePath('/admin/product');
  revalidatePath('/admin');

  redirect('/admin/categories?saved=1');
}

export async function updateCategory(formData: FormData) {
  // Verify Admin before updating a category.
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();
  const name = String(formData.get('name') || '').trim();

  if (!id || !name) redirect('/admin/categories?error=invalid');

  const brand = await getDefaultBrand();

  await prisma.category.updateMany({
    where: { id, brandId: brand.id },
    data: {
      name,
      slug: makeSlug(name),
    },
  });

  revalidatePath('/admin/categories');
  revalidatePath('/admin/product');
  revalidatePath('/admin');

  redirect('/admin/categories?updated=1');
}

export async function deleteCategory(formData: FormData) {
  // Verify Admin before deleting a category.
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();

  if (!id) redirect('/admin/categories?error=missing');

  const brand = await getDefaultBrand();

  const category = await prisma.category.findFirst({
    where: { id, brandId: brand.id },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });

  if (category?._count.products) {
    redirect('/admin/categories?error=has-products');
  }

  await prisma.category.deleteMany({
    where: { id, brandId: brand.id },
  });

  revalidatePath('/admin/categories');
  revalidatePath('/admin/product');

  redirect('/admin/categories?deleted=1');
}
