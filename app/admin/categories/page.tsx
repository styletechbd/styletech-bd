
import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import styles from './categories.module.css';
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from './actions';

export const dynamic = 'force-dynamic';

type PageProps = {
  searchParams?: Promise<{
    error?: string;
    saved?: string;
    updated?: string;
    deleted?: string;
  }>;
};

async function getDefaultBrand() {
  return prisma.brand.upsert({
    where: { slug: 'styletech-bd' },
    update: {},
    create: { name: 'StyleTech BD', slug: 'styletech-bd' },
  });
}

export default async function CategoriesPage({ searchParams }: PageProps) {
  await requireAdmin();

  const params = await searchParams;
  const brand = await getDefaultBrand();

  const categories = await prisma.category.findMany({
    where: { brandId: brand.id },
    include: {
      _count: {
        select: { products: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  let message = '';
  let messageType = 'success';

  if (params?.error === 'has-products') {
    message = 'এই Category-তে Product আছে। আগে Product অন্য Category-তে সরান, তারপর Delete করুন।';
    messageType = 'error';
  } else if (params?.error === 'empty') {
    message = 'Category name দিতে হবে।';
    messageType = 'error';
  } else if (params?.error === 'invalid' || params?.error === 'missing') {
    message = 'তথ্য সঠিক নয়। আবার চেষ্টা করুন।';
    messageType = 'error';
  } else if (params?.saved === '1') {
    message = 'নতুন Category সফলভাবে যোগ হয়েছে।';
  } else if (params?.updated === '1') {
    message = 'Category সফলভাবে আপডেট হয়েছে।';
  } else if (params?.deleted === '1') {
    message = 'Category সফলভাবে Delete হয়েছে।';
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>STYLETECH BD / ADMIN</p>
          <h1>Category Management</h1>
          <p className={styles.subtitle}>
            Create and manage your product categories.
          </p>
        </div>

        <Link href="/admin/product" className={styles.backLink}>
          Back to Products
        </Link>
      </header>

      {message && (
        <div
          role={messageType === 'error' ? 'alert' : 'status'}
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            borderRadius: '8px',
            background: messageType === 'error' ? '#fee2e2' : '#dcfce7',
            color: messageType === 'error' ? '#991b1b' : '#166534',
            border: `1px solid ${messageType === 'error' ? '#fecaca' : '#bbf7d0'}`,
          }}
        >
          {message}
        </div>
      )}

      <section className={styles.panel}>
        <h2>Add New Category</h2>

        <form action={createCategory} className={styles.addForm}>
          <input
            name="name"
            type="text"
            placeholder="Enter category name"
            required
            maxLength={80}
          />
          <button type="submit">+ Add Category</button>
        </form>
      </section>

      <section className={styles.panel}>
        <div className={styles.listHeader}>
          <h2>All Categories</h2>
          <span>{categories.length} Categories</span>
        </div>

        {categories.length === 0 ? (
          <p className={styles.empty}>
            No categories yet. Add your first category above.
          </p>
        ) : (
          <div className={styles.categoryList}>
            {categories.map((category) => (
              <div className={styles.categoryItem} key={category.id}>
                <form action={updateCategory} className={styles.editForm}>
                  <input type="hidden" name="id" value={category.id} />
                  <input
                    name="name"
                    defaultValue={category.name}
                    required
                    maxLength={80}
                    aria-label="Category name"
                  />
                  <span className={styles.count}>
                    {category._count.products} Products
                  </span>
                  <button type="submit" className={styles.editButton}>
                    Save
                  </button>
                </form>

                <form action={deleteCategory}>
                  <input type="hidden" name="id" value={category.id} />
                  <button
                    type="submit"
                    className={styles.deleteButton}
                  >
                    Delete
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
