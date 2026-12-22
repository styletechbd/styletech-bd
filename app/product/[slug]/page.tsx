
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
          className="norasha-discover-section"
          aria-labelledby="related-products-title"
        >
          <p className="norasha-discover-eyebrow">DISCOVER MORE</p>
          <h2 id="related-products-title" className="norasha-discover-heading">
            You May Also Like
          </h2>
          <div className="norasha-discover-grid">
            {relatedProducts.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="norasha-discover-card"
              >
                <div className="norasha-discover-media">
                  <span className="norasha-discover-kicker">{item.categoryId ? 'NORASHA COLLECTION' : 'NORASHA'}</span>
                  <span className="norasha-discover-watermark" aria-hidden="true">NORASHA</span>
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      loading="lazy"
                      className="norasha-discover-image"
                    />
                  ) : (
                    <div className="norasha-discover-image norasha-discover-placeholder">N</div>
                  )}
                </div>
                <div className="norasha-discover-copy">
                  <h3>{item.name}</h3>
                  <strong>৳{item.price.toLocaleString('en-BD')}</strong>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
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
        .norasha-discover-section {
          box-sizing: border-box;
          width: 100%;
          margin: 58px auto 0;
          padding: 42px max(24px, calc((100% - 1650px) / 2)) 48px;
          border-top: 1px solid #ededed;
          background-color: #fff;
          background-image: radial-gradient(#e8e8e8 1.35px, transparent 1.35px);
          background-size: 48px 48px;
        }
        .norasha-discover-eyebrow {
          max-width: 1650px;
          margin: 0 auto 8px;
          color: #A94E5D;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
        }
        .norasha-discover-heading {
          max-width: 1650px;
          margin: 0 auto 30px;
          color: #111;
          font-family: Arial, Helvetica, sans-serif;
          font-size: clamp(20px, 2vw, 26px);
          line-height: 1.2;
          font-weight: 800;
          letter-spacing: -.6px;
        }
        .norasha-discover-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 28px 34px;
          max-width: 1650px;
          margin: 0 auto;
        }
        .norasha-discover-card {
          display: block;
          min-width: 0;
          color: #111;
          text-decoration: none;
          outline: none;
        }
        .norasha-discover-media {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          aspect-ratio: 1 / 1.08;
          overflow: hidden;
          border: 1px solid transparent;
          border-radius: 20px;
          background: #f0f0f2;
          transition: border-color .2s ease, background .2s ease;
        }
        .norasha-discover-kicker {
          position: absolute;
          z-index: 2;
          top: 28px;
          left: 24px;
          max-width: calc(100% - 48px);
          overflow: hidden;
          color: #151515;
          font-size: 12px;
          font-weight: 800;
          line-height: 1.3;
          letter-spacing: 1.1px;
          text-overflow: ellipsis;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .norasha-discover-watermark {
          position: absolute;
          top: 50%;
          left: 50%;
          color: rgba(20, 20, 20, .10);
          font-size: clamp(34px, 5vw, 92px);
          line-height: 1;
          font-weight: 900;
          letter-spacing: -3px;
          transform: translate(-50%, -50%);
          white-space: nowrap;
          pointer-events: none;
        }
        .norasha-discover-image {
          position: relative;
          z-index: 1;
          display: block;
          width: 92%;
          height: 72%;
          margin-top: 24px;
          object-fit: contain;
          mix-blend-mode: multiply;
          transition: transform .28s ease;
        }
        .norasha-discover-placeholder {
          display: grid;
          place-items: center;
          color: #88001B;
          font-size: 56px;
          font-weight: 800;
        }
        .norasha-discover-copy {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 18px 10px 0;
        }
        .norasha-discover-card h3 {
          min-width: 0;
          margin: 0;
          color: #111;
          font-family: Arial, Helvetica, sans-serif;
          font-size: clamp(13px, 1.15vw, 18px);
          line-height: 1.25;
          font-weight: 800;
          text-transform: uppercase;
          overflow-wrap: anywhere;
          transition: color .2s ease;
        }
        .norasha-discover-card strong {
          display: block;
          margin-top: 10px;
          color: #111;
          font-size: clamp(19px, 1.7vw, 29px);
          line-height: 1.1;
          font-weight: 800;
          white-space: nowrap;
        }
        .norasha-discover-card:hover .norasha-discover-media,
        .norasha-discover-card:focus-visible .norasha-discover-media {
          border-color: #222;
        }
        .norasha-discover-card:hover h3,
        .norasha-discover-card:focus-visible h3 {
          color: #18c9c5;
        }
        .norasha-discover-card:hover .norasha-discover-image,
        .norasha-discover-card:focus-visible .norasha-discover-image {
          transform: scale(1.045);
        }
        @media (max-width: 900px) {
          .norasha-discover-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 18px; }
          .norasha-discover-section { padding: 34px 22px 40px; }
        }
        @media (max-width: 560px) {
          .norasha-product-layout {
            grid-template-columns: minmax(0, 1fr);
            gap: 24px;
            width: calc(100% - 28px);
            margin-top: 18px;
          }
          .norasha-discover-section { margin-top: 34px; padding: 28px 14px 34px; }
          .norasha-discover-eyebrow { font-size: 10px; letter-spacing: 1.8px; }
          .norasha-discover-heading { margin-bottom: 20px; font-size: 20px; }
          .norasha-discover-grid { gap: 20px 12px; }
          .norasha-discover-media { border-radius: 12px; aspect-ratio: 1 / 1.05; }
          .norasha-discover-kicker { top: 14px; left: 12px; max-width: calc(100% - 24px); font-size: 9px; letter-spacing: .7px; }
          .norasha-discover-watermark { font-size: clamp(28px, 8vw, 48px); letter-spacing: -1px; }
          .norasha-discover-image { width: 94%; height: 68%; margin-top: 18px; }
          .norasha-discover-copy { padding: 12px 3px 0; }
          .norasha-discover-card h3 { font-size: 11px; line-height: 1.3; }
          .norasha-discover-card strong { margin-top: 7px; font-size: 18px; }
        }
        @media (max-width: 360px) {
          .norasha-discover-grid { grid-template-columns: minmax(0, 1fr); }
        }
      `}</style>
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
