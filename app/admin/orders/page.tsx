
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

const money = (value: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(value)}`;

export default async function OrdersPage() {
  // Verify Admin before loading customer orders.
  await requireAdmin();

  const orders = await prisma.order.findMany({
    where: {
      brand: { slug: 'styletech-bd' },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      customer: true,
      items: true,
    },
  });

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
          Order Management
        </h1>

        <p style={{ color: '#999' }}>
          আপনার স্টোরের সকল অর্ডার এখানে দেখা যাবে।
        </p>

        <div style={{
          display: 'flex',
          gap: 15,
          flexWrap: 'wrap',
          margin: '30px 0',
        }}>
          <div style={cardStyle}>
            <small>Total Orders</small>
            <h2>{orders.length}</h2>
          </div>

          <div style={cardStyle}>
            <small>Pending Orders</small>
            <h2>{orders.filter((o) => o.status === 'PENDING').length}</h2>
          </div>

          <div style={cardStyle}>
            <small>Completed Orders</small>
            <h2>{orders.filter((o) => o.status === 'DELIVERED').length}</h2>
          </div>
        </div>

        <div style={{
          overflowX: 'auto',
          border: '1px solid #403522',
          borderRadius: 9,
        }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            minWidth: 750,
          }}>
            <thead>
              <tr style={{ background: '#171717' }}>
                {['ORDER ID', 'CUSTOMER', 'PHONE', 'DATE', 'AMOUNT', 'STATUS', 'ACTION'].map((heading) => (
                  <th key={heading} style={thStyle}>{heading}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td style={tdStyle}>#{order.orderNumber}</td>
                  <td style={tdStyle}>{order.customer.name}</td>
                  <td style={tdStyle}>{order.customer.phone}</td>
                  <td style={tdStyle}>
                    {new Intl.DateTimeFormat('en-GB').format(order.createdAt)}
                  </td>
                  <td style={tdStyle}>{money(order.total)}</td>
                  <td style={tdStyle}>
                    <span style={{
                      color: order.status === 'PENDING' ? '#e5bd70' : '#8bd49a',
                    }}>
                      {order.status}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <Link
                      href={`/admin/orders/${order.orderNumber}`}
                      style={{
                        color: '#c9a45d',
                        textDecoration: 'none',
                        fontWeight: 700,
                      }}
                    >
                      View Details →
                    </Link>
                  </td>
                </tr>
              ))}

              {orders.length === 0 && (
                <tr>
                  <td colSpan={7} style={{
                    padding: 35,
                    textAlign: 'center',
                    color: '#999',
                  }}>
                    এখনো কোনো অর্ডার নেই।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
