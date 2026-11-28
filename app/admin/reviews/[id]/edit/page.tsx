
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { saveReview } from '../../actions';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditReviewPage({ params }: Props) {
  await requireAdmin();

  const { id } = await params;

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) notFound();

  const [review, products] = await Promise.all([
    prisma.review.findFirst({
      where: {
        id,
        brandId: brand.id,
      },
    }),
    prisma.product.findMany({
      where: { brandId: brand.id },
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  if (!review) notFound();

  return (
    <main className="min-h-screen bg-[#071d25] px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-3xl">

        <div className="mb-8">
          <Link
            href="/admin/reviews"
            className="text-sm font-semibold text-teal-300 hover:text-teal-200"
          >
            ← Back to Reviews
          </Link>

          <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-teal-400">
            StyleTech BD Admin
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Edit Customer Review
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Update customer feedback and testimonial details.
          </p>
        </div>

        <form
          action={saveReview}
          className="space-y-6 rounded-2xl border border-teal-900/60 bg-[#0b2832] p-5 shadow-xl sm:p-8"
        >
          <input type="hidden" name="id" value={review.id} />

          <div>
            <label className="mb-2 block text-sm font-semibold text-teal-200">
              Customer Name *
            </label>
            <input
              type="text"
              name="customerName"
              required
              maxLength={120}
              defaultValue={review.customerName}
              className="w-full rounded-xl border border-teal-900 bg-[#071d25] px-4 py-3 text-white outline-none focus:border-teal-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-teal-200">
              Customer Location
            </label>
            <input
              type="text"
              name="customerLocation"
              maxLength={120}
              defaultValue={review.customerLocation || ''}
              placeholder="Example: Dhaka, Bangladesh"
              className="w-full rounded-xl border border-teal-900 bg-[#071d25] px-4 py-3 text-white outline-none focus:border-teal-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-teal-200">
              Rating *
            </label>
            <select
              name="rating"
              defaultValue={String(review.rating)}
              required
              className="w-full rounded-xl border border-teal-900 bg-[#071d25] px-4 py-3 text-white outline-none focus:border-teal-400"
            >
              <option value="5">★★★★★ - 5 Stars</option>
              <option value="4">★★★★☆ - 4 Stars</option>
              <option value="3">★★★☆☆ - 3 Stars</option>
              <option value="2">★★☆☆☆ - 2 Stars</option>
              <option value="1">★☆☆☆☆ - 1 Star</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-teal-200">
              Review Title
            </label>
            <input
              type="text"
              name="title"
              maxLength={200}
              defaultValue={review.title || ''}
              className="w-full rounded-xl border border-teal-900 bg-[#071d25] px-4 py-3 text-white outline-none focus:border-teal-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-teal-200">
              Customer Comment *
            </label>
            <textarea
              name="comment"
              required
              maxLength={5000}
              rows={5}
              defaultValue={review.comment}
              className="w-full resize-y rounded-xl border border-teal-900 bg-[#071d25] px-4 py-3 text-white outline-none focus:border-teal-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-teal-200">
              Related Product
            </label>
            <select
              name="productId"
              defaultValue={review.productId || ''}
              className="w-full rounded-xl border border-teal-900 bg-[#071d25] px-4 py-3 text-white outline-none focus:border-teal-400"
            >
              <option value="">No specific product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-teal-200">
              Customer Image URL
            </label>
            <input
              type="url"
              name="customerImage"
              defaultValue={review.customerImage || ''}
              placeholder="https://example.com/customer.jpg"
              className="w-full rounded-xl border border-teal-900 bg-[#071d25] px-4 py-3 text-white outline-none focus:border-teal-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-teal-200">
              Sort Order
            </label>
            <input
              type="number"
              name="sortOrder"
              min="0"
              max="100000"
              defaultValue={review.sortOrder}
              className="w-full rounded-xl border border-teal-900 bg-[#071d25] px-4 py-3 text-white outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-4 rounded-xl border border-teal-900/60 bg-[#071d25] p-4">
            <label className="flex items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                name="isPublished"
                defaultChecked={review.isPublished}
                className="h-4 w-4 accent-teal-400"
              />
              Publish this review
            </label>

            <label className="flex items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                name="isFeatured"
                defaultChecked={review.isFeatured}
                className="h-4 w-4 accent-teal-400"
              />
              Feature this review
            </label>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-teal-500 px-6 py-3 font-bold text-[#06252b] transition hover:bg-teal-400"
            >
              Update Review
            </button>

            <Link
              href="/admin/reviews"
              className="rounded-xl border border-teal-800 px-6 py-3 text-center font-semibold text-teal-200 transition hover:bg-teal-950"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
