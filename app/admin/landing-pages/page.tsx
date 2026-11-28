
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { toggleCampaignStatus } from './actions';
import styles from './landing-pages.module.css';

export const dynamic = 'force-dynamic';

async function getLandingPages() {
  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    throw new Error('StyleTech BD brand not found');
  }

  const pages = await prisma.landingPage.findMany({
    where: { brandId: brand.id },
    include: {
      product: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return pages;
}

export default async function LandingPagesAdmin() {
  await requireAdmin();

  const pages = await getLandingPages();

  const published = pages.filter(
    (page) => page.status === 'PUBLISHED'
  ).length;

  const drafts = pages.filter(
    (page) => page.status !== 'PUBLISHED'
  ).length;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link href="/admin" className={styles.back}>
            ← Dashboard
          </Link>

          <p className={styles.eyebrow}>
            STYLETECH BD / CAMPAIGN MANAGEMENT
          </p>

          <h1>Campaign Pages</h1>

          <p className={styles.subtitle}>
            Facebook Ads-এর জন্য Premium Product Landing Pages পরিচালনা করুন।
          </p>
        </div>

        <Link
          href="/admin/landing-pages/new"
          className={styles.createButton}
        >
          + Create Campaign
        </Link>
      </header>

      <section className={styles.stats}>
        <article className={styles.statCard}>
          <span>Total Campaign Pages</span>
          <strong>{pages.length}</strong>
        </article>

        <article className={styles.statCard}>
          <span>Published Pages</span>
          <strong>{published}</strong>
        </article>

        <article className={styles.statCard}>
          <span>Draft Pages</span>
          <strong>{drafts}</strong>
        </article>
      </section>

      <section className={styles.content}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Your Campaign Pages</h2>
            <p>আপনার তৈরি করা সব Campaign Landing Page</p>
          </div>

          <span className={styles.total}>
            {pages.length} CAMPAIGNS
          </span>
        </div>

        {pages.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>✧</div>
            <h3>এখনো কোনো Campaign Page তৈরি হয়নি</h3>
            <p>
              আপনার প্রথম Product Campaign তৈরি করে Facebook Ads-এ ব্যবহার
              শুরু করুন।
            </p>

            <Link
              href="/admin/landing-pages/new"
              className={styles.createButton}
            >
              + Create Your First Campaign
            </Link>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>CAMPAIGN NAME</th>
                  <th>CONNECTED PRODUCT</th>
                  <th>STATUS</th>
                  <th>LAST UPDATED</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {pages.map((page) => (
                  <tr key={page.id}>
                    <td>
                      <div className={styles.campaignName}>
                        <strong>{page.title}</strong>
                        <small>/{page.slug}</small>
                      </div>
                    </td>

                    <td>
                      {page.product ? (
                        <span className={styles.productName}>
                          {page.product.name}
                        </span>
                      ) : (
                        <span className={styles.noProduct}>
                          No product linked
                        </span>
                      )}
                    </td>

                    <td>
                      <span
                        className={
                          page.status === 'PUBLISHED'
                            ? styles.published
                            : styles.draft
                        }
                      >
                        {page.status === 'PUBLISHED'
                          ? 'PUBLISHED'
                          : 'DRAFT'}
                      </span>
                    </td>

                    <td>
                      {new Intl.DateTimeFormat('en-GB').format(
                        page.updatedAt
                      )}
                    </td>

                    <td>
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                        }}
                      >
                        <Link
                          href={`/admin/landing-pages/${page.id}/edit`}
                          className={styles.editButton}
                        >
                          Edit
                        </Link>

                        <form action={toggleCampaignStatus}>
                          <input
                            type="hidden"
                            name="campaignId"
                            value={page.id}
                          />

                          <button
                            type="submit"
                            className={styles.editButton}
                          >
                            {page.status === 'PUBLISHED'
                              ? 'Unpublish'
                              : 'Publish'}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className={styles.footer}>
        © 2026 STYLETECH BD
        <span>PREMIUM CAMPAIGN MANAGEMENT</span>
      </footer>
    </main>
  );
}
