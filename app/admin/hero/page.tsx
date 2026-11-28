
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import {
  saveHeroSettings,
  saveHeroSlide,
  deleteHeroSlide,
} from './actions';
import styles from './hero.module.css';

export const dynamic = 'force-dynamic';

type PageProps = {
  searchParams: Promise<{
    edit?: string;
    saved?: string;
    deleted?: string;
    error?: string;
  }>;
};

async function getBrand() {
  return prisma.brand.upsert({
    where: { slug: 'styletech-bd' },
    update: {},
    create: {
      name: 'StyleTech BD',
      slug: 'styletech-bd',
    },
  });
}

function dateTimeValue(date: Date | null) {
  if (!date) return '';

  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
}

const promotionNames: Record<string, string> = {
  NEW_ARRIVALS: 'New Arrivals',
  FLASH_SALE: 'Flash Sale',
  SPECIAL_OFFER: 'Special Offers',
};

export default async function HeroPage({ searchParams }: PageProps) {
  await requireAdmin();

  const params = await searchParams;
  const brand = await getBrand();

  const [slides, products, editing] = await Promise.all([
    prisma.heroSlide.findMany({
      where: { brandId: brand.id },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            price: true,
            imageUrl: true,
          },
        },
      },
      orderBy: [
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    }),

    prisma.product.findMany({
      where: {
        brandId: brand.id,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        price: true,
        compareAtPrice: true,
        imageUrl: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

    params.edit
      ? prisma.heroSlide.findFirst({
          where: {
            id: params.edit,
            brandId: brand.id,
          },
        })
      : null,
  ]);

  const errors: Record<string, string> = {
    invalid: 'তথ্যগুলো সঠিকভাবে পূরণ করুন।',
    product: 'নির্বাচিত Product পাওয়া যায়নি।',
    notfound: 'Slide পাওয়া যায়নি।',
    date: 'তারিখ ও সময় সঠিকভাবে নির্বাচন করুন।',
    save: 'Slide Save করা যায়নি। আবার চেষ্টা করুন।',
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link href="/admin" className={styles.back}>
            ← Dashboard / ড্যাশবোর্ড
          </Link>

          <p className={styles.eyebrow}>
            STYLETECH BD · HOMEPAGE DESIGN
          </p>

          <h1>
            Hero Management <span>/ Promotional Hero</span>
          </h1>

          <p className={styles.sub}>
            Homepage-এর New Arrivals, Flash Sale ও Special Offers নিয়ন্ত্রণ করুন।
          </p>
        </div>

        <div className={styles.count}>
          <strong>{slides.length}</strong>
          <span>মোট Slides</span>
        </div>
      </header>

      {params.saved && (
        <div className={styles.success}>
          ✓ পরিবর্তন সফলভাবে সংরক্ষণ হয়েছে।
        </div>
      )}

      {params.deleted && (
        <div className={styles.success}>
          ✓ Slide মুছে ফেলা হয়েছে।
        </div>
      )}

      {params.error && (
        <div className={styles.error}>
          {errors[params.error] || 'একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।'}
        </div>
      )}

      {/* HERO GENERAL SETTINGS */}
      <section className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <p className={styles.eyebrow}>GENERAL CONFIGURATION</p>
            <h2>Hero Section Settings</h2>
          </div>

          <span className={brand.heroEnabled ? styles.active : styles.inactive}>
            {brand.heroEnabled ? 'ENABLED' : 'DISABLED'}
          </span>
        </div>

        <form action={saveHeroSettings} className={styles.form}>
          <label className={styles.check}>
            <input
              type="checkbox"
              name="heroEnabled"
              defaultChecked={brand.heroEnabled}
            />
            Homepage-এ Hero Section চালু রাখুন
          </label>

          <div className={styles.twoCol}>
            <label>
              Display Mode / প্রদর্শনের ধরন
              <select
                name="heroMode"
                defaultValue={brand.heroMode}
              >
                <option value="MANUAL">Manual — নিজের তৈরি Slides</option>
                <option value="AUTOMATIC">Automatic — Product অনুযায়ী</option>
              </select>
              <small>
                Automatic Mode-এ সর্বশেষ Product ও Discount Product ব্যবহার করা হবে।
              </small>
            </label>

            <label>
              Animation Style
              <select
                name="heroAnimation"
                defaultValue={brand.heroAnimation}
              >
                <option value="PREMIUM">Premium</option>
                <option value="FADE">Fade</option>
                <option value="SLIDE">Slide</option>
                <option value="ZOOM">Zoom</option>
              </select>
            </label>
          </div>

          <div className={styles.twoCol}>
            <label>
              Slide Interval / সময় (Milliseconds)
              <input
                type="number"
                name="heroInterval"
                min="3000"
                max="15000"
                step="500"
                defaultValue={brand.heroInterval}
                required
              />
              <small>সর্বনিম্ন ৩০০০ এবং সর্বোচ্চ ১৫০০০ মিলিসেকেন্ড।</small>
            </label>

            <label className={styles.check}>
              <input
                type="checkbox"
                name="heroAutoplay"
                defaultChecked={brand.heroAutoplay}
              />
              Automatic Slide Autoplay চালু রাখুন
            </label>
          </div>

          <div className={styles.formActions}>
            <button type="submit">Settings Save করুন</button>
          </div>
        </form>
      </section>

      {/* ADD / EDIT SLIDE */}
      <section className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <p className={styles.eyebrow}>PROMOTIONAL CONTENT</p>
            <h2>
              {editing ? 'Slide Edit করুন' : 'নতুন Promotional Slide যোগ করুন'}
            </h2>
          </div>

          {editing && (
            <Link href="/admin/hero" className={styles.cancel}>
              Cancel / বাতিল
            </Link>
          )}
        </div>

        <form
          action={saveHeroSlide}
          className={styles.form}
        >
          <input
            type="hidden"
            name="id"
            value={editing?.id || ''}
          />

          <input
            type="hidden"
            name="existingImageUrl"
            value={editing?.imageUrl || ''}
          />

          <label>
            Promotion Type / ক্যাম্পেইন ধরন *
            <select
              name="type"
              defaultValue={editing?.type || 'NEW_ARRIVALS'}
              required
            >
              <option value="NEW_ARRIVALS">New Arrivals</option>
              <option value="FLASH_SALE">Flash Sale</option>
              <option value="SPECIAL_OFFER">Special Offers</option>
            </select>
          </label>

          <label>
            Slide Title / প্রধান শিরোনাম *
            <input
              name="title"
              required
              maxLength={150}
              defaultValue={editing?.title || ''}
              placeholder="যেমন: Discover Our New Collection"
            />
          </label>

          <label>
            Subtitle / ছোট শিরোনাম
            <input
              name="subtitle"
              maxLength={250}
              defaultValue={editing?.subtitle || ''}
              placeholder="যেমন: Fresh Styles, New Season"
            />
          </label>

          <label>
            Description / বিস্তারিত
            <textarea
              name="description"
              rows={4}
              maxLength={3000}
              defaultValue={editing?.description || ''}
              placeholder="Promotion সম্পর্কে লিখুন..."
            />
          </label>

          <div className={styles.twoCol}>
            <label>
              Button Text
              <input
                name="buttonText"
                maxLength={60}
                defaultValue={editing?.buttonText || ''}
                placeholder="Shop Now"
              />
            </label>

            <label>
              Button Link
              <input
                name="buttonLink"
                defaultValue={editing?.buttonLink || ''}
                placeholder="/#shop"
              />
              <small>Internal link যেমন /#shop অথবা সম্পূর্ণ HTTPS URL।</small>
            </label>
          </div>

          <label>
            Select Product / Product নির্বাচন
            <select
              name="productId"
              defaultValue={editing?.productId || ''}
            >
              <option value="">কোনো Product নয় / No Product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — ৳{product.price}
                </option>
              ))}
            </select>
          </label>

          <label>
            Slide Image / ব্যানার ছবি
            {editing?.imageUrl && (
              <img
                src={editing.imageUrl}
                alt="Current hero slide"
                className={styles.preview}
              />
            )}
            <input
              type="file"
              name="imageFile"
              accept="image/jpeg,image/png,image/webp"
            />
            <small>
              JPG, PNG অথবা WEBP। সর্বোচ্চ ৫ MB।
              নতুন ছবি না দিলে আগের ছবিটি থাকবে।
            </small>
          </label>

          <div className={styles.twoCol}>
            <label>
              Sort Order / প্রদর্শনের ক্রম
              <input
                type="number"
                name="sortOrder"
                min="0"
                max="10000"
                defaultValue={editing?.sortOrder ?? 0}
              />
              <small>কম সংখ্যা আগে প্রদর্শিত হবে।</small>
            </label>

            <label className={styles.check}>
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={editing?.isActive ?? true}
              />
              এই Slide Active রাখুন
            </label>
          </div>

          <div className={styles.twoCol}>
            <label>
              শুরু হওয়ার সময় / Start Date
              <input
                type="datetime-local"
                name="startsAt"
                defaultValue={dateTimeValue(editing?.startsAt || null)}
              />
            </label>

            <label>
              শেষ হওয়ার সময় / End Date
              <input
                type="datetime-local"
                name="endsAt"
                defaultValue={dateTimeValue(editing?.endsAt || null)}
              />
            </label>
          </div>

          <div className={styles.formActions}>
            <button type="submit">
              {editing ? 'পরিবর্তন Save করুন' : 'নতুন Slide যোগ করুন'}
            </button>
          </div>
        </form>

        <p className={styles.hint}>
          তারিখ ফাঁকা রাখলে Slide-এর জন্য কোনো নির্দিষ্ট সময়সীমা নির্ধারিত হবে না।
        </p>
      </section>

      {/* SLIDE LIST */}
      <section className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <p className={styles.eyebrow}>YOUR PROMOTIONS</p>
            <h2>সকল Hero Slides</h2>
          </div>

          <span className={styles.total}>
            {slides.length} SLIDES
          </span>
        </div>

        {slides.length === 0 ? (
          <div className={styles.empty}>
            <span>◇</span>
            <strong>এখনো কোনো Slide তৈরি করা হয়নি।</strong>
            <small>উপরের Form ব্যবহার করে প্রথম Slide তৈরি করুন।</small>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>IMAGE</th>
                  <th>TITLE</th>
                  <th>TYPE</th>
                  <th>PRODUCT</th>
                  <th>ORDER</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {slides.map((slide) => (
                  <tr key={slide.id}>
                    <td>
                      {slide.imageUrl ? (
                        <img
                          src={slide.imageUrl}
                          alt={slide.title}
                          className={styles.thumb}
                        />
                      ) : (
                        <span className={styles.noImage}>No Image</span>
                      )}
                    </td>

                    <td>
                      <strong>{slide.title}</strong>
                      <small>{slide.subtitle || 'No subtitle'}</small>
                    </td>

                    <td>
                      {promotionNames[slide.type] || slide.type}
                    </td>

                    <td>{slide.product?.name || '—'}</td>

                    <td>{slide.sortOrder}</td>

                    <td>
                      <span className={slide.isActive ? styles.active : styles.inactive}>
                        {slide.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>

                    <td>
                      <div className={styles.actions}>
                        <Link href={`/admin/hero?edit=${slide.id}`}>
                          Edit
                        </Link>

                        <form action={deleteHeroSlide}>
                          <input
                            type="hidden"
                            name="id"
                            value={slide.id}
                          />
                          <button type="submit">Delete</button>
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
        <Link href="/admin">BACK TO DASHBOARD ↗</Link>
      </footer>
    </main>
  );
}
