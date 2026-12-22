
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
      <section className="norasha-product-layout">
        {/* Left: Product Gallery */}
        <div className="norasha-product-column">
          <ProductGallery
            images={images}
            productName={product.name}
          />
        </div>

        {/* Right: Product Details */}
        <div className="norasha-product-column">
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
          className="norasha-related-section"
          aria-labelledby="related-products-title"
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
          <div className="norasha-related-grid">
            {relatedProducts.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="norasha-related-card"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    className="norasha-related-image"
                  />
                ) : (
                  <div className="norasha-related-image norasha-related-placeholder">N</div>
                )}
                <div className="norasha-related-copy">
                  <h3>{item.name}</h3>
                  <strong>৳{item.price.toLocaleString('en-BD')}</strong>
                </div>
              </Link>
            ))}
          </div>
          <style>{`
            .norasha-product-layout {
              display: grid;
              grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
              align-items: start;
              gap: 38px;
              width: min(100% - 40px, 1200px);
              margin: 30px auto 0;
            }
            .norasha-product-column { min-width: 0; width: 100%; }
            .norasha-related-section {
              box-sizing: border-box;
              width: min(100% - 40px, 1200px);
              margin: 54px auto 0;
              padding: 28px 0 34px;
              border-top: 1px solid #eadde0;
            }
            .norasha-related-grid {
              display: grid;
              grid-template-columns: repeat(3, minmax(0, 1fr));
              gap: 18px 22px;
            }
            .norasha-related-card {
              display: flex;
              align-items: center;
              gap: 12px;
              min-width: 0;
              padding: 9px;
              color: #34292D;
              text-decoration: none;
              border: 1px solid #f0e6e8;
              border-radius: 7px;
              background: #fff;
              transition: border-color .2s ease, transform .2s ease;
            }
            .norasha-related-card:hover {
              border-color: #A94E5D;
              transform: translateY(-2px);
            }
            .norasha-related-image {
              display: block;
              flex: 0 0 70px;
              width: 70px;
              height: 70px;
              object-fit: contain;
              background: #faf7f6;
              border-radius: 5px;
            }
            .norasha-related-placeholder {
              display: grid;
              place-items: center;
              color: #88001B;
              font-weight: 700;
            }
            .norasha-related-copy { min-width: 0; }
            .norasha-related-card h3 {
              margin: 0 0 6px;
              font-size: 12px;
              line-height: 1.4;
              font-weight: 600;
              overflow-wrap: anywhere;
            }
            .norasha-related-card strong {
              color: #88001B;
              font-size: 13px;
              white-space: nowrap;
            }
            @media (max-width: 768px) {
              .norasha-product-layout {
                grid-template-columns: minmax(0, 1fr);
                gap: 24px;
                width: calc(100% - 28px);
                margin-top: 18px;
              }
              .norasha-related-section {
                width: calc(100% - 28px);
                margin-top: 34px;
                padding: 22px 0 26px;
              }
              .norasha-related-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 10px;
              }
              .norasha-related-card {
                gap: 8px;
                padding: 7px;
              }
              .norasha-related-image {
                flex-basis: 58px;
                width: 58px;
                height: 58px;
              }
              .norasha-related-card h3 { font-size: 11px; }
              .norasha-related-card strong { font-size: 12px; }
            }
            @media (max-width: 360px) {
              .norasha-related-grid { grid-template-columns: minmax(0, 1fr); }
            }
          `}</style>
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
