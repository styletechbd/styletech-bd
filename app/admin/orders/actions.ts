
'use server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';

const allowedStatuses = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
] as const;

const MAX_STOCK = 10_000_000;

export async function updateOrderStatus(formData: FormData) {
  await requireAdmin();

  const orderNumber = String(formData.get('orderNumber') || '').trim();
  const status = String(formData.get('status') || '').trim();

  if (!orderNumber) {
    throw new Error('Order number is required.');
  }

  if (!allowedStatuses.includes(status as (typeof allowedStatuses)[number])) {
    throw new Error('Invalid order status.');
  }

  await prisma.$transaction(
    async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          orderNumber,
          brand: {
            slug: 'styletech-bd',
          },
        },
        include: {
          items: true,
        },
      });

      if (!order) {
        throw new Error('Order not found.');
      }

      const shouldDeduct =
        status === 'CONFIRMED' && !order.stockDeducted;

      const shouldRestore =
        status === 'CANCELLED' && order.stockDeducted;

      if (shouldDeduct && order.items.length === 0) {
        throw new Error('This order has no items to deduct.');
      }

      // CONFIRMED: Deduct stock exactly once.
      if (shouldDeduct) {
        for (const item of order.items) {
          if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
            throw new Error('Invalid order item quantity.');
          }

          const product = await tx.product.findFirst({
            where: {
              id: item.productId,
              brandId: order.brandId,
            },
            select: {
              id: true,
              name: true,
              stock: true,
            },
          });

          if (!product) {
            throw new Error(`Product not found: ${item.productName}`);
          }

          if (item.size) {
            const size = await tx.productSize.findFirst({
              where: {
                productId: product.id,
                value: item.size,
              },
            });

            if (!size) {
              throw new Error(
                `${product.name} - Size ${item.size} not found.`
              );
            }

            if (size.stock < item.quantity) {
              throw new Error(
                `${product.name} - Size ${item.size}: Insufficient stock. Available: ${size.stock}, Required: ${item.quantity}.`
              );
            }

            const previousStock = size.stock;
            const newStock = previousStock - item.quantity;

            await tx.productSize.update({
              where: { id: size.id },
              data: { stock: newStock },
            });

            const sizeTotal = await tx.productSize.aggregate({
              where: { productId: product.id },
              _sum: { stock: true },
            });

            await tx.product.update({
              where: { id: product.id },
              data: {
                stock: sizeTotal._sum.stock ?? 0,
              },
            });

            await tx.productStockMovement.create({
              data: {
                productId: product.id,
                productSizeId: size.id,
                type: 'ORDER_DEDUCT',
                quantity: -item.quantity,
                previousStock,
                newStock,
                note: `Order ${order.orderNumber}`,
              },
            });
          } else {
            if (product.stock < item.quantity) {
              throw new Error(
                `${product.name}: Insufficient stock. Available: ${product.stock}, Required: ${item.quantity}.`
              );
            }

            const previousStock = product.stock;
            const newStock = previousStock - item.quantity;

            await tx.product.update({
              where: { id: product.id },
              data: { stock: newStock },
            });

            await tx.productStockMovement.create({
              data: {
                productId: product.id,
                type: 'ORDER_DEDUCT',
                quantity: -item.quantity,
                previousStock,
                newStock,
                note: `Order ${order.orderNumber}`,
              },
            });
          }
        }
      }

      // CANCELLED: Restore previously deducted stock.
      if (shouldRestore) {
        for (const item of order.items) {
          const product = await tx.product.findFirst({
            where: {
              id: item.productId,
              brandId: order.brandId,
            },
            select: {
              id: true,
              name: true,
              stock: true,
            },
          });

          if (!product) {
            throw new Error(`Product not found: ${item.productName}`);
          }

          if (item.size) {
            // Recreate the size if it was removed after the order.
            let size = await tx.productSize.findFirst({
              where: {
                productId: product.id,
                value: item.size,
              },
            });

            if (!size) {
              size = await tx.productSize.create({
                data: {
                  productId: product.id,
                  value: item.size,
                  stock: 0,
                },
              });
            }

            const previousStock = size.stock;
            const newStock = previousStock + item.quantity;

            if (newStock > MAX_STOCK) {
              throw new Error('Restored stock quantity is too large.');
            }

            await tx.productSize.update({
              where: { id: size.id },
              data: { stock: newStock },
            });

            const sizeTotal = await tx.productSize.aggregate({
              where: { productId: product.id },
              _sum: { stock: true },
            });

            await tx.product.update({
              where: { id: product.id },
              data: {
                stock: sizeTotal._sum.stock ?? 0,
              },
            });

            await tx.productStockMovement.create({
              data: {
                productId: product.id,
                productSizeId: size.id,
                type: 'ORDER_RESTORE',
                quantity: item.quantity,
                previousStock,
                newStock,
                note: `Cancelled order ${order.orderNumber}`,
              },
            });
          } else {
            const previousStock = product.stock;
            const newStock = previousStock + item.quantity;

            if (newStock > MAX_STOCK) {
              throw new Error('Restored stock quantity is too large.');
            }

            await tx.product.update({
              where: { id: product.id },
              data: { stock: newStock },
            });

            await tx.productStockMovement.create({
              data: {
                productId: product.id,
                type: 'ORDER_RESTORE',
                quantity: item.quantity,
                previousStock,
                newStock,
                note: `Cancelled order ${order.orderNumber}`,
              },
            });
          }
        }
      }

      // Update order status and stock deduction flag atomically.
      await tx.order.update({
        where: {
          id: order.id,
        },
        data: {
          status,
          ...(shouldDeduct
            ? { stockDeducted: true }
            : shouldRestore
              ? { stockDeducted: false }
              : {}),
        },
      });
    },
    {
      isolationLevel: 'Serializable',
    }
  );

  revalidatePath('/admin');
  revalidatePath('/admin/orders');
  revalidatePath(`/admin/orders/${orderNumber}`);
  revalidatePath('/admin/inventory');
  revalidatePath('/');
  revalidatePath('/cart');
  revalidatePath('/checkout');
}
