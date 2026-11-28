
'use server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';

type StockOperation = 'ADD' | 'REMOVE' | 'SET';

const MAX_STOCK = 10_000_000;

function getStockInput(formData: FormData) {
  const operation = String(formData.get('operation') || '') as StockOperation;
  const quantity = Number(formData.get('quantity'));
  const note = String(formData.get('note') || '').trim();

  if (!['ADD', 'REMOVE', 'SET'].includes(operation)) {
    throw new Error('Invalid stock operation.');
  }

  if (
    !Number.isSafeInteger(quantity) ||
    quantity < (operation === 'SET' ? 0 : 1) ||
    quantity > MAX_STOCK
  ) {
    throw new Error('Please enter a valid stock quantity.');
  }

  if (note.length > 250) {
    throw new Error('Note cannot exceed 250 characters.');
  }

  return { operation, quantity, note };
}

function calculateNewStock(
  previousStock: number,
  operation: StockOperation,
  quantity: number
) {
  let newStock = previousStock;

  if (operation === 'ADD') {
    newStock += quantity;
  } else if (operation === 'REMOVE') {
    newStock -= quantity;
  } else {
    newStock = quantity;
  }

  if (newStock < 0) {
    throw new Error('Insufficient stock. Stock cannot be negative.');
  }

  if (newStock > MAX_STOCK) {
    throw new Error('Stock quantity is too large.');
  }

  return newStock;
}

function refreshInventoryPages() {
  revalidatePath('/admin/inventory');
  revalidatePath('/admin');
  revalidatePath('/');
  revalidatePath('/cart');
  revalidatePath('/checkout');
}

export async function updateProductStock(formData: FormData) {
  await requireAdmin();

  const productId = String(formData.get('productId') || '').trim();

  if (!productId) {
    throw new Error('Product ID is required.');
  }

  const { operation, quantity, note } = getStockInput(formData);

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    throw new Error('Brand not found.');
  }

  await prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: {
        id: productId,
        brandId: brand.id,
      },
      include: {
        sizes: {
          select: { id: true },
        },
      },
    });

    if (!product) {
      throw new Error('Product not found.');
    }

    if (product.sizes.length > 0) {
      throw new Error(
        'This product has sizes. Please update stock size by size.'
      );
    }

    const previousStock = product.stock;
    const newStock = calculateNewStock(
      previousStock,
      operation,
      quantity
    );

    await tx.product.update({
      where: { id: product.id },
      data: { stock: newStock },
    });

    await tx.productStockMovement.create({
      data: {
        productId: product.id,
        type: operation,
        quantity: newStock - previousStock,
        previousStock,
        newStock,
        note: note || null,
      },
    });
  });

  refreshInventoryPages();
}

export async function updateSizeStock(formData: FormData) {
  await requireAdmin();

  const productId = String(formData.get('productId') || '').trim();
  const productSizeId = String(
    formData.get('productSizeId') || ''
  ).trim();

  if (!productId || !productSizeId) {
    throw new Error('Product and size IDs are required.');
  }

  const { operation, quantity, note } = getStockInput(formData);

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    throw new Error('Brand not found.');
  }

  await prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: {
        id: productId,
        brandId: brand.id,
      },
      select: { id: true },
    });

    if (!product) {
      throw new Error('Product not found.');
    }

    const size = await tx.productSize.findFirst({
      where: {
        id: productSizeId,
        productId: product.id,
      },
    });

    if (!size) {
      throw new Error('Product size not found.');
    }

    const previousStock = size.stock;
    const newStock = calculateNewStock(
      previousStock,
      operation,
      quantity
    );

    await tx.productSize.update({
      where: { id: size.id },
      data: { stock: newStock },
    });

    const stockTotal = await tx.productSize.aggregate({
      where: { productId: product.id },
      _sum: { stock: true },
    });

    await tx.product.update({
      where: { id: product.id },
      data: {
        stock: stockTotal._sum.stock ?? 0,
      },
    });

    await tx.productStockMovement.create({
      data: {
        productId: product.id,
        productSizeId: size.id,
        type: operation,
        quantity: newStock - previousStock,
        previousStock,
        newStock,
        note: note || null,
      },
    });
  });

  refreshInventoryPages();
}
