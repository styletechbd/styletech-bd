
import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import {
  BANGLADESH_DISTRICTS,
  getDeliveryZone,
} from '@/lib/bangladesh-districts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type CheckoutItem = {
  productId: string;
  quantity: number;
  size: string | null;
};

const MAX_BODY_SIZE = 100 * 1024;
const RATE_LIMIT_WINDOW = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 20;

const rateLimitStore = new Map<
  string,
  { count: number; resetAt: number }
>();

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        'Cache-Control': 'no-store, private',
      },
    }
  );
}

function normalizePhone(phone: string) {
  const bengaliDigits = '০১২৩৪৫৬৭৮৯';

  return phone
    .replace(/[০-৯]/g, (digit) =>
      String(bengaliDigits.indexOf(digit))
    )
    .replace(/\D/g, '');
}

function getClientIp(request: Request) {
  const forwardedFor =
    request.headers.get('x-forwarded-for');

  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim().slice(0, 100);
  }

  return (
    request.headers.get('x-real-ip')?.trim().slice(0, 100) ||
    'unknown'
  );
}

function checkRateLimit(ip: string) {
  const now = Date.now();

  for (const [key, value] of rateLimitStore) {
    if (value.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }

  const current = rateLimitStore.get(ip);

  if (!current || current.resetAt <= now) {
    rateLimitStore.set(ip, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW,
    });

    return false;
  }

  if (current.count >= RATE_LIMIT_MAX) {
    return true;
  }

  current.count += 1;
  return false;
}

async function readRequestBody(request: Request) {
  if (!request.body) {
    throw new Error('INVALID_BODY');
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalSize = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalSize += value.byteLength;

      if (totalSize > MAX_BODY_SIZE) {
        await reader.cancel();
        throw new Error('BODY_TOO_LARGE');
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalSize);
  let offset = 0;

  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder().decode(combined);
}

// Google Sheets-এ অর্ডার পাঠানো।
async function syncOrderToGoogleSheets(
  order: {
    orderNumber: string;
    createdAt: Date;
    subtotal: number;
    deliveryCharge: number;
    total: number;
    paymentMethod: string;
    status: string;
    source: string;
    customer: {
      name: string;
      phone: string;
      district: string | null;
      area: string | null;
      address: string | null;
    };
    items: {
      productName: string;
      quantity: number;
      size: string | null;
    }[];
  },
  discount: number
) {
  const webhookUrl =
    process.env.GOOGLE_SHEETS_WEBHOOK_URL;

  const webhookSecret =
    process.env.GOOGLE_SHEETS_WEBHOOK_SECRET;

  if (!webhookUrl || !webhookSecret) {
    console.error(
      'Google Sheets sync skipped: environment variables missing.'
    );
    return;
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token: webhookSecret,
        orderNumber: order.orderNumber,
        orderDate: order.createdAt.toISOString(),
        customerName: order.customer.name,
        phone: order.customer.phone,
        address: [
          order.customer.district,
          order.customer.area,
          order.customer.address,
        ].filter(Boolean).join(', '),
        products: order.items.map((item) => ({
          name:
            item.productName +
            (item.size ? ` (Size: ${item.size})` : ''),
          quantity: item.quantity,
        })),
        subtotal: order.subtotal,
        discount,
        deliveryCharge: order.deliveryCharge,
        total: order.total,
        paymentMethod: order.paymentMethod,
        status: order.status,
        source: order.source,
      }),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });

    const result = await response.json().catch(() => null);

    if (!response.ok || result?.success !== true) {
      console.error(
        'Google Sheets sync failed:',
        result?.message || `HTTP ${response.status}`
      );
      return;
    }

    console.log(
      'Google Sheets order sync successful:',
      order.orderNumber
    );
  } catch (error) {
    console.error(
      'Google Sheets sync error:',
      error instanceof Error ? error.message : 'Unknown error'
    );
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);

    if (checkRateLimit(ip)) {
      return errorResponse(
        'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
        429
      );
    }

    const contentLength = Number(
      request.headers.get('content-length') || 0
    );

    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_BODY_SIZE
    ) {
      return errorResponse('অনুরোধটি অনেক বড়।', 413);
    }

    let bodyText: string;

    try {
      bodyText = await readRequestBody(request);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'BODY_TOO_LARGE'
      ) {
        return errorResponse('অনুরোধটি অনেক বড়।', 413);
      }

      return errorResponse('সঠিক Request পাঠান।', 400);
    }

    let parsedBody: unknown;

    try {
      parsedBody = JSON.parse(bodyText);
    } catch {
      return errorResponse('সঠিক Request পাঠান।', 400);
    }

    if (
      !parsedBody ||
      typeof parsedBody !== 'object' ||
      Array.isArray(parsedBody)
    ) {
      return errorResponse('সঠিক Checkout তথ্য দিন।', 400);
    }

    const body = parsedBody as Record<string, unknown>;

    const name =
      typeof body.name === 'string' ? body.name.trim() : '';

    const rawPhone =
      typeof body.phone === 'string' ? body.phone.trim() : '';

    const phone = normalizePhone(rawPhone);

    const districtInput =
      typeof body.district === 'string'
        ? body.district.trim()
        : '';

    const area =
      typeof body.area === 'string' ? body.area.trim() : '';

    const address =
      typeof body.address === 'string'
        ? body.address.trim()
        : '';

    if (
      name.length < 2 ||
      name.length > 120 ||
      phone.length < 10 ||
      phone.length > 14 ||
      districtInput.length < 1 ||
      districtInput.length > 100 ||
      area.length < 1 ||
      area.length > 150 ||
      address.length < 5 ||
      address.length > 1000
    ) {
      return errorResponse(
        'সঠিক কাস্টমার তথ্য ও ঠিকানা দিন।',
        400
      );
    }

    const district = BANGLADESH_DISTRICTS.find(
      (item) =>
        item.toLowerCase() === districtInput.toLowerCase()
    );

    if (!district) {
      return errorResponse(
        'সঠিক District নির্বাচন করুন।',
        400
      );
    }

    const deliveryZone = getDeliveryZone(district);

    if (
      !Array.isArray(body.items) ||
      body.items.length === 0 ||
      body.items.length > 30
    ) {
      return errorResponse(
        'আপনার Cart-এ কোনো পণ্য নেই।',
        400
      );
    }

    const rawItems: unknown[] = body.items;
    const normalizedItems: CheckoutItem[] = [];

    for (const rawItem of rawItems) {
      if (
        !rawItem ||
        typeof rawItem !== 'object' ||
        Array.isArray(rawItem)
      ) {
        return errorResponse(
          'Cart-এর পণ্যের তথ্য সঠিক নয়।',
          400
        );
      }

      const item = rawItem as Record<string, unknown>;

      if (
        typeof item.productId !== 'string' ||
        !item.productId.trim() ||
        item.productId.length > 100 ||
        !Number.isInteger(item.quantity) ||
        (item.quantity as number) < 1 ||
        (item.quantity as number) > 20 ||
        !(
          item.size === null ||
          (
            typeof item.size === 'string' &&
            item.size.trim().length > 0 &&
            item.size.length <= 50
          )
        )
      ) {
        return errorResponse(
          'Cart-এর পণ্যের তথ্য সঠিক নয়।',
          400
        );
      }

      normalizedItems.push({
        productId: item.productId.trim(),
        quantity: item.quantity as number,
        size:
          typeof item.size === 'string'
            ? item.size.trim()
            : null,
      });
    }

    const groupedItems = new Map<string, CheckoutItem>();
    const productQuantities = new Map<string, number>();

    for (const item of normalizedItems) {
      const totalQuantity =
        (productQuantities.get(item.productId) || 0) +
        item.quantity;

      if (totalQuantity > 20) {
        return errorResponse(
          'একটি পণ্যের সর্বোচ্চ ২০টি অর্ডার করা যাবে।',
          400
        );
      }

      productQuantities.set(
        item.productId,
        totalQuantity
      );

      const key = JSON.stringify([
        item.productId,
        item.size,
      ]);

      const existing = groupedItems.get(key);

      if (existing) {
        existing.quantity += item.quantity;
      } else {
        groupedItems.set(key, { ...item });
      }
    }

    const items = Array.from(groupedItems.values());

    const brand = await prisma.brand.findUnique({
      where: {
        slug: 'styletech-bd',
      },
    });

    if (!brand || !brand.isActive) {
      return errorResponse(
        'Store বর্তমানে পাওয়া যাচ্ছে না।',
        404
      );
    }

    const deliveryCharge =
      deliveryZone === 'DHAKA'
        ? brand.defaultDhakaDelivery
        : brand.defaultOutsideDelivery;

    if (
      !Number.isSafeInteger(deliveryCharge) ||
      deliveryCharge < 0
    ) {
      console.error('INVALID DELIVERY CHARGE');

      return errorResponse(
        'Delivery Charge বর্তমানে সঠিক নয়।',
        500
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const productIds = [
        ...new Set(items.map((item) => item.productId)),
      ];

      const products = await tx.product.findMany({
        where: {
          id: {
            in: productIds,
          },
          brandId: brand.id,
          isActive: true,
        },
        include: {
          sizes: true,
        },
      });

      const productMap = new Map(
        products.map((product) => [
          product.id,
          product,
        ])
      );

      if (products.length !== productIds.length) {
        throw new Error('INVALID_PRODUCT');
      }

      let subtotal = 0;
      let discountTotal = 0;

      const orderItems = items.map((item) => {
        const product = productMap.get(item.productId);

        if (!product) {
          throw new Error('INVALID_PRODUCT');
        }

        const availableSizes = product.sizes.map(
          (size) => size.value
        );

        if (availableSizes.length > 0) {
          if (
            item.size === null ||
            !availableSizes.includes(item.size)
          ) {
            throw new Error('INVALID_SIZE');
          }
        } else if (item.size !== null) {
          throw new Error('INVALID_SIZE');
        }

        if (
          !Number.isSafeInteger(product.price) ||
          product.price < 1
        ) {
          throw new Error('INVALID_PRICE');
        }

        const lineTotal =
          product.price * item.quantity;

        if (!Number.isSafeInteger(lineTotal)) {
          throw new Error('INVALID_PRICE');
        }

        subtotal += lineTotal;

        if (!Number.isSafeInteger(subtotal)) {
          throw new Error('INVALID_PRICE');
        }

        if (
          product.compareAtPrice &&
          product.compareAtPrice > product.price
        ) {
          discountTotal +=
            (product.compareAtPrice - product.price) *
            item.quantity;
        }

        return {
          productId: product.id,
          productName: product.name,
          unitPrice: product.price,
          quantity: item.quantity,
          lineTotal,
          size: item.size,
        };
      });

      for (const [productId, quantity] of productQuantities) {
        const updateResult = await tx.product.updateMany({
          where: {
            id: productId,
            brandId: brand.id,
            isActive: true,
            stock: {
              gte: quantity,
            },
          },
          data: {
            stock: {
              decrement: quantity,
            },
          },
        });

        if (updateResult.count !== 1) {
          throw new Error('OUT_OF_STOCK');
        }
      }

      const total = subtotal + deliveryCharge;

      if (!Number.isSafeInteger(total)) {
        throw new Error('INVALID_PRICE');
      }

      const customer = await tx.customer.upsert({
        where: {
          brandId_phone: {
            brandId: brand.id,
            phone,
          },
        },
        update: {
          name,
          district,
          area,
          address,
        },
        create: {
          brandId: brand.id,
          name,
          phone,
          district,
          area,
          address,
        },
      });

      const order = await tx.order.create({
        data: {
          orderNumber: `STB-${Date.now()}-${randomUUID()
            .slice(0, 6)
            .toUpperCase()}`,
          brandId: brand.id,
          customerId: customer.id,
          subtotal,
          deliveryCharge,
          total,
          paymentMethod: 'COD',
          status: 'PENDING',
          source: 'WEBSITE',
          notes: `Delivery: ${deliveryZone}`,
          items: {
            create: orderItems,
          },
        },
        include: {
          items: true,
          customer: true,
        },
      });

      return {
        order,
        discount: discountTotal,
      };
    });

    // Database-এ অর্ডার সফলভাবে তৈরি হওয়ার পর Sheets-এ পাঠানো।
    // Sheets ব্যর্থ হলেও কাস্টমারের অর্ডার সফল থাকবে।
    await syncOrderToGoogleSheets(
      result.order,
      result.discount
    );

    return NextResponse.json(
      {
        success: true,
        orderNumber: result.order.orderNumber,
        total: result.order.total,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, private',
        },
      }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'OUT_OF_STOCK') {
        return errorResponse(
          'দুঃখিত, একটি পণ্যের পর্যাপ্ত Stock নেই। Cart আপডেট করুন।',
          409
        );
      }

      if (error.message === 'INVALID_PRODUCT') {
        return errorResponse(
          'Cart-এর একটি পণ্য আর পাওয়া যাচ্ছে না।',
          400
        );
      }

      if (error.message === 'INVALID_SIZE') {
        return errorResponse(
          'নির্বাচিত Size সঠিক নয়। পণ্যটি Cart থেকে সরিয়ে আবার Size নির্বাচন করুন।',
          400
        );
      }

      if (error.message === 'INVALID_PRICE') {
        return errorResponse(
          'পণ্যের মূল্য সঠিক নয়। আবার চেষ্টা করুন।',
          400
        );
      }
    }

    console.error('Checkout error:', error);

    return errorResponse(
      'অর্ডার তৈরি করা যায়নি। আবার চেষ্টা করুন।',
      500
    );
  }
}
