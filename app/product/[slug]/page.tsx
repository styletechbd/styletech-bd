
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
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

  const relatedProducts = await prisma.product.findMany({
    where: {
      brandId: brand.id,
      isActive: true,
      id: { not: product.id },
      ...(product.categoryId ? { categoryId: product.categoryId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 4,
  });

  const whatsappPhone = process.env.NORASHA_WHATSAPP_NUMBER || '8801601748748';

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#ffffff',
        color: '#171717',
        padding: 0,
      }}
    >
      <div className="announcement" style={{ background: '#88001B', color: '#ffffff' }}>
        {brand.headerAnnouncement || 'CASH ON DELIVERY ALL OVER BANGLADESH'}
      </div>
      <SiteHeader brandName="NORASHA" logoUrl={brand.logoUrl} />

      <nav
        aria-label="Breadcrumb"
        style={{
          width: '100%',
          maxWidth: 1200,
          margin: '20px auto 0',
          color: '#7a6c70',
          fontSize: 12,
          lineHeight: 1.6,
        }}
      >
        <Link href="/" style={{ color: '#88001B', textDecoration: 'none' }}>Home</Link>
        {' / '}
        {product.category ? (
          <Link href={`/category/${product.category.slug}`} style={{ color: '#88001B', textDecoration: 'none' }}>
            {product.category.name}
          </Link>
        ) : (
          <span>Products</span>
        )}
        {' / '}
        <span>{product.name}</span>
      </nav>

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
            categoryName={product.category?.name || 'NORASHA COLLECTION'}
            description={
              product.description ||
              'এই প্রোডাক্ট সম্পর্কে বিস্তারিত তথ্য শীঘ্রই যুক্ত করা হবে।'
            }
            sku={product.sku || 'Not available'}
            whatsappPhone={whatsappPhone}
          />
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section
          aria-labelledby="related-products-title"
          style={{ maxWidth: 1200, margin: '72px auto 0', padding: '35px 0', borderTop: '1px solid #eadde0' }}
        >
          <p style={{ color: '#A94E5D', fontSize: 11, fontWeight: 700, letterSpacing: 2 }}>
            DISCOVER MORE
          </p>
          <h2
            id="related-products-title"
            style={{ color: '#34292D', fontFamily: 'Playfair Display, Georgia, serif', fontSize: 'clamp(25px, 3vw, 34px)', margin: '8px 0 24px' }}
          >
            You May Also Like
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: 18 }}>
            {relatedProducts.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                style={{ color: '#34292D', textDecoration: 'none', minWidth: 0 }}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'contain', background: '#faf7f6', border: '1px solid #f0e6e8', borderRadius: 8 }}
                  />
                ) : (
                  <div style={{ width: '100%', aspectRatio: '1 / 1', display: 'grid', placeItems: 'center', background: '#faf7f6', color: '#88001B' }}>NORASHA</div>
                )}
                <h3 style={{ fontSize: 14, lineHeight: 1.5, margin: '12px 0 6px' }}>{item.name}</h3>
                <strong style={{ color: '#88001B' }}>৳{item.price.toLocaleString('en-BD')}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}

      <SiteFooter
        brandName="NORASHA"
        logoUrl={brand.logoUrl}
        footerText={brand.footerText || brand.tagline}
        contactEmail={brand.contactEmail}
        contactAddress={brand.contactAddress}
      />
    </main>
  );
}
