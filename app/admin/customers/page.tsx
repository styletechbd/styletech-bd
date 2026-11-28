
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

type CustomersPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function CustomersPage({
  searchParams,
}: CustomersPageProps) {
  await requireAdmin();

  const params = await searchParams;
  const search = (params.q || '').trim();

  const customers = await prisma.customer.findMany({
    where: {
      brand: { slug: 'styletech-bd' },
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search } },
              { email: { contains: search, mode: 'insensitive' } },
              { district: { contains: search, mode: 'insensitive' } },
              { area: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { orders: true },
      },
    },
  });

  const totalOrders = customers.reduce(
    (total, customer) => total + customer._count.orders,
    0
  );

  return (
    <main style={{
      minHeight: '100vh',
      background: '#090909',
      color: '#f5f0e6',
      padding: '35px 5%',
    }}>
      <div style={{ maxWidth: 1200, margin: 'auto' }}>
        <Link href="/admin" style={{
          color: '#c9a45d',
          textDecoration: 'none',
        }}>
          ← Back to Dashboard
        </Link>

        <h1 style={{
          color: '#c9a45d',
          marginTop: 30,
        }}>
          Customer Management
        </h1>

        <p style={{ color: '#999' }}>
          আপনার স্টোরের সকল কাস্টমারের তথ্য এখানে দেখা যাবে।
        </p>

        <div style={{
          display: 'flex',
          gap: 15,
          flexWrap: 'wrap',
          margin: '30px 0',
        }}>
          <div style={cardStyle}>
            <small>Total Customers</small>
            <h2>{customers.length}</h2>
          </div>

          <div style={cardStyle}>
            <small>Total Orders (Listed Customers)</small>
            <h2>{totalOrders}</h2>
          </div>
        </div>

        <form
          action="/admin/customers"
          method="GET"
          style={{
            display: 'flex',
            gap: 10,
            marginBottom: 25,
            flexWrap: 'wrap',
          }}
        >
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="নাম, ফোন, ইমেইল বা জেলা দিয়ে খুঁজুন..."
            style={{
              flex: 1,
              minWidth: 220,
              padding: 13,
              background: '#171717',
              color: '#fff',
              border: '1px solid #403522',
              borderRadius: 8,
              outline: 'none',
            }}
          />

          <button type="submit" style={{
            padding: '12px 24px',
            background: '#c9a45d',
            color: '#090909',
            border: 'none',
            borderRadius: 8,
            fontWeight: 700,
            cursor: 'pointer',
          }}>
            Search
          </button>

          {search && (
            <Link href="/admin/customers" style={{
              padding: '12px 18px',
              color: '#c9a45d',
              border: '1px solid #403522',
              borderRadius: 8,
              textDecoration: 'none',
            }}>
              Clear
            </Link>
          )}
        </form>

        <div style={{
          overflowX: 'auto',
          border: '1px solid #403522',
          borderRadius: 9,
        }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            minWidth: 950,
          }}>
            <thead>
              <tr style={{ background: '#171717' }}>
                {[
                  'CUSTOMER',
                  'PHONE',
                  'EMAIL',
                  'DISTRICT',
                  'AREA',
                  'TOTAL ORDERS',
                  'JOINED',
                ].map((heading) => (
                  <th key={heading} style={thStyle}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td style={tdStyle}>
                    <Link
                      href={`/admin/customers/${customer.id}`}
                      style={{
                        color: '#c9a45d',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      {customer.name}
                    </Link>
                  </td>

                  <td style={tdStyle}>
                    <Link
                      href={`/admin/customers/${customer.id}`}
                      style={{
                        color: '#f5f0e6',
                        textDecoration: 'none',
                      }}
                    >
                      {customer.phone}
                    </Link>
                  </td>

                  <td style={tdStyle}>
                    {customer.email || '—'}
                  </td>

                  <td style={tdStyle}>
                    {customer.district || '—'}
                  </td>

                  <td style={tdStyle}>
                    {customer.area || '—'}
                  </td>

                  <td style={tdStyle}>
                    <span style={{ color: '#c9a45d', fontWeight: 700 }}>
                      {customer._count.orders}
                    </span>
                  </td>

                  <td style={tdStyle}>
                    {new Intl.DateTimeFormat('en-GB').format(
                      customer.createdAt
                    )}
                  </td>
                </tr>
              ))}

              {customers.length === 0 && (
                <tr>
                  <td colSpan={7} style={{
                    padding: 35,
                    textAlign: 'center',
                    color: '#999',
                  }}>
                    {search
                      ? 'আপনার অনুসন্ধানের সঙ্গে মিলে এমন কাস্টমার পাওয়া যায়নি।'
                      : 'এখনো কোনো কাস্টমার নেই।'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p style={{
          color: '#777',
          fontSize: 12,
          marginTop: 15,
        }}>
          Showing {customers.length} customer(s)
        </p>
      </div>
    </main>
  );
}

const cardStyle = {
  background: '#171717',
  border: '1px solid #403522',
  borderRadius: 8,
  padding: 22,
  minWidth: 150,
  flex: 1,
};

const thStyle = {
  padding: 16,
  textAlign: 'left' as const,
  color: '#c9a45d',
  fontSize: 12,
  whiteSpace: 'nowrap' as const,
};

const tdStyle = {
  padding: 16,
  borderTop: '1px solid #30291d',
  fontSize: 13,
};
