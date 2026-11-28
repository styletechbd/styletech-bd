
import CartLink from '@/app/cart/cart-link';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import ProductGallery, { ProductPurchasePanel } from './product-gallery';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProductDetailsPage({ params }: PageProps) {
  const { slug } = await params;

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
  });

  if (!brand) notFound();

  const product = await prisma.product.findFirst({
    where: {
      slug,
      brandId: brand.id,
      isActive: true,
    },
    include: {
      category: true,
      images: {
        orderBy: { sortOrder: 'asc' },
      },
      sizes: {
        orderBy: { sortOrder: 'asc' },
      },
    },
  });

  if (!product) notFound();

  const images = Array.from(
    new Set([
      ...product.images.map((image) => image.url),
      ...(product.imageUrl ? [product.imageUrl] : []),
    ])
  );

  const sizes = product.sizes.map((size) => size.value);

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#ffffff',
        color: '#171717',
        padding: '0 5%',
      }}
    >
      {/* Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          marginLeft: '-5%',
          marginRight: '-5%',
          padding: '18px 5%',
          background: '#ffffff',
          borderBottom: '1px solid #eeeeee',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 15,
          flexWrap: 'wrap',
          boxShadow: '0 3px 12px rgba(0,0,0,0.04)',
        }}
      >
        <div>
          <Link
            href="/"
            style={{
              color: '#171717',
              textDecoration: 'none',
              letterSpacing: 2,
              fontWeight: 800,
            }}
          >
            STYLETECH BD
          </Link>

          <p
            style={{
              color: '#777777',
              fontSize: 12,
              margin: '7px 0 0',
            }}
          >
            <Link href="/" style={{ color: '#a6813f' }}>
              Home
            </Link>
            {' / '}
            {product.category?.name || 'Products'}
            {' / '}
            {product.name}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <Link
            href="/track-order"
            style={{
              color: '#171717',
              textDecoration: 'none',
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            TRACK ORDER
          </Link>

          <CartLink />
        </div>
      </header>

      {/* Product Layout */}
      <section
        style={{
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'center',
          gap: 45,
          width: '100%',
          maxWidth: 1200,
          margin: '40px auto 0',
        }}
      >
        {/* Left: Product Gallery */}
        <div
          style={{
            flex: '1 1 450px',
            minWidth: 0,
            maxWidth: 560,
          }}
        >
          <ProductGallery
            images={images}
            productName={product.name}
          />
        </div>

        {/* Right: Product Details */}
        <div
          style={{
            flex: '1 1 400px',
            minWidth: 0,
            maxWidth: 560,
          }}
        >
          <ProductPurchasePanel
            productName={product.name}
            productId={product.id}
            productSlug={product.slug}
            price={product.price}
            compareAtPrice={product.compareAtPrice ?? undefined}
            stock={product.stock}
            sizes={sizes}
            images={images}
            categoryName={product.category?.name || 'STYLETECH COLLECTION'}
            description={
              product.description ||
              'এই প্রোডাক্ট সম্পর্কে বিস্তারিত তথ্য শীঘ্রই যুক্ত করা হবে।'
            }
            sku={product.sku || 'Not available'}
          />
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          textAlign: 'center',
          color: '#777777',
          borderTop: '1px solid #eeeeee',
          marginTop: 80,
          padding: '25px 0',
          fontSize: 12,
        }}
      >
        <p>© 2026 STYLETECH BD</p>

        <Link
          href="/track-order"
          style={{
            display: 'inline-block',
            marginTop: 10,
            color: '#a6813f',
            textDecoration: 'none',
            fontWeight: 700,
          }}
        >
          TRACK ORDER
        </Link>
      </footer>
    </main>
  );
}
