
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BODY_SIZE = 10 * 1024;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 10 * 60 * 1000;

// Basic in-memory rate limiter.
// Production-এ Redis/shared rate limiter ব্যবহার করা ভালো।
const rateLimitStore = new Map<
  string,
  { count: number; resetAt: number }
>();

function normalizePhone(phone: string) {
  const bengaliDigits = '০১২৩৪৫৬৭৮৯';

  return phone
    .replace(/[০-৯]/g, (digit) =>
      String(bengaliDigits.indexOf(digit))
    )
    .replace(/\D/g, '');
}

function errorResponse(
  message: string,
  status: number,
  headers?: Record<string, string>
) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        'Cache-Control': 'no-store, private',
        ...headers,
      },
    }
  );
}

function getClientIp(request: Request) {
  const forwardedFor =
    request.headers.get('x-forwarded-for');

  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }

  return (
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  );
}

function checkRateLimit(ip: string) {
  const now = Date.now();

  // Expired entries পরিষ্কার করা
  for (const [key, value] of rateLimitStore) {
    if (value.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }

  const current = rateLimitStore.get(ip);

  if (!current || current.resetAt <= now) {
    rateLimitStore.set(ip, {
      count: 1,
      resetAt: now + RATE_WINDOW_MS,
    });

    return { allowed: true, retryAfter: 0 };
  }

  if (current.count >= RATE_LIMIT) {
    return {
      allowed: false,
      retryAfter: Math.max(
        1,
        Math.ceil((current.resetAt - now) / 1000)
      ),
    };
  }

  current.count += 1;

  return { allowed: true, retryAfter: 0 };
}

async function readRequestBody(request: Request) {
  const reader = request.body?.getReader();

  if (!reader) {
    throw new Error('EMPTY_BODY');
  }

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

  const text = new TextDecoder().decode(combined);

  return JSON.parse(text) as unknown;
}

export async function POST(request: Request) {
  try {
    // IP-based rate limiting
    const ip = getClientIp(request);
    const rateLimit = checkRateLimit(ip);

    if (!rateLimit.allowed) {
      return errorResponse(
        'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
        429,
        {
          'Retry-After': String(rateLimit.retryAfter),
        }
      );
    }

    // Content-Length প্রাথমিক পরীক্ষা
    const contentLength = Number(
      request.headers.get('content-length') || 0
    );

    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_BODY_SIZE
    ) {
      return errorResponse(
        'Request অনেক বড়।',
        413
      );
    }

    // প্রকৃত Request Body Size পরীক্ষা
    let parsedBody: unknown;

    try {
      parsedBody = await readRequestBody(request);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'BODY_TOO_LARGE'
      ) {
        return errorResponse(
          'Request অনেক বড়।',
          413
        );
      }

      return errorResponse(
        'সঠিক তথ্য পাঠান।',
        400
      );
    }

    if (
      !parsedBody ||
      typeof parsedBody !== 'object' ||
      Array.isArray(parsedBody)
    ) {
      return errorResponse(
        'সঠিক Order তথ্য দিন।',
        400
      );
    }

    const body = parsedBody as Record<string, unknown>;

    const orderNumber =
      typeof body.orderNumber === 'string'
        ? body.orderNumber.trim()
        : '';

    const rawPhone =
      typeof body.phone === 'string'
        ? body.phone.trim()
        : '';

    if (
      !orderNumber ||
      !rawPhone ||
      orderNumber.length > 100 ||
      rawPhone.length > 30
    ) {
      return errorResponse(
        'সঠিক Order Number ও Phone Number দিন।',
        400
      );
    }

    const normalizedPhone = normalizePhone(rawPhone);

    if (
      normalizedPhone.length < 10 ||
      normalizedPhone.length > 14
    ) {
      return errorResponse(
        'সঠিক Phone Number দিন।',
        400
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber,
        brand: {
          slug: 'styletech-bd',
          isActive: true,
        },
      },
      select: {
        orderNumber: true,
        status: true,
        createdAt: true,
        subtotal: true,
        deliveryCharge: true,
        discount: true,
        total: true,
        paymentMethod: true,

        customer: {
          select: {
            name: true,
            phone: true,
          },
        },

        items: {
          select: {
            productName: true,
            quantity: true,
            size: true,
            unitPrice: true,
            lineTotal: true,
          },
        },

        shipment: {
          select: {
            courier: true,
            trackingCode: true,
            consignmentId: true,
            status: true,
          },
        },
      },
    });

    if (
      !order ||
      normalizePhone(order.customer.phone) !== normalizedPhone
    ) {
      return errorResponse(
        'Order পাওয়া যায়নি। Order Number ও Phone Number যাচাই করুন।',
        404
      );
    }

    return NextResponse.json(
      {
        order: {
          orderNumber: order.orderNumber,
          status: order.status,
          createdAt: order.createdAt,
          subtotal: order.subtotal,
          deliveryCharge: order.deliveryCharge,
          discount: order.discount,
          total: order.total,
          paymentMethod: order.paymentMethod,

          customerName: order.customer.name,

          items: order.items.map((item) => ({
            productName: item.productName,
            quantity: item.quantity,
            size: item.size,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
          })),

          shipment: order.shipment
            ? {
                courier: order.shipment.courier,
                trackingCode: order.shipment.trackingCode,
                consignmentId: order.shipment.consignmentId,
                status: order.shipment.status,
              }
            : null,
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, private',
        },
      }
    );
  } catch (error) {
    console.error('Order tracking error:', error);

    return errorResponse(
      'Something went wrong. Please try again.',
      500
    );
  }
}
