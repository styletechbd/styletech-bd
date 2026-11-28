
'use server';

import { prisma } from '@/lib/prisma';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';

const TOTAL_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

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

function makeSlug(name: string) {
  const base = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 45);

  return `${base || 'product'}-${Date.now().toString(36)}`;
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

async function removeUploadedImages(paths: string[]) {
  if (!paths.length) return;

  try {
    const { error } = await supabaseAdmin.storage
      .from('product-images')
      .remove(paths);

    if (error) {
      console.error('IMAGE CLEANUP ERROR:', error);
    }
  } catch (error) {
    console.error('IMAGE CLEANUP ERROR:', error);
  }
}

function getStoragePathFromPublicUrl(url: string, brandId: string) {
  try {
    const parsedUrl = new URL(url);
    const marker = '/storage/v1/object/public/product-images/';
    const markerIndex = parsedUrl.pathname.indexOf(marker);

    if (markerIndex === -1) return null;

    const path = decodeURIComponent(
      parsedUrl.pathname.slice(markerIndex + marker.length)
    );

    if (!path.startsWith(`${brandId}/`)) return null;

    return path;
  } catch {
    return null;
  }
}

async function cleanupOldProductImages(
  oldUrls: string[],
  brandId: string
) {
  const pathsToRemove: string[] = [];

  for (const url of Array.from(new Set(oldUrls))) {
    if (!url) continue;

    const path = getStoragePathFromPublicUrl(url, brandId);
    if (!path) continue;

    const [imageReference, productReference] = await Promise.all([
      prisma.productImage.findFirst({
        where: { url },
        select: { id: true },
      }),
      prisma.product.findFirst({
        where: { imageUrl: url },
        select: { id: true },
      }),
    ]);

    if (!imageReference && !productReference) {
      pathsToRemove.push(path);
    }
  }

  await removeUploadedImages(pathsToRemove);
}

export async function saveProduct(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();
  const name = String(formData.get('name') || '').trim();
  const sku = String(formData.get('sku') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const imageUrlInput = String(formData.get('imageUrl') || '').trim();
  const sizesInput = String(formData.get('sizes') || '');

  const sizes = Array.from(
    new Set(
      sizesInput
        .split(',')
        .map((size) => size.trim())
        .filter(Boolean)
    )
  );

  // Regular Price এবং Discount Percentage
  const regularPrice = Number(formData.get('regularPrice'));
  const discountPercent = Number(formData.get('discountPercent') || 0);

  // Discount অনুযায়ী Offer Price হিসাব
  const price =
    Number.isSafeInteger(regularPrice) &&
    Number.isSafeInteger(discountPercent)
      ? Math.round(
          (regularPrice * (100 - discountPercent)) / 100
        )
      : 0;

  const compareAtPrice =
    discountPercent > 0 ? regularPrice : null;

  const stock = Number(formData.get('stock'));
  const categoryId = String(formData.get('categoryId') || '').trim();
  const isActive = formData.get('isActive') === 'on';

  if (
    !name ||
    name.length > 200 ||
    sku.length > 100 ||
    description.length > 10000 ||
    !Number.isSafeInteger(regularPrice) ||
    regularPrice < 1 ||
    !Number.isSafeInteger(discountPercent) ||
    discountPercent < 0 ||
    discountPercent > 99 ||
    !Number.isSafeInteger(price) ||
    price < 1 ||
    !Number.isSafeInteger(stock) ||
    stock < 0 ||
    stock > 10000000
  ) {
    redirect('/admin/product?error=invalid');
  }

  if (sizes.length > 50 || sizes.some((size) => size.length > 50)) {
    redirect('/admin/product?error=sizes');
  }

  if (imageUrlInput && !/^https:\/\/[^\s]+$/i.test(imageUrlInput)) {
    redirect('/admin/product?error=upload');
  }

  const brand = await getDefaultBrand();

  const existingProduct = id
    ? await prisma.product.findFirst({
        where: {
          id,
          brandId: brand.id,
        },
        include: {
          images: {
            orderBy: { sortOrder: 'asc' },
          },
          sizes: {
            orderBy: { sortOrder: 'asc' },
          },
        },
      })
    : null;

  if (id && !existingProduct) {
    redirect('/admin/product?error=missing');
  }

  const currentImages = existingProduct
    ? (
        existingProduct.images.length
          ? existingProduct.images.map((image) => image.url)
          : existingProduct.imageUrl
            ? [existingProduct.imageUrl]
            : []
      ).slice(0, TOTAL_IMAGES)
    : [];

  // পাঁচটি আলাদা Image Input: imageFile_0 থেকে imageFile_4
  const slotFiles: (File | null)[] = Array.from(
    { length: TOTAL_IMAGES },
    (_, index) => {
      const value = formData.get(`imageFile_${index}`);
      return value instanceof File && value.size > 0 ? value : null;
    }
  );

  for (const file of slotFiles) {
    if (
      file &&
      (file.size > MAX_FILE_SIZE || !allowedTypes[file.type])
    ) {
      redirect('/admin/product?error=upload');
    }
  }

  const plannedImages = Array.from(
    { length: TOTAL_IMAGES },
    (_, index) =>
      slotFiles[index]
        ? 'replacement'
        : currentImages[index] || (index === 0 ? imageUrlInput : '')
  );

  if (plannedImages.some((image) => !image)) {
    redirect('/admin/product?error=images');
  }

  let validCategoryId: string | null = null;

  if (categoryId) {
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        brandId: brand.id,
      },
      select: { id: true },
    });

    if (!category) {
      redirect('/admin/product?error=category');
    }

    validCategoryId = category.id;
  }

  const uploadedImages: { url: string; path: string }[] = [];
  const finalImageUrls: string[] = [];

  const oldImageUrls = existingProduct
    ? [
        ...existingProduct.images.map((image) => image.url),
        ...(existingProduct.imageUrl ? [existingProduct.imageUrl] : []),
      ]
    : [];

  try {
    for (let index = 0; index < TOTAL_IMAGES; index++) {
      const file = slotFiles[index];

      if (!file) {
        const keptUrl =
          currentImages[index] ||
          (index === 0 ? imageUrlInput : '');

        finalImageUrls.push(keptUrl);
        continue;
      }

      const extension = allowedTypes[file.type];
      const buffer = Buffer.from(await file.arrayBuffer());

      if (!isValidImageSignature(buffer, file.type)) {
        throw new Error(`Invalid image file in slot ${index + 1}.`);
      }

      const filePath = `${brand.id}/${randomUUID()}.${extension}`;

      const { error: uploadError } = await supabaseAdmin.storage
        .from('product-images')
        .upload(filePath, buffer, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data } = supabaseAdmin.storage
        .from('product-images')
        .getPublicUrl(filePath);

      uploadedImages.push({
        url: data.publicUrl,
        path: filePath,
      });

      finalImageUrls.push(data.publicUrl);
    }

    if (
      finalImageUrls.length !== TOTAL_IMAGES ||
      finalImageUrls.some((url) => !url)
    ) {
      throw new Error('Exactly five product images are required.');
    }

    if (existingProduct) {
      await prisma.$transaction(async (tx) => {
        const existingSizes = existingProduct.sizes;

        const removedSizes = existingSizes.filter(
          (oldSize) => !sizes.includes(oldSize.value)
        );

        // Stock থাকা Size সরানো যাবে না
        if (removedSizes.some((size) => size.stock > 0)) {
          throw new Error(
            'Please set removed size stock to zero before removing it.'
          );
        }

        // পুরোনো Product Stock থাকলে Size যোগ করার আগে সেটি ম্যানেজ করতে হবে
        if (
          existingSizes.length === 0 &&
          sizes.length > 0 &&
          existingProduct.stock > 0
        ) {
          throw new Error(
            'Please manage existing product stock before adding sizes.'
          );
        }

        // আগের Size সংরক্ষণ এবং নতুন Size তৈরি
        for (let index = 0; index < sizes.length; index++) {
          const value = sizes[index];

          const oldSize = existingSizes.find(
            (item) => item.value === value
          );

          if (oldSize) {
            await tx.productSize.update({
              where: { id: oldSize.id },
              data: { sortOrder: index },
            });
          } else {
            await tx.productSize.create({
              data: {
                productId: existingProduct.id,
                value,
                sortOrder: index,
                stock: 0,
              },
            });
          }
        }

        // শুধু বাদ দেওয়া এবং শূন্য Stock-এর Size মুছে ফেলা
        if (removedSizes.length > 0) {
          await tx.productSize.deleteMany({
            where: {
              id: {
                in: removedSizes.map((size) => size.id),
              },
              productId: existingProduct.id,
              stock: 0,
            },
          });
        }

        // Size Stock-এর মোট হিসাব
        const sizeStock = await tx.productSize.aggregate({
          where: { productId: existingProduct.id },
          _sum: { stock: true },
        });

        const finalStock = sizes.length
          ? sizeStock._sum.stock ?? 0
          : stock;

        await tx.product.update({
          where: { id: existingProduct.id },
          data: {
            name,
            sku: sku || null,
            description: description || null,
            imageUrl: finalImageUrls[0],
            price,
            compareAtPrice,
            stock: finalStock,
            categoryId: validCategoryId,
            isActive,
          },
        });

        await tx.productImage.deleteMany({
          where: { productId: existingProduct.id },
        });

        await tx.productImage.createMany({
          data: finalImageUrls.map((url, index) => ({
            productId: existingProduct.id,
            url,
            sortOrder: index,
          })),
        });
      });
    } else {
      await prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
          data: {
            brandId: brand.id,
            name,
            slug: makeSlug(name),
            sku: sku || null,
            description: description || null,
            imageUrl: finalImageUrls[0],
            price,
            compareAtPrice,

            // Size থাকলে Product Stock শূন্য থাকবে।
            // Size না থাকলে ফর্মের Stock ব্যবহার হবে।
            stock: sizes.length ? 0 : stock,

            categoryId: validCategoryId,
            isActive,
          },
        });

        if (sizes.length) {
          await tx.productSize.createMany({
            data: sizes.map((value, index) => ({
              productId: product.id,
              value,
              sortOrder: index,
              stock: 0,
            })),
          });
        }

        await tx.productImage.createMany({
          data: finalImageUrls.map((url, index) => ({
            productId: product.id,
            url,
            sortOrder: index,
          })),
        });
      });
    }
  } catch (error) {
    console.error('SAVE PRODUCT ERROR:', error);

    await removeUploadedImages(
      uploadedImages.map((image) => image.path)
    );

    redirect('/admin/product?error=save');
  }

  if (oldImageUrls.length) {
    try {
      await cleanupOldProductImages(oldImageUrls, brand.id);
    } catch (error) {
      console.error('OLD IMAGE CLEANUP ERROR:', error);
    }
  }

  revalidatePath('/');
  revalidatePath('/admin/product');
  revalidatePath('/admin');
  revalidatePath('/admin/inventory');
  revalidatePath('/cart');
  revalidatePath('/checkout');

  redirect('/admin/product?saved=1');
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();

  if (!id) {
    redirect('/admin/product?error=missing');
  }

  const brand = await getDefaultBrand();

  const existing = await prisma.product.findFirst({
    where: {
      id,
      brandId: brand.id,
    },
    include: {
      _count: {
        select: {
          orderItems: true,
        },
      },
    },
  });

  if (!existing) {
    redirect('/admin/product?error=missing');
  }

  if (existing._count.orderItems > 0) {
    await prisma.product.update({
      where: { id: existing.id },
      data: { isActive: false },
    });

    revalidatePath('/admin/product');
    revalidatePath('/');
    revalidatePath('/admin/inventory');

    redirect('/admin/product?archived=1');
  }

  await prisma.product.delete({
    where: { id: existing.id },
  });

  revalidatePath('/admin/product');
  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath('/admin/inventory');

  redirect('/admin/product?deleted=1');
}
