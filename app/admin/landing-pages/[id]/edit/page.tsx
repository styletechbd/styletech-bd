
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { saveCampaignContent } from './actions';
import CampaignGalleryEditor from './campaign-gallery-editor';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ id: string }>;
};

function getString(
  value: unknown,
  key: string,
): string {
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    key in value
  ) {
    const result = (value as Record<string, unknown>)[key];
    return typeof result === 'string' ? result : '';
  }

  return '';
}

function getStringArray(
  value: unknown,
  key: string,
): string[] {
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    key in value
  ) {
    const result = (value as Record<string, unknown>)[key];

    if (Array.isArray(result)) {
      return result.filter(
        (item): item is string => typeof item === 'string'
      );
    }
  }

  return [];
}

export default async function EditLandingPage({ params }: PageProps) {
  await requireAdmin();

  const { id } = await params;

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    notFound();
  }

  const campaign = await prisma.landingPage.findFirst({
    where: {
      id,
      brandId: brand.id,
    },
    include: {
      product: {
        include: {
          images: {
            orderBy: { sortOrder: 'asc' },
          },
          sizes: {
            orderBy: { sortOrder: 'asc' },
          },
        },
      },
    },
  });

  if (!campaign) {
    notFound();
  }

  const content = campaign.content;

  const productDetails = (
    content &&
    typeof content === 'object' &&
    !Array.isArray(content)
  )
    ? content.productDetails
    : null;

  const heroImageUrl = getString(content, 'heroImageUrl');
  const mobileHeroImageUrl = getString(content, 'mobileHeroImageUrl');

  const sizeGuide = (
    content &&
    typeof content === 'object' &&
    !Array.isArray(content)
  )
    ? content.sizeGuide
    : null;

  const savedGalleryIds = getStringArray(
    content,
    'galleryImageIds'
  );

  const galleryImages = (campaign.product?.images ?? [])
    .slice(0, 5)
    .map((image) => ({
      id: image.id,
      url: image.url,
    }));

  const inputStyle = {
    width: '100%',
    padding: '13px 14px',
    border: '1px solid #dedee5',
    borderRadius: '10px',
    fontSize: '14px',
    background: '#fff',
    boxSizing: 'border-box' as const,
    color: '#222',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '14px',
    fontWeight: 600,
    marginBottom: '9px',
    color: '#333',
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#f8f9fb',
        padding: '35px 20px',
        color: '#171717',
      }}
    >
      <div style={{ maxWidth: '950px', margin: '0 auto' }}>
        <Link
          href="/admin/landing-pages"
          style={{
            color: '#666',
            textDecoration: 'none',
            fontSize: '14px',
          }}
        >
          ← Back to Campaign Pages
        </Link>

        <header style={{ margin: '28px 0' }}>
          <p
            style={{
              color: '#b58b45',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '2px',
            }}
          >
            STYLETECH BD / PREMIUM EDITOR
          </p>

          <h1 style={{ fontSize: '30px', margin: '10px 0' }}>
            Campaign Editor
          </h1>

          <p style={{ color: '#777', lineHeight: 1.7 }}>
            আপনার Campaign-এর Content নিজের মতো সাজিয়ে নিন।
          </p>
        </header>

        <section
          style={{
            background: '#fff',
            border: '1px solid #e8e8ec',
            borderRadius: '16px',
            padding: '22px',
            marginBottom: '22px',
          }}
        >
          <p style={{ color: '#999', fontSize: '12px', margin: 0 }}>
            CONNECTED PRODUCT
          </p>

          <h2 style={{ fontSize: '21px', margin: '9px 0' }}>
            {campaign.product?.name || 'No Product Connected'}
          </h2>

          {campaign.product && (
            <p style={{ color: '#777', fontSize: '14px', margin: 0 }}>
              Price: ৳
              {new Intl.NumberFormat('en-BD').format(
                campaign.product.price
              )}
              {' · '}
              {campaign.product.images.length} Images
              {' · '}
              {campaign.product.sizes.length} Sizes
            </p>
          )}
        </section>

        <CampaignGalleryEditor
          campaignId={campaign.id}
          images={galleryImages}
          initialImageIds={savedGalleryIds}
        />

        <form
          action={saveCampaignContent}
          style={{
            background: '#fff',
            border: '1px solid #e8e8ec',
            borderRadius: '18px',
            padding: '28px',
            boxShadow: '0 12px 40px rgba(0,0,0,0.035)',
            marginTop: '22px',
          }}
        >
          <input type="hidden" name="id" value={campaign.id} />

          <section style={{ marginBottom: '30px' }}>
            <h2 style={{ fontSize: '20px', marginBottom: '20px' }}>
              01. Campaign Information
            </h2>

            <label htmlFor="title" style={labelStyle}>
              Campaign Name
            </label>

            <input
              id="title"
              name="title"
              type="text"
              required
              minLength={3}
              maxLength={100}
              defaultValue={campaign.title}
              style={inputStyle}
            />

            <p style={{ color: '#999', fontSize: '12px' }}>
              Campaign-এর নাম Admin Dashboard-এ ব্যবহৃত হবে।
            </p>
          </section>

          <hr style={{ border: 0, borderTop: '1px solid #eee' }} />

          <section style={{ margin: '28px 0' }}>
            <h2 style={{ fontSize: '20px', marginBottom: '20px' }}>
              02. Hero Section
            </h2>

            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="heroEyebrow" style={labelStyle}>Small Label / Eyebrow Text</label>
              <input id="heroEyebrow" name="heroEyebrow" type="text" maxLength={120} defaultValue={getString(content, 'heroEyebrow') || 'NORASHA · PREMIUM COLLECTION'} placeholder="NORASHA · PREMIUM COLLECTION" style={inputStyle} />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="heroTitle" style={labelStyle}>
                Main Headline
              </label>

              <input
                id="heroTitle"
                name="heroTitle"
                type="text"
                maxLength={1000}
                defaultValue={getString(content, 'heroTitle')}
                placeholder="যেমন: Step Into Premium Comfort"
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="heroSubtitle" style={labelStyle}>
                Hero Description
              </label>

              <textarea
                id="heroSubtitle"
                name="heroSubtitle"
                rows={4}
                maxLength={1000}
                defaultValue={getString(content, 'heroSubtitle')}
                placeholder="আপনার Product-এর আকর্ষণীয় বিবরণ লিখুন..."
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="heroImage" style={labelStyle}>Hero Banner Image / ব্যানার ছবি</label>
              {heroImageUrl && <img src={heroImageUrl} alt="Current campaign hero banner" style={{ display: 'block', width: '100%', maxHeight: '220px', objectFit: 'cover', borderRadius: '10px', marginBottom: '12px' }} />}
              <input id="heroImage" name="heroImage" type="file" accept="image/jpeg,image/png,image/webp" style={inputStyle} />
              <p style={{ color: '#999', fontSize: '12px', margin: '8px 0 0' }}>Desktop / Laptop-এর জন্য Wide Banner (প্রস্তাবিত 1920×700 px)। সর্বোচ্চ ৫ MB।</p>
            </div>
            <div style={{ marginBottom: '20px', padding: '18px', border: '1px solid #e8e8ec', borderRadius: '12px', background: '#fbfafb' }}>
              <label htmlFor="mobileHeroImage" style={labelStyle}>Mobile Hero Banner Image / মোবাইল ব্যানার (ঐচ্ছিক)</label>
              {mobileHeroImageUrl && <img src={mobileHeroImageUrl} alt="Current mobile campaign hero banner" style={{ display: 'block', width: 'min(100%, 240px)', maxHeight: '300px', objectFit: 'contain', objectPosition: 'top', borderRadius: '10px', marginBottom: '12px', background: '#f1eef0' }} />}
              <input id="mobileHeroImage" name="mobileHeroImage" type="file" accept="image/jpeg,image/png,image/webp" style={inputStyle} />
              <p style={{ color: '#777', fontSize: '12px', lineHeight: 1.6, margin: '8px 0 0' }}>মোবাইলের জন্য আলাদা Portrait Banner আপলোড করুন (প্রস্তাবিত 1080×1350 px বা 4:5)। সর্বোচ্চ ৫ MB। এটি শুধু মোবাইলে দেখাবে। না দিলে Desktop Banner-টি মোবাইলে smart positioning দিয়ে দেখানো হবে।</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              <div>
                <label htmlFor="heroAlignment" style={labelStyle}>Text Alignment</label>
                <select id="heroAlignment" name="heroAlignment" defaultValue={getString(content, 'heroAlignment') || 'CENTER'} style={inputStyle}>
                  <option value="CENTER">Center</option><option value="LEFT">Left</option>
                </select>
              </div>
              <div>
                <label htmlFor="heroHeight" style={labelStyle}>Banner Height</label>
                <select id="heroHeight" name="heroHeight" defaultValue={getString(content, 'heroHeight') || 'STANDARD'} style={inputStyle}>
                  <option value="COMPACT">Compact</option><option value="STANDARD">Standard</option><option value="TALL">Tall</option>
                </select>
              </div>
              <div>
                <label htmlFor="heroOverlay" style={labelStyle}>Image Overlay</label>
                <select id="heroOverlay" name="heroOverlay" defaultValue={getString(content, 'heroOverlay') || 'MEDIUM'} style={inputStyle}>
                  <option value="LIGHT">Light</option><option value="MEDIUM">Medium</option><option value="DARK">Dark</option>
                </select>
              </div>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="heroStyle" style={labelStyle}>Hero Banner Style</label>
              <select id="heroStyle" name="heroStyle" defaultValue={getString(content, 'heroStyle') || 'IMAGE_BACKGROUND'} style={inputStyle}>
                <option value="IMAGE_BACKGROUND">Full-width Image Banner</option>
                <option value="SPLIT">Left-aligned Image Banner</option>
              </select>
            </div>
            <div>
              <label htmlFor="buttonText" style={labelStyle}>
                Order Button Text
              </label>

              <input
                id="buttonText"
                name="buttonText"
                type="text"
                maxLength={1000}
                defaultValue={getString(content, 'buttonText') || 'অর্ডার করুন'}
                placeholder="অর্ডার করুন"
                style={inputStyle}
              />
            </div>
          </section>

          <hr style={{ border: 0, borderTop: '1px solid #eee' }} />

          <section style={{ margin: '28px 0' }}>
            <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>
              03. Product Details
            </h2>

            <p style={{ color: '#888', fontSize: '13px', marginBottom: '20px' }}>
              Product-এর Material, Design, Comfort, Sole এবং Quality-এর
              বিবরণ লিখুন।
            </p>

            <div style={{ display: 'grid', gap: '18px' }}>
              <div>
                <label htmlFor="material" style={labelStyle}>
                  Material
                </label>
                <textarea
                  id="material"
                  name="material"
                  rows={2}
                  maxLength={1000}
                  defaultValue={getString(productDetails, 'material')}
                  placeholder="Product-এর Material সম্পর্কে লিখুন"
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <label htmlFor="design" style={labelStyle}>
                  Design
                </label>
                <textarea
                  id="design"
                  name="design"
                  rows={2}
                  maxLength={1000}
                  defaultValue={getString(productDetails, 'design')}
                  placeholder="Product-এর Design সম্পর্কে লিখুন"
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <label htmlFor="comfort" style={labelStyle}>
                  Comfort
                </label>
                <textarea
                  id="comfort"
                  name="comfort"
                  rows={2}
                  maxLength={1000}
                  defaultValue={getString(productDetails, 'comfort')}
                  placeholder="ব্যবহারের Comfort সম্পর্কে লিখুন"
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <label htmlFor="sole" style={labelStyle}>
                  Sole
                </label>
                <textarea
                  id="sole"
                  name="sole"
                  rows={2}
                  maxLength={1000}
                  defaultValue={getString(productDetails, 'sole')}
                  placeholder="Sole সম্পর্কে লিখুন"
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <label htmlFor="quality" style={labelStyle}>
                  Quality
                </label>
                <textarea
                  id="quality"
                  name="quality"
                  rows={2}
                  maxLength={1000}
                  defaultValue={getString(productDetails, 'quality')}
                  placeholder="Product Quality সম্পর্কে লিখুন"
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            </div>
          </section>

          <hr style={{ border: 0, borderTop: '1px solid #eee' }} />

          <section style={{ margin: '28px 0' }}>
            <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>
              04. Size Guide Settings
            </h2>

            <p style={{ color: '#888', fontSize: '13px', marginBottom: '20px' }}>
              Customer-কে সঠিক জুতার Size নির্বাচন করতে সাহায্য করার
              জন্য নির্দেশনা লিখুন।
            </p>

            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="sizeGuideTitle" style={labelStyle}>
                Size Guide Title
              </label>

              <input
                id="sizeGuideTitle"
                name="sizeGuideTitle"
                type="text"
                maxLength={1000}
                defaultValue={getString(sizeGuide, 'title') || 'সঠিক জুতার সাইজ নির্বাচন করুন'}
                placeholder="সঠিক জুতার সাইজ নির্বাচন করুন"
                style={inputStyle}
              />
            </div>

            <div>
              <label htmlFor="sizeGuideDescription" style={labelStyle}>
                Size Guide Instructions
              </label>

              <textarea
                id="sizeGuideDescription"
                name="sizeGuideDescription"
                rows={4}
                maxLength={1000}
                defaultValue={getString(sizeGuide, 'description') || 'পায়ের দৈর্ঘ্য অনুযায়ী আপনার উপযুক্ত জুতার সাইজ নির্বাচন করুন।'}
                placeholder="Customer-কে সাইজ নির্বাচন করার নির্দেশনা লিখুন..."
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <div
              style={{
                background: '#f8f9fb',
                border: '1px solid #e8e8ec',
                borderRadius: '10px',
                padding: '14px',
                marginTop: '18px',
              }}
            >
              <strong style={{ fontSize: '13px' }}>
                Available Product Sizes
              </strong>

              <p style={{ color: '#777', fontSize: '13px', marginBottom: 0 }}>
                {campaign.product?.sizes.length
                  ? campaign.product.sizes
                      .map((size) => size.value)
                      .join(' · ')
                  : 'এই Product-এর জন্য কোনো Size যোগ করা হয়নি।'}
              </p>

              <p style={{ color: '#999', fontSize: '12px', marginBottom: 0 }}>
                Size Selection-এর অপশনগুলো Product Management-এ সংরক্ষিত
                Size থেকে নেওয়া হবে।
              </p>
            </div>
          </section>

          <div
            style={{
              background: '#faf8f3',
              border: '1px solid #eee5d5',
              borderRadius: '12px',
              padding: '17px',
              marginBottom: '25px',
            }}
          >
            <strong>White Luxury Glassmorphism</strong>
            <p style={{ color: '#777', fontSize: '13px', marginBottom: 0 }}>
              Pure White, Frosted Glass, Soft Silver, Premium Red এবং
              Champagne Gold accents।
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
              style={{
                padding: '13px 25px',
                border: 'none',
                borderRadius: '10px',
                background: '#c6283d',
                color: '#fff',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              Save Changes →
            </button>
          </div>

          <p style={{ color: '#999', fontSize: '12px', marginTop: '18px' }}>
            Save Changes করলে Campaign-এর Content আপডেট হবে।
            Campaign-এর বর্তমান Draft বা Published Status পরিবর্তন হবে না।
          </p>
        </form>
      </div>
    </main>
  );
}
