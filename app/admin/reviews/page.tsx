
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import {
  deleteReview,
  toggleReviewFeatured,
  toggleReviewPublished,
} from './actions';

export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<{
    saved?: string;
    updated?: string;
    deleted?: string;
    error?: string;
  }>;
};

export default async function ReviewsAdminPage({ searchParams }: Props) {
  await requireAdmin();

  const params = await searchParams;

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  const reviews = brand
    ? await prisma.review.findMany({
        where: { brandId: brand.id },
        include: {
          product: {
            select: { name: true },
          },
        },
        orderBy: [
          { sortOrder: 'asc' },
          { createdAt: 'desc' },
        ],
      })
    : [];

  const total = reviews.length;
  const published = reviews.filter((r) => r.isPublished).length;
  const pending = total - published;
  const featured = reviews.filter((r) => r.isFeatured).length;

  const errorMessages: Record<string, string> = {
    invalid: 'তথ্যগুলো সঠিকভাবে পূরণ করো।',
    image: 'Customer image URL সঠিক নয়।',
    product: 'নির্বাচিত Product পাওয়া যায়নি।',
    missing: 'Review পাওয়া যায়নি।',
  };

  return (
    <main className="min-h-screen bg-[#071d25] px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <header className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-teal-400">
              StyleTech BD / Admin
            </p>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Customer Reviews
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Manage customer feedback and testimonials.
            </p>
          </div>

          <Link
            href="/admin/reviews/new"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal-400 px-6 py-3 font-bold text-[#06252b] shadow-lg shadow-teal-950/30 transition hover:bg-teal-300"
          >
            <span className="text-xl">+</span>
            Add New Review
          </Link>
        </header>

        {/* Notifications */}
        {params.saved && (
          <Notice>Review successfully saved.</Notice>
        )}

        {params.updated && (
          <Notice>Review successfully updated.</Notice>
        )}

        {params.deleted && (
          <Notice>Review successfully deleted.</Notice>
        )}

        {params.error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {errorMessages[params.error] || 'Something went wrong.'}
          </div>
        )}

        {/* Statistics */}
        <section className="mb-9 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Total Reviews"
            value={total}
            icon="💬"
          />

          <StatCard
            label="Published"
            value={published}
            icon="✓"
          />

          <StatCard
            label="Pending"
            value={pending}
            icon="◷"
          />

          <StatCard
            label="Featured"
            value={featured}
            icon="★"
          />
        </section>

        {/* Reviews */}
        <section>
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-bold">
                All Customer Reviews
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Review and manage customer testimonials.
              </p>
            </div>

            <p className="text-sm text-teal-300">
              {total} Total Reviews
            </p>
          </div>

          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-teal-900/60 bg-[#0b2832] px-6 py-20 text-center shadow-xl">
              <div className="mb-5 text-5xl">💬</div>

              <h3 className="text-xl font-bold">
                No Reviews Yet
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Add your first customer review to get started.
              </p>

              <Link
                href="/admin/reviews/new"
                className="mt-6 inline-flex rounded-xl bg-teal-400 px-6 py-3 font-bold text-[#06252b] transition hover:bg-teal-300"
              >
                Add First Review
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="overflow-hidden rounded-2xl border border-teal-900/60 bg-[#0b2832] shadow-lg transition duration-200 hover:border-teal-700"
                >
                  <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-[190px_minmax(0,1fr)_190px] lg:gap-7">

                    {/* Customer Information */}
                    <div className="flex items-start gap-4 lg:flex-col">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-teal-700/50 bg-teal-500/10 text-2xl font-bold text-teal-300">
                        {review.customerName.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words text-base font-bold text-white">
                          {review.customerName}
                        </h3>

                        {review.customerLocation && (
                          <p className="mt-2 break-words text-xs leading-5 text-slate-400">
                            📍 {review.customerLocation}
                          </p>
                        )}

                        <p className="mt-2 text-xs text-slate-500">
                          {new Intl.DateTimeFormat('en-BD', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          }).format(review.createdAt)}
                        </p>

                        {review.product && (
                          <p className="mt-2 break-words text-xs text-teal-300">
                            Product: {review.product.name}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Review Details */}
                    <div className="min-w-0 border-t border-teal-900/50 pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                      <div className="mb-3 flex flex-wrap items-center gap-3">
                        <span className="text-lg tracking-wider text-amber-400">
                          {'★'.repeat(review.rating)}
                          <span className="text-slate-700">
                            {'★'.repeat(5 - review.rating)}
                          </span>
                        </span>

                        <span className="text-xs text-slate-400">
                          {review.rating}/5 Rating
                        </span>
                      </div>

                      {review.title && (
                        <h4 className="mb-3 break-words text-lg font-bold text-teal-200">
                          {review.title}
                        </h4>
                      )}

                      <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                        {review.comment}
                      </p>

                      <div className="mt-5 flex flex-wrap gap-2">
                        <span className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                          review.isPublished
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-orange-500/10 text-orange-300'
                        }`}>
                          {review.isPublished ? '✓ Published' : '◷ Pending'}
                        </span>

                        {review.isFeatured && (
                          <span className="rounded-lg bg-teal-500/10 px-3 py-1.5 text-xs font-bold text-teal-300">
                            ★ Featured
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col gap-2 border-t border-teal-900/50 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Manage Review
                      </p>

                      <Link
                        href={`/admin/reviews/${review.id}/edit`}
                        className="flex min-h-10 items-center justify-center rounded-lg border border-teal-700 bg-teal-900/20 px-4 py-2 text-sm font-semibold text-teal-200 transition hover:bg-teal-800/50"
                      >
                        ✎ Edit Review
                      </Link>

                      <form action={toggleReviewPublished}>
                        <input type="hidden" name="id" value={review.id} />
                        <button
                          type="submit"
                          className="min-h-10 w-full rounded-lg border border-slate-600 bg-slate-800/30 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
                        >
                          {review.isPublished ? 'Unpublish' : '✓ Publish'}
                        </button>
                      </form>

                      <form action={toggleReviewFeatured}>
                        <input type="hidden" name="id" value={review.id} />
                        <button
                          type="submit"
                          className="min-h-10 w-full rounded-lg border border-teal-700/60 bg-teal-900/20 px-4 py-2 text-sm font-semibold text-teal-300 transition hover:bg-teal-800/50"
                        >
                          {review.isFeatured ? '★ Unfeature' : '★ Feature'}
                        </button>
                      </form>

                      <form action={deleteReview}>
                        <input type="hidden" name="id" value={review.id} />
                        <button
                          type="submit"
                          className="min-h-10 w-full rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/15"
                        >
                          Delete Review
                        </button>
                      </form>
                    </div>

                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <div className="mt-8 border-t border-teal-900/50 pt-5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-sm font-semibold text-teal-300 transition hover:text-teal-200"
          >
            ← Back to Dashboard
          </Link>
        </div>

      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-teal-900/60 bg-[#0b2832] p-5 shadow-lg transition hover:border-teal-700">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-400 sm:text-sm">
          {label}
        </p>

        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/10 text-lg text-teal-300">
          {icon}
        </span>
      </div>

      <p className="mt-4 text-3xl font-extrabold tracking-tight text-teal-300">
        {value}
      </p>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-6 rounded-xl border border-teal-500/30 bg-teal-500/10 p-4 text-sm font-medium text-teal-300">
      ✓ {children}
    </div>
  );
}
