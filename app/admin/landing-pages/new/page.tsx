
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { createLandingPage } from './actions';

export const dynamic = 'force-dynamic';

export default async function NewLandingPage() {
  await requireAdmin();

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    throw new Error('StyleTech BD brand not found.');
  }

  const products = await prisma.product.findMany({
    where: {
      brandId: brand.id,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      price: true,
      stock: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#f8f9fb',
        padding: '40px 20px',
        color: '#171717',
      }}
    >
      <div style={{ maxWidth: '850px', margin: '0 auto' }}>
        <Link
          href="/admin/landing-pages"
          style={{
            color: '#555',
            textDecoration: 'none',
            fontSize: '14px',
          }}
        >
          ← Back to Campaign Pages
        </Link>

        <div style={{ marginTop: '28px', marginBottom: '30px' }}>
          <p
            style={{
              color: '#b58b45',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '2px',
            }}
          >
            STYLETECH BD / NEW CAMPAIGN
          </p>

          <h1 style={{ fontSize: '32px', margin: '10px 0' }}>
            Create Campaign Page
          </h1>

          <p style={{ color: '#777', lineHeight: 1.7 }}>
            Facebook Ads-এর জন্য আপনার Product দিয়ে একটি Premium
            Campaign Landing Page তৈরি করুন।
          </p>
        </div>

        <form
          action={createLandingPage}
          style={{
            background: 'rgba(255,255,255,0.9)',
            border: '1px solid #e8e8ec',
            borderRadius: '18px',
            padding: '30px',
            boxShadow: '0 12px 40px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ marginBottom: '26px' }}>
            <h2 style={{ fontSize: '19px', marginBottom: '8px' }}>
              Campaign Information
            </h2>

            <p style={{ color: '#888', fontSize: '13px' }}>
              প্রথমে Campaign-এর নাম ও Product নির্বাচন করুন।
            </p>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label
              htmlFor="title"
              style={{
                display: 'block',
                fontWeight: 600,
                fontSize: '14px',
                marginBottom: '9px',
              }}
            >
              Campaign Name
            </label>

            <input
              id="title"
              name="title"
              type="text"
              required
              minLength={3}
              maxLength={100}
              placeholder="যেমন: Premium Sneakers Campaign"
              style={{
                width: '100%',
                padding: '14px',
                border: '1px solid #dedee3',
                borderRadius: '10px',
                fontSize: '15px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />

            <p style={{ color: '#999', fontSize: '12px', marginTop: '8px' }}>
              এই নামটি আপনার Admin Dashboard-এ Campaign চিনতে সাহায্য করবে।
            </p>
          </div>

          <div style={{ marginBottom: '28px' }}>
            <label
              htmlFor="productId"
              style={{
                display: 'block',
                fontWeight: 600,
                fontSize: '14px',
                marginBottom: '9px',
              }}
            >
              Select Product
            </label>

            <select
              id="productId"
              name="productId"
              required
              defaultValue=""
              style={{
                width: '100%',
                padding: '14px',
                border: '1px solid #dedee3',
                borderRadius: '10px',
                fontSize: '15px',
                background: '#fff',
                boxSizing: 'border-box',
              }}
            >
              <option value="" disabled>
                Choose a product
              </option>

              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — ৳
                  {new Intl.NumberFormat('en-BD').format(product.price)}
                  {' | Stock: '}
                  {product.stock}
                </option>
              ))}
            </select>

            {products.length === 0 && (
              <p style={{ color: '#c0392b', fontSize: '13px', marginTop: '8px' }}>
                কোনো Active Product পাওয়া যায়নি। আগে Product Management থেকে
                একটি Product Active করুন।
              </p>
            )}
          </div>

          <div
            style={{
              background: '#faf8f3',
              border: '1px solid #eee5d5',
              borderRadius: '12px',
              padding: '17px',
              marginBottom: '28px',
            }}
          >
            <strong style={{ fontSize: '14px' }}>
              Premium Design Selected
            </strong>

            <p style={{ color: '#777', fontSize: '13px', lineHeight: 1.7, margin: '8px 0 0' }}>
              White Luxury Glassmorphism — Pure White, Frosted Glass,
              Soft Silver, Premium Red এবং Champagne Gold accents।
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <Link
              href="/admin/landing-pages"
              style={{
                padding: '13px 20px',
                border: '1px solid #ddd',
                borderRadius: '10px',
                color: '#555',
                textDecoration: 'none',
                fontSize: '14px',
              }}
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={products.length === 0}
              style={{
                padding: '13px 23px',
                border: 'none',
                borderRadius: '10px',
                background: products.length === 0 ? '#aaa' : '#c6283d',
                color: '#fff',
                fontWeight: 700,
                fontSize: '14px',
                cursor: products.length === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              Save as Draft →
            </button>
          </div>

          <p style={{ color: '#999', fontSize: '12px', marginTop: '18px' }}>
            Campaign প্রথমে Draft হিসেবে Save হবে। Save করলেই এটি
            Public Website-এ প্রকাশিত হবে না।
          </p>
        </form>
      </div>
    </main>
  );
}
