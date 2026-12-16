
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import SiteHeader from './site-header';
import HeroSection, { type HeroSlideData } from './hero-section';

export const dynamic = 'force-dynamic';

const formatPrice = (price: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(price)}`;

export default async function Home() {
  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
  });

  const categories = brand
    ? await prisma.category.findMany({
        where: { brandId: brand.id },
        orderBy: { name: 'asc' },
      })
    : [];

  const products = brand
    ? await prisma.product.findMany({
        where: {
          brandId: brand.id,
          isActive: true,
        },
        include: {
          category: true,
        },
        orderBy: { createdAt: 'desc' },
      })
    : [];

  // Only published customer reviews appear on the homepage.
  // Featured reviews are displayed first.
  const reviews = brand
    ? await prisma.review.findMany({
        where: {
          brandId: brand.id,
          isPublished: true,
        },
        include: {
          product: {
            select: {
              name: true,
            },
          },
        },
        orderBy: [
          { isFeatured: 'desc' },
          { sortOrder: 'asc' },
          { createdAt: 'desc' },
        ],
        take: 8,
      })
    : [];

  const now = new Date();

  const activeHeroSlides = brand
    ? await prisma.heroSlide.findMany({
        where: {
          brandId: brand.id,
          isActive: true,
          AND: [
            {
              OR: [
                { startsAt: null },
                { startsAt: { lte: now } },
              ],
            },
            {
              OR: [
                { endsAt: null },
                { endsAt: { gte: now } },
              ],
            },
          ],
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              compareAtPrice: true,
              imageUrl: true,
            },
          },
        },
        orderBy: [
          { sortOrder: 'asc' },
          { createdAt: 'desc' },
        ],
      })
    : [];

  const brandName = 'NORASHA';
  const logoUrl = brand?.logoUrl;

  const announcement =
    brand?.headerAnnouncement ||
    'COMPLIMENTARY DELIVERY OFFERS · DISCOVER THE COLLECTION';

  const footerText =
    brand?.footerText ||
    brand?.tagline ||
    'Style. Quality. Confidence.';

  // Convert Admin Slides into Homepage Slides
  const convertAdminSlide = (
    slide: (typeof activeHeroSlides)[number]
  ): HeroSlideData => ({
    id: slide.id,
    type: slide.type,
    title: slide.title,
    subtitle: slide.subtitle,
    description: slide.description,
    imageUrl: slide.imageUrl || slide.product?.imageUrl || null,
    buttonText: slide.buttonText,
    buttonLink: slide.buttonLink,
    productName: slide.product?.name ?? null,
    productPrice: slide.product?.price ?? null,
    originalPrice: slide.product?.compareAtPrice ?? null,
    productSlug: slide.product?.slug ?? null,
  });

  let heroSlides: HeroSlideData[] = [];

  if (brand?.heroEnabled) {
    if (brand.heroMode === 'AUTOMATIC') {
      // Latest Products become New Arrivals
      const newArrivalSlides: HeroSlideData[] = products
        .slice(0, 3)
        .map((product) => ({
          id: `new-${product.id}`,
          type: 'NEW_ARRIVALS',
          title: 'DISCOVER OUR NEW COLLECTION',
          subtitle: product.name,
          description:
            'Explore our latest collection and find your next favourite style.',
          imageUrl: product.imageUrl,
          buttonText: 'SHOP NOW',
          buttonLink: `/product/${product.slug}`,
          productName: product.name,
          productPrice: product.price,
          originalPrice: product.compareAtPrice,
          productSlug: product.slug,
        }));

      // Discounted Products become Flash Sale
      const flashSaleSlides: HeroSlideData[] = products
        .filter(
          (product) =>
            product.compareAtPrice !== null &&
            product.compareAtPrice > product.price
        )
        .slice(0, 3)
        .map((product) => ({
          id: `sale-${product.id}`,
          type: 'FLASH_SALE',
          title: 'EXCLUSIVE FLASH SALE',
          subtitle: product.name,
          description:
            'Discover special prices on selected products. Shop before the offer ends.',
          imageUrl: product.imageUrl,
          buttonText: 'SHOP SALE',
          buttonLink: `/product/${product.slug}`,
          productName: product.name,
          productPrice: product.price,
          originalPrice: product.compareAtPrice,
          productSlug: product.slug,
        }));

      // Special Offers remain controlled from Admin
      const specialOfferSlides = activeHeroSlides
        .filter((slide) => slide.type === 'SPECIAL_OFFER')
        .map(convertAdminSlide);

      heroSlides = [
        ...specialOfferSlides,
        ...newArrivalSlides,
        ...flashSaleSlides,
      ];
    } else {
      // Manual Mode uses Admin-created Slides
      heroSlides = activeHeroSlides.map(convertAdminSlide);
    }
  }

  // Keep a polished homepage hero available even before campaign slides are configured.
  if (heroSlides.length === 0) {
    heroSlides = products.slice(0, 3).map((product) => ({
      id: `featured-${product.id}`,
      type: 'NEW_ARRIVALS',
      title: 'Discover Your Everyday Style',
      subtitle: product.name,
      description: 'Explore thoughtfully selected shoes, fashion, ornaments and skincare at NORASHA.',
      imageUrl: product.imageUrl,
      buttonText: 'SHOP NOW',
      buttonLink: `/product/${product.slug}`,
      productName: product.name,
      productPrice: product.price,
      originalPrice: product.compareAtPrice,
      productSlug: product.slug,
    }));
  }

  // Reusable Product Card
  const renderProductCard = (
    product: (typeof products)[number]
  ) => {
    const hasDiscount =
      product.compareAtPrice !== null &&
      product.compareAtPrice > product.price;

    const discountPercent = hasDiscount
      ? Math.round(
          ((product.compareAtPrice! - product.price) /
            product.compareAtPrice!) *
            100
        )
      : 0;

    return (
      <article className="product" key={product.id}>
        <div className="product-image">
          <span>
            {product.category?.name || 'STYLETECH BD'}
          </span>

          {hasDiscount && (
            <span
              style={{
                position: 'absolute',
                top: '48px',
                left: '12px',
                zIndex: 2,
                background: '#b89152',
                color: '#fff',
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '1px',
              }}
            >
              {discountPercent}% OFF
            </span>
          )}

          <Link href={`/product/${product.slug}`}>
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="real-product-image"
              />
            ) : (
              <div className="product-shape">✦</div>
            )}
          </Link>

          <button
            aria-label="Add to wishlist"
            type="button"
          >
            ♡
          </button>
        </div>

        <div className="product-meta">
          <div>
            <Link href={`/product/${product.slug}`}>
              <h3>{product.name}</h3>
            </Link>

            <p
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <strong style={{ fontWeight: 600 }}>
                {formatPrice(product.price)}
              </strong>

              {hasDiscount && (
                <del
                  style={{
                    color: '#888',
                    fontSize: '13px',
                    fontWeight: 400,
                  }}
                >
                  {formatPrice(product.compareAtPrice!)}
                </del>
              )}
            </p>
          </div>

          <Link
            href={`/product/${product.slug}`}
            aria-label={`View ${product.name}`}
          >
            ↗
          </Link>
        </div>
      </article>
    );
  };

  // Products without a category are shown separately.
  const uncategorizedProducts = products.filter(
    (product) => !product.category
  );

  return (
    <main>
      {/* Announcement */}
      <div className="announcement">
        {announcement}
      </div>

      {/* Premium Responsive Header */}
      <SiteHeader
        brandName={brandName}
        logoUrl={logoUrl}
      />

      {/* Dynamic Promotional Hero */}
      {heroSlides.length > 0 && (
        <HeroSection
          slides={heroSlides}
          mode={brand?.heroMode ?? 'MANUAL'}
          autoplay={brand?.heroAutoplay ?? true}
          interval={brand?.heroInterval ?? 5000}
          animation={brand?.heroAnimation ?? 'PREMIUM'}
        />
      )}

      {/* Categories */}
      <section className="section" id="categories">
        <div className="section-head">
          <div>
            <p className="eyebrow">CURATED FOR YOU</p>
            <h2>SHOP BY CATEGORY</h2>
          </div>

          <Link href="#shop" className="text-link">
            VIEW ALL ↗
          </Link>
        </div>

        <div className="categories">
          {categories.map((category, i) => (
            <Link
              className={`category c${i % 4}`}
              href={`/category/${category.slug}`}
              key={category.id}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              <strong>{category.name}</strong>
              <i>↗</i>
            </Link>
          ))}

          {categories.length === 0 && (
            <p>No categories available yet.</p>
          )}
        </div>
      </section>

      {/* Category Wise Products */}
      <section className="section products-section" id="shop">
        {categories.map((category) => {
          const categoryProducts = products.filter(
            (product) => product.category?.id === category.id
          );

          if (categoryProducts.length === 0) {
            return null;
          }

          return (
            <div
              key={category.id}
              className="category-product-section"
            >
              <div className="section-head">
                <div>
                  <p className="eyebrow">
                    EXPLORE OUR COLLECTION
                  </p>
                  <h2>{category.name}</h2>
                </div>

                <Link
                  href={`/category/${category.slug}`}
                  className="text-link"
                >
                  VIEW ALL ↗
                </Link>
              </div>

              <div className="products">
                {categoryProducts
                  .slice(0, 8)
                  .map(renderProductCard)}
              </div>
            </div>
          );
        })}

        {/* Products without a Category */}
        {uncategorizedProducts.length > 0 && (
          <div className="category-product-section">
            <div className="section-head">
              <div>
                <p className="eyebrow">
                  DISCOVER MORE
                </p>
                <h2>MORE TO EXPLORE</h2>
              </div>

              <Link href="#shop" className="text-link">
                SHOP ALL ↗
              </Link>
            </div>

            <div className="products">
              {uncategorizedProducts
                .slice(0, 8)
                .map(renderProductCard)}
            </div>
          </div>
        )}

        {products.length === 0 && (
          <p>
            No products available yet. Add products from Admin Panel.
          </p>
        )}
      </section>

      {/* Compact Customer Reviews & Testimonials */}
      {reviews.length > 0 && (
        <section
          id="customer-reviews"
          style={{
            padding: '42px 5%',
            background: '#f4f7f6',
            color: '#102d35',
          }}
        >
          <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
            <div
              style={{
                textAlign: 'center',
                marginBottom: '24px',
              }}
            >
              <p
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '2px',
                  color: '#087f78',
                  marginBottom: '7px',
                }}
              >
                CUSTOMER EXPERIENCES
              </p>

              <h2
                style={{
                  fontSize: 'clamp(21px, 3vw, 29px)',
                  fontWeight: 700,
                  margin: '0 0 7px',
                  color: '#102d35',
                }}
              >
                WHAT OUR CUSTOMERS SAY
              </h2>

              <p
                style={{
                  color: '#64777b',
                  fontSize: '12px',
                  margin: 0,
                }}
              >
                Real feedback from NORASHA customers.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                gap: '14px',
              }}
            >
              {reviews.map((review) => (
                <article
                  key={review.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '17px',
                    background: '#fff',
                    border: '1px solid #e1eae8',
                    borderRadius: '11px',
                    boxShadow: '0 4px 14px rgba(16,45,53,0.04)',
                    minWidth: 0,
                  }}
                >
                  {review.isFeatured && (
                    <span
                      style={{
                        alignSelf: 'flex-start',
                        padding: '4px 8px',
                        marginBottom: '8px',
                        borderRadius: '20px',
                        background: '#e5f3f0',
                        color: '#087f78',
                        fontSize: '9px',
                        fontWeight: 700,
                      }}
                    >
                      ★ FEATURED
                    </span>
                  )}

                  <div
                    aria-label={`${review.rating} out of 5 stars`}
                    style={{
                      display: 'flex',
                      gap: '2px',
                      color: '#d6a64d',
                      fontSize: '15px',
                      marginBottom: '8px',
                    }}
                  >
                    {Array.from({ length: 5 }, (_, index) => (
                      <span key={index}>
                        {index < review.rating ? '★' : '☆'}
                      </span>
                    ))}
                  </div>

                  {review.title && (
                    <h3
                      style={{
                        fontSize: '14px',
                        color: '#102d35',
                        margin: '0 0 6px',
                        fontWeight: 700,
                      }}
                    >
                      {review.title}
                    </h3>
                  )}

                  <p
                    style={{
                      color: '#64777b',
                      fontSize: '12px',
                      lineHeight: 1.7,
                      margin: '0 0 12px',
                      overflowWrap: 'anywhere',
                      flex: 1,
                    }}
                  >
                    “{review.comment}”
                  </p>

                  {review.product && (
                    <p
                      style={{
                        fontSize: '10px',
                        color: '#087f78',
                        fontWeight: 600,
                        margin: '0 0 10px',
                      }}
                    >
                      Product: {review.product.name}
                    </p>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '9px',
                      paddingTop: '11px',
                      borderTop: '1px solid #edf1f0',
                    }}
                  >
                    {review.customerImage ? (
                      <img
                        src={review.customerImage}
                        alt={review.customerName}
                        loading="lazy"
                        style={{
                          width: '35px',
                          height: '35px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '1px solid #e1eae8',
                        }}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        style={{
                          width: '35px',
                          height: '35px',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '50%',
                          background: '#e5f3f0',
                          color: '#087f78',
                          fontSize: '14px',
                          fontWeight: 700,
                        }}
                      >
                        {review.customerName.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div style={{ minWidth: 0 }}>
                      <strong
                        style={{
                          display: 'block',
                          color: '#102d35',
                          fontSize: '11px',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {review.customerName}
                      </strong>

                      {review.customerLocation && (
                        <span
                          style={{
                            display: 'block',
                            marginTop: '2px',
                            color: '#829295',
                            fontSize: '10px',
                          }}
                        >
                          {review.customerLocation}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <p
              style={{
                textAlign: 'center',
                margin: '18px 0 0',
                color: '#829295',
                fontSize: '9px',
                letterSpacing: '1px',
              }}
            >
              THANK YOU FOR CHOOSING NORASHA
            </p>
          </div>
        </section>
      )}

      {/* Our Story */}
      <section className="story" id="story">
        <p className="eyebrow">
          A MORE CONSIDERED WAY TO SHOP
        </p>

        <h2>
          LESS NOISE.
          <br />
          <em>MORE STYLE.</em>
        </h2>

        <p>
          Everyday essentials and standout finds,
          brought together in one place.
        </p>

        <Link className="button button-light" href="#shop">
          DISCOVER NORASHA ↗
        </Link>
      </section>

      <a className="norasha-whatsapp" href="https://wa.me/8801601748748" target="_blank" rel="noreferrer" aria-label="Chat with NORASHA on WhatsApp">WhatsApp <span aria-hidden="true">↗</span></a>

      {/* Footer */}
      <footer id="contact">
        <Link
          className="logo"
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          {logoUrl && (
            <img
              src={logoUrl}
              alt={`${brandName} Logo`}
              style={{
                width: '42px',
                height: '42px',
                objectFit: 'contain',
              }}
            />
          )}

          <span>{brandName}</span>
        </Link>

        <p>{footerText}</p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            margin: '18px 0',
          }}
        >
          <p>
            Phone:{' '}
            <a href={`tel:${'01601748748'}`}>
              {'01601748748'}
            </a>
          </p>
          <p>
            Email:{' '}
            <a href={`mailto:${'norashalife2025@gmail.com'}`}>
              {'norashalife2025@gmail.com'}
            </a>
          </p>
          {brand?.contactAddress && (
            <p>Address: {brand.contactAddress}</p>
          )}
        </div>

        <div>
          <Link href="#shop">SHOP</Link>
          <Link href="/track-order">TRACK ORDER</Link>
          <Link href="#contact">CONTACT</Link>
          <Link href="#contact">PRIVACY</Link>
          <Link href="#contact">DELIVERY & RETURNS</Link>
        </div>

        <small>
          © {new Date().getFullYear()} {brandName}. All rights reserved.
        </small>
      </footer>
    </main>
  );
}
