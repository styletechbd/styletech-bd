
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    const rawIds =
      typeof body === 'object' &&
      body !== null &&
      'productIds' in body &&
      Array.isArray(body.productIds)
        ? body.productIds
        : [];

    const productIds: string[] = [
      ...new Set(
        rawIds.filter(
          (id): id is string =>
            typeof id === 'string' && id.length > 0
        )
      ),
    ];

    if (!productIds.length) {
      return NextResponse.json({ products: [] });
    }

    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        isActive: true,
      },
      select: {
        id: true,
        price: true,
        compareAtPrice: true,
        stock: true,
      },
    });

    return NextResponse.json({ products });
  } catch {
    return NextResponse.json(
      { error: 'পণ্যের বর্তমান দাম পাওয়া যায়নি।' },
      { status: 500 }
    );
  }
}
