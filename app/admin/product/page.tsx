
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { deleteProduct, saveProduct } from './actions';
import styles from './products.module.css';

export const dynamic = 'force-dynamic';

type PageProps = {
  searchParams: Promise<{
    edit?: string;
    saved?: string;
    deleted?: string;
    archived?: string;
    error?: string;
  }>;
};

const money = (value: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(value)}`;

async function getDefaultBrand() {
  return prisma.brand.upsert({
    where: { slug: 'styletech-bd' },
    update: {},
    create: { name: 'StyleTech BD', slug: 'styletech-bd' },
  });
}

export default async function ProductsPage({ searchParams }: PageProps) {
  await requireAdmin();

  const params = await searchParams;
  const brand = await getDefaultBrand();

  const [products, categories, editing] = await Promise.all([
    prisma.product.findMany({
      where: { brandId: brand.id },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        sizes: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.category.findMany({
      where: { brandId: brand.id },
      orderBy: { name: 'asc' },
    }),
    params.edit
      ? prisma.product.findFirst({
          where: { id: params.edit, brandId: brand.id },
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            sizes: { orderBy: { sortOrder: 'asc' } },
          },
        })
      : null,
  ]);

  // ProductImage rows are the main image list.
  // Older products without image rows use imageUrl as a fallback.
  const currentImages = editing
    ? (
        editing.images.length
          ? editing.images.map((image) => image.url)
          : editing.imageUrl
            ? [editing.imageUrl]
            : []
      ).slice(0, 5)
    : [];

  const imageSlots = Array.from(
    { length: 5 },
    (_, index) => currentImages[index] || ''
  );

  // পুরোনো দাম এবং Discount Percentage নির্ণয়
  const editingHasDiscount =
    !!editing?.compareAtPrice &&
    editing.compareAtPrice > editing.price;

  const editingRegularPrice = editing
    ? editingHasDiscount
      ? editing.compareAtPrice!
      : editing.price
    : '';

  const editingDiscountPercent =
    editing && editingHasDiscount
      ? Math.round(
          ((editing.compareAtPrice! - editing.price) /
            editing.compareAtPrice!) *
            100
        )
      : 0;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link href="/admin" className={styles.back}>
            ← Dashboard / ড্যাশবোর্ড
          </Link>
          <p className={styles.eyebrow}>STYLETECH BD · CATALOGUE</p>
          <h1>
            প্রোডাক্ট ম্যানেজমেন্ট <span>/ Products</span>
          </h1>
          <p className={styles.sub}>
            আপনার পণ্য যোগ করুন, তথ্য পরিবর্তন করুন এবং স্টক নিয়ন্ত্রণ করুন।
          </p>
        </div>

        <div className={styles.count}>
          <strong>{products.length}</strong>
          <span>মোট প্রোডাক্ট / Total</span>
        </div>
      </header>

      {params.saved && (
        <div className={styles.success}>
          ✓ প্রোডাক্টের তথ্য সংরক্ষণ হয়েছে। Product saved successfully.
        </div>
      )}

      {params.deleted && (
        <div className={styles.success}>
          ✓ প্রোডাক্ট মুছে ফেলা হয়েছে। Product deleted.
        </div>
      )}

      {params.archived && (
        <div className={styles.success}>
          ✓ এই প্রোডাক্টটি আগের অর্ডারে ব্যবহৃত হয়েছে, তাই এটি Hidden করা হয়েছে।
        </div>
      )}

      {params.error === 'images' && (
        <div className={styles.error}>
          প্রতিটি Product-এর ঠিক ৫টি ছবি থাকতে হবে। খালি ছবির ঘর পূরণ করুন।
        </div>
      )}

      {params.error === 'upload' && (
        <div className={styles.error}>
          ছবি Upload হয়নি। JPG, PNG অথবা WEBP ব্যবহার করুন। প্রতিটি ছবি সর্বোচ্চ ৫ MB হতে পারবে।
        </div>
      )}

      {params.error === 'sizes' && (
        <div className={styles.error}>
          সর্বোচ্চ ৫০টি Size দিতে পারবেন। প্রতিটি Size সর্বোচ্চ ৫০ অক্ষরের হতে পারবে।
        </div>
      )}

      {params.error === 'category' && (
        <div className={styles.error}>
          নির্বাচিত Category সঠিক নয়। আবার Category নির্বাচন করুন।
        </div>
      )}

      {params.error === 'missing' && (
        <div className={styles.error}>
          Product পাওয়া যায়নি। আবার চেষ্টা করুন।
        </div>
      )}

      {params.error === 'save' && (
        <div className={styles.error}>
          Product Save করা যায়নি। তথ্য ও ছবি পরীক্ষা করে আবার চেষ্টা করুন।
        </div>
      )}

      {params.error === 'invalid' && (
        <div className={styles.error}>
          নাম, সঠিক Regular Price, Discount Percentage এবং Stock পরীক্ষা করুন।
          Discount ০ থেকে ৯৯-এর মধ্যে হতে হবে।
        </div>
      )}

      {params.error && ![
        'images',
        'upload',
        'sizes',
        'category',
        'missing',
        'save',
        'invalid',
      ].includes(params.error) && (
        <div className={styles.error}>
          একটি সমস্যা হয়েছে। তথ্যগুলো পরীক্ষা করে আবার চেষ্টা করুন।
        </div>
      )}

      <section className={styles.formCard}>
        <div className={styles.cardHead}>
          <div>
            <p className={styles.eyebrow}>PRODUCT DETAILS</p>
            <h2>
              {editing
                ? 'প্রোডাক্ট সম্পাদনা / Edit Product'
                : 'নতুন প্রোডাক্ট যোগ করুন / Add Product'}
            </h2>
          </div>

          {editing && (
            <Link href="/admin/product" className={styles.cancel}>
              বাতিল / Cancel
            </Link>
          )}
        </div>

        <form action={saveProduct} className={styles.form}>
          <input type="hidden" name="id" value={editing?.id || ''} />

          <label>
            প্রোডাক্টের নাম / Product Name *
            <input
              name="name"
              required
              defaultValue={editing?.name || ''}
              placeholder="যেমন: Nike Zoom Pegasus"
            />
          </label>

          <div className={styles.twoCol}>
            <label>
              আসল মূল্য / Regular Price (৳) *
              <input
                name="regularPrice"
                type="number"
                min="1"
                step="1"
                required
                defaultValue={editingRegularPrice}
                placeholder="2550"
              />
              <small>Discount দেওয়ার আগের আসল মূল্য লিখুন।</small>
            </label>

            <label>
              Discount Percentage (%)
              <input
                name="discountPercent"
                type="number"
                min="0"
                max="99"
                step="1"
                defaultValue={editingDiscountPercent}
                placeholder="20"
              />
              <small>Discount না থাকলে 0 লিখুন। সর্বোচ্চ 99%।</small>
            </label>
          </div>

          <div
            style={{
              padding: 14,
              border: '1px solid #d8c49a',
              borderRadius: 10,
              background: '#fffaf0',
              color: '#332719',
            }}
          >
            <strong>উদাহরণ:</strong>
            <p style={{ margin: '6px 0 0', fontSize: 14 }}>
              Regular Price ৳2,550 এবং Discount 20% হলে Offer Price হবে ৳2,040।
            </p>
            <small>
              ওয়েবসাইট নিজে Discount হিসাব করবে।
            </small>
          </div>

          <div className={styles.twoCol}>
            <label>
              স্টক / Stock Quantity *
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                required
                defaultValue={editing?.stock ?? 0}
                placeholder="10"
              />
            </label>

            <label>
              SKU / Product Code
              <input
                name="sku"
                defaultValue={editing?.sku || ''}
                placeholder="STB-SHOE-001"
              />
            </label>
          </div>

          <label>
            ক্যাটাগরি / Category
            <select
              name="categoryId"
              defaultValue={editing?.categoryId || ''}
            >
              <option value="">ক্যাটাগরি নির্বাচন করুন / No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            সাইজ / Product Sizes
            <input
              name="sizes"
              defaultValue={
                editing?.sizes.map((size) => size.value).join(', ') || ''
              }
              placeholder="যেমন: 39, 40, 41, 42, 43, 44"
            />
            <small>
              প্রতিটি Size কমা দিয়ে আলাদা করুন। যেমন Shoes: 39, 40, 41, 42 অথবা T-Shirt: S, M, L, XL।
              Size প্রয়োজন না হলে ফাঁকা রাখুন।
            </small>
          </label>

          <div>
            <p style={{ fontWeight: 700, marginBottom: 8 }}>
              প্রোডাক্টের ৫টি ছবি / Product Images *
            </p>

            <p className={styles.hint}>
              প্রতিটি ছবির জন্য আলাদা Replace অপশন। নতুন ছবি না দিলে আগের ছবিটি থাকবে।
              নতুন Product-এর ক্ষেত্রে পাঁচটি ছবিই নির্বাচন করতে হবে।
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 16,
                marginTop: 16,
              }}
            >
              {imageSlots.map((imageUrl, index) => (
                <div
                  key={index}
                  style={{
                    border: '1px solid #ddd',
                    borderRadius: 10,
                    padding: 12,
                    minWidth: 0,
                  }}
                >
                  <p style={{ fontWeight: 700, marginBottom: 10 }}>
                    ছবি {index + 1}
                    {index === 0 ? ' / Main Image' : ''}
                  </p>

                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={`Product image ${index + 1}`}
                      style={{
                        width: '100%',
                        height: 150,
                        objectFit: 'contain',
                        background: '#f5f5f5',
                        borderRadius: 8,
                        display: 'block',
                        marginBottom: 12,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        height: 150,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#f5f5f5',
                        borderRadius: 8,
                        marginBottom: 12,
                        color: '#777',
                        fontSize: 13,
                      }}
                    >
                      ছবি নেই / No image
                    </div>
                  )}

                  <label>
                    {imageUrl ? 'ছবি পরিবর্তন / Replace' : 'ছবি নির্বাচন / Add Image'}
                    <input
                      type="file"
                      name={`imageFile_${index}`}
                      accept="image/jpeg,image/png,image/webp"
                      required={!imageUrl}
                      style={{
                        display: 'block',
                        width: '100%',
                        marginTop: 8,
                        fontSize: 12,
                      }}
                    />
                  </label>

                  <small style={{ display: 'block', marginTop: 8, color: '#777' }}>
                    সর্বোচ্চ ৫ MB · JPG, PNG, WEBP
                  </small>
                </div>
              ))}
            </div>
          </div>

          <label>
            ছবির URL / Image URL (ঐচ্ছিক)
            <input
              name="imageUrl"
              type="url"
              defaultValue={editing?.imageUrl || ''}
              placeholder="https://example.com/product.jpg"
            />
            <small>
              সাধারণত এখানে কিছু দেওয়ার প্রয়োজন নেই। পাঁচটি ছবির File Input ব্যবহার করুন।
            </small>
          </label>

          <label>
            বিবরণ / Description
            <textarea
              name="description"
              rows={3}
              defaultValue={editing?.description || ''}
              placeholder="প্রোডাক্ট সম্পর্কে লিখুন..."
            />
          </label>

          <label className={styles.check}>
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={editing?.isActive ?? true}
            />
            ওয়েবসাইটে প্রোডাক্টটি সক্রিয় রাখুন / Active product
          </label>

          <div className={styles.formActions}>
            <button type="submit">
              {editing
                ? 'পরিবর্তন সংরক্ষণ / Save Changes'
                : 'প্রোডাক্ট যোগ করুন / Add Product'}
            </button>
          </div>
        </form>

        <p className={styles.hint}>
          * আবশ্যক তথ্য। প্রতিটি Product-এর ঠিক ৫টি ছবি থাকতে হবে।
        </p>
      </section>

      <section className={styles.listCard}>
        <div className={styles.cardHead}>
          <div>
            <p className={styles.eyebrow}>YOUR INVENTORY</p>
            <h2>সকল প্রোডাক্ট / Product List</h2>
          </div>
          <span className={styles.total}>{products.length} ITEMS</span>
        </div>

        {products.length === 0 ? (
          <div className={styles.empty}>
            <span>◇</span>
            <strong>এখনো কোনো প্রোডাক্ট যোগ করা হয়নি</strong>
            <small>উপরের ফর্ম ব্যবহার করে প্রথম প্রোডাক্ট যোগ করুন।</small>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>প্রোডাক্ট / PRODUCT</th>
                  <th>ক্যাটাগরি</th>
                  <th>সাইজ</th>
                  <th>ছবি</th>
                  <th>মূল্য</th>
                  <th>স্টক</th>
                  <th>স্ট্যাটাস</th>
                  <th>অ্যাকশন</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => {
                  const hasDiscount =
                    !!product.compareAtPrice &&
                    product.compareAtPrice > product.price;

                  const discountPercent = hasDiscount
                    ? Math.round(
                        ((product.compareAtPrice! - product.price) /
                          product.compareAtPrice!) *
                          100
                      )
                    : 0;

                  return (
                    <tr key={product.id}>
                      <td>
                        <strong>{product.name}</strong>
                        <small>{product.sku || 'SKU not set'}</small>
                      </td>
                      <td>{product.category?.name || '—'}</td>
                      <td>
                        {product.sizes.length
                          ? product.sizes.map((size) => size.value).join(', ')
                          : '—'}
                      </td>
                      <td>
                        {product.images.length ||
                          (product.imageUrl ? 1 : 0)}
                      </td>
                      <td>
                        {hasDiscount ? (
                          <div style={{ minWidth: 105 }}>
                            <strong style={{ color: '#16803c' }}>
                              {money(product.price)}
                            </strong>
                            <div
                              style={{
                                color: '#888',
                                textDecoration: 'line-through',
                                fontSize: 12,
                              }}
                            >
                              {money(product.compareAtPrice!)}
                            </div>
                            <span
                              style={{
                                display: 'inline-block',
                                marginTop: 4,
                                padding: '2px 6px',
                                borderRadius: 4,
                                background: '#fce8e8',
                                color: '#c62828',
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              {discountPercent}% OFF
                            </span>
                          </div>
                        ) : (
                          money(product.price)
                        )}
                      </td>
                      <td>
                        <span
                          className={
                            product.stock <= 5 ? styles.low : styles.stock
                          }
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            product.isActive ? styles.active : styles.inactive
                          }
                        >
                          {product.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td>
                        <div className={styles.actions}>
                          <Link href={`/admin/product?edit=${product.id}`}>
                            Edit
                          </Link>
                          <form action={deleteProduct}>
                            <input
                              type="hidden"
                              name="id"
                              value={product.id}
                            />
                            <button type="submit">Delete</button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
