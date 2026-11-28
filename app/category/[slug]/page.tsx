
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const formatPrice = (price: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(price)}`;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
  });

  if (!brand) notFound();

  const category = await prisma.category.findFirst({
    where: {
      slug,
      brandId: brand.id,
    },
  });

  if (!category) notFound();

  const products = await prisma.product.findMany({
    where: {
      brandId: brand.id,
      categoryId: category.id,
      isActive: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <main>
      <div className="announcement">
        STYLETECH BD · DISCOVER YOUR STYLE
      </div>

      <header className="header">
        <Link className="logo" href="/">
          STYLETECH <span>BD</span>
        </Link>

        <nav>
          <Link href="/">HOME</Link>
          <Link href="/#shop">SHOP</Link>
          <Link href="/#categories">COLLECTIONS</Link>
          <Link href="/#story">OUR STORY</Link>
          <Link href="/track-order">TRACK ORDER</Link>
        </nav>

        <div className="actions">
          <Link href="/#shop">SEARCH</Link>
          <Link href="/#shop">BAG (0)</Link>
          <Link href="/track-order">TRACK ORDER</Link>
        </div>
      </header>

      <section className="section products-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">EXPLORE OUR COLLECTION</p>
            <h2>{category.name.toUpperCase()}</h2>
            <p>
              Discover products from our {category.name} collection.
            </p>
          </div>

          <Link href="/" className="text-link">
            ← BACK HOME
          </Link>
        </div>

        <div className="products">
          {products.map((product) => (
            <article className="product" key={product.id}>
              <Link
                href={`/product/${product.slug}`}
                style={{
                  display: 'block',
                  color: 'inherit',
                  textDecoration: 'none',
                }}
              >
                <div className="product-image">
                  <span>{category.name}</span>

                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="real-product-image"
                    />
                  ) : (
                    <div className="product-shape">✦</div>
                  )}
                </div>

                <div className="product-meta">
                  <div>
                    <h3>{product.name}</h3>
                    <p>{formatPrice(product.price)}</p>
                  </div>
                  <span>VIEW DETAILS →</span>
                </div>
              </Link>
            </article>
          ))}

          {products.length === 0 && (
            <p>No products found in this category yet.</p>
          )}
        </div>
      </section>

      <footer>
        <Link className="logo" href="/">
          STYLETECH <span>BD</span>
        </Link>

        <p>Style. Quality. Confidence.</p>

        <div>
          <Link href="/track-order">TRACK ORDER</Link>
        </div>

        <small>
          © 2026 StyleTech BD. All rights reserved.
        </small>
      </footer>
    </main>
  );
}
