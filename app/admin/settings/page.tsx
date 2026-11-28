
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { saveSettings } from './actions';

export const dynamic = 'force-dynamic';

const inputStyle = {
  width: '100%',
  padding: '13px 14px',
  border: '1px solid #38332b',
  borderRadius: '8px',
  background: '#151515',
  color: '#ffffff',
  fontSize: '14px',
  outline: 'none',
};

const labelStyle = {
  display: 'block',
  color: '#d7c49d',
  fontSize: '13px',
  fontWeight: 600 as const,
  marginBottom: '8px',
};

const cardStyle = {
  background: '#111111',
  border: '1px solid #302b23',
  borderRadius: '12px',
  padding: '24px',
  marginBottom: '22px',
};

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
  });

  if (!brand) {
    throw new Error('StyleTech BD brand not found.');
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#090909',
        color: '#ffffff',
        padding: '30px 20px',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <div style={{ maxWidth: '1050px', margin: '0 auto' }}>
        <Link
          href="/admin"
          style={{
            color: '#c9a45d',
            textDecoration: 'none',
            fontSize: '14px',
          }}
        >
          ← Back to Dashboard
        </Link>

        <header style={{ margin: '28px 0' }}>
          <p
            style={{
              color: '#c9a45d',
              fontSize: '12px',
              letterSpacing: '2px',
            }}
          >
            STYLETECH BD / ADMIN CONSOLE
          </p>

          <h1 style={{ fontSize: '30px', margin: '10px 0' }}>
            Website Settings
          </h1>

          <p style={{ color: '#999', fontSize: '14px' }}>
            আপনার ওয়েবসাইটের সকল গুরুত্বপূর্ণ সেটিংস এখান থেকে নিয়ন্ত্রণ করুন।
          </p>
        </header>

        {params.saved === '1' && (
          <div
            style={{
              padding: '14px',
              marginBottom: '20px',
              borderRadius: '8px',
              background: '#12351f',
              color: '#8ce5a5',
            }}
          >
            Settings সফলভাবে সংরক্ষণ হয়েছে।
          </div>
        )}

        {params.error && (
          <div
            style={{
              padding: '14px',
              marginBottom: '20px',
              borderRadius: '8px',
              background: '#391b1b',
              color: '#ffaaaa',
            }}
          >
            Settings সংরক্ষণ করা যায়নি। তথ্য ও Image File পরীক্ষা করে আবার চেষ্টা করুন।
            Error: {params.error}
          </div>
        )}

        <form action={saveSettings}>
          <section style={cardStyle}>
            <h2 style={{ fontSize: '19px', marginTop: 0 }}>
              General Settings
            </h2>

            <p style={{ color: '#999', fontSize: '13px', marginBottom: '22px' }}>
              Website name, tagline এবং যোগাযোগের তথ্য।
            </p>

            <div style={{ marginBottom: '18px' }}>
              <label style={labelStyle}>Website Name *</label>
              <input
                name="name"
                defaultValue={brand.name}
                required
                maxLength={150}
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label style={labelStyle}>Website Tagline</label>
              <input
                name="tagline"
                defaultValue={brand.tagline || ''}
                maxLength={300}
                placeholder="Your style, your identity."
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
              <div>
                <label style={labelStyle}>Contact Phone</label>
                <input
                  name="contactPhone"
                  defaultValue={brand.contactPhone || ''}
                  maxLength={50}
                  placeholder="01XXXXXXXXX"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Contact Email</label>
                <input
                  name="contactEmail"
                  type="email"
                  defaultValue={brand.contactEmail || ''}
                  maxLength={254}
                  placeholder="info@example.com"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginTop: '18px' }}>
              <label style={labelStyle}>Contact Address</label>
              <textarea
                name="contactAddress"
                defaultValue={brand.contactAddress || ''}
                maxLength={2000}
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
          </section>

          <section style={cardStyle}>
            <h2 style={{ fontSize: '19px', marginTop: 0 }}>
              Branding Settings
            </h2>

            <p style={{ color: '#999', fontSize: '13px', marginBottom: '22px' }}>
              Website Logo এবং Browser Favicon পরিবর্তন করুন।
            </p>

            <div style={{ marginBottom: '24px' }}>
              <label style={labelStyle}>Website Logo</label>

              {brand.logoUrl && (
                <div style={{ marginBottom: '12px' }}>
                  <img
                    src={brand.logoUrl}
                    alt="Current website logo"
                    style={{
                      maxWidth: '180px',
                      maxHeight: '90px',
                      objectFit: 'contain',
                      background: '#222',
                      padding: '10px',
                      borderRadius: '8px',
                    }}
                  />
                </div>
              )}

              <input
                name="logoFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ color: '#bbb', display: 'block', marginBottom: '10px' }}
              />

              <small style={{ color: '#888' }}>
                JPG, PNG অথবা WebP। সর্বোচ্চ 2 MB।
              </small>

              {brand.logoUrl && (
                <label style={{ display: 'block', marginTop: '12px', color: '#ccc', fontSize: '13px' }}>
                  <input type="checkbox" name="removeLogo" /> বর্তমান Logo সরিয়ে দিন
                </label>
              )}
            </div>

            <div>
              <label style={labelStyle}>Website Favicon</label>

              {brand.faviconUrl && (
                <div style={{ marginBottom: '12px' }}>
                  <img
                    src={brand.faviconUrl}
                    alt="Current website favicon"
                    style={{
                      width: '48px',
                      height: '48px',
                      objectFit: 'contain',
                      background: '#222',
                      padding: '6px',
                      borderRadius: '8px',
                    }}
                  />
                </div>
              )}

              <input
                name="faviconFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ color: '#bbb', display: 'block', marginBottom: '10px' }}
              />

              <small style={{ color: '#888' }}>
                JPG, PNG অথবা WebP। সর্বোচ্চ 1 MB।
              </small>

              {brand.faviconUrl && (
                <label style={{ display: 'block', marginTop: '12px', color: '#ccc', fontSize: '13px' }}>
                  <input type="checkbox" name="removeFavicon" /> বর্তমান Favicon সরিয়ে দিন
                </label>
              )}
            </div>
          </section>

          <section style={cardStyle}>
            <h2 style={{ fontSize: '19px', marginTop: 0 }}>
              Theme Colors
            </h2>

            <p style={{ color: '#999', fontSize: '13px', marginBottom: '22px' }}>
              Website-এর Primary ও Secondary Color নির্বাচন করুন।
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
              <div>
                <label style={labelStyle}>Primary Color</label>
                <input
                  name="primaryColor"
                  type="color"
                  defaultValue={brand.primaryColor}
                  style={{
                    width: '100%',
                    height: '55px',
                    padding: '5px',
                    background: '#151515',
                    border: '1px solid #38332b',
                    borderRadius: '8px',
                  }}
                />
                <small style={{ color: '#888' }}>
                  Gold / Accent Color
                </small>
              </div>

              <div>
                <label style={labelStyle}>Secondary Color</label>
                <input
                  name="secondaryColor"
                  type="color"
                  defaultValue={brand.secondaryColor}
                  style={{
                    width: '100%',
                    height: '55px',
                    padding: '5px',
                    background: '#151515',
                    border: '1px solid #38332b',
                    borderRadius: '8px',
                  }}
                />
                <small style={{ color: '#888' }}>
                  Background / Secondary Color
                </small>
              </div>
            </div>
          </section>

          <section style={cardStyle}>
            <h2 style={{ fontSize: '19px', marginTop: 0 }}>
              Header Settings
            </h2>

            <label style={labelStyle}>Announcement Text</label>
            <textarea
              name="headerAnnouncement"
              defaultValue={brand.headerAnnouncement || ''}
              maxLength={500}
              rows={3}
              placeholder="Welcome to StyleTech BD!"
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </section>

          <section style={cardStyle}>
            <h2 style={{ fontSize: '19px', marginTop: 0 }}>
              Footer Settings
            </h2>

            <label style={labelStyle}>Footer Text</label>
            <textarea
              name="footerText"
              defaultValue={brand.footerText || ''}
              maxLength={2000}
              rows={4}
              placeholder="© 2026 StyleTech BD. All rights reserved."
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </section>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '35px',
            }}
          >
            <Link
              href="/admin"
              style={{
                padding: '14px 24px',
                border: '1px solid #514735',
                borderRadius: '8px',
                color: '#ddd',
                textDecoration: 'none',
              }}
            >
              Cancel
            </Link>

            <button
              type="submit"
              style={{
                padding: '14px 30px',
                border: 'none',
                borderRadius: '8px',
                background: '#c9a45d',
                color: '#090909',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              Save All Settings
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
