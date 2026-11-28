
import CustomerEditForm from '../customer-edit-form';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ id: string }>;
};

const money = (value: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(value)}`;

const dateFormat = (value: Date) =>
  new Intl.DateTimeFormat('en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(value);

const statusLabel: Record<string, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  RETURNED: 'Returned',
};

export default async function CustomerDetailsPage({
  params,
}: PageProps) {
  await requireAdmin();

  const { id } = await params;

  const customer = await prisma.customer.findFirst({
    where: {
      id,
      brand: { slug: 'styletech-bd' },
    },
    include: {
      orders: {
        where: {
          brand: { slug: 'styletech-bd' },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
        },
      },
    },
  });

  if (!customer) notFound();

  const totalOrders = customer.orders.length;

  const totalSpent = customer.orders
    .filter(
      (order) =>
        !['CANCELLED', 'RETURNED'].includes(order.status)
    )
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <main style={{ padding: 24, color: '#f8fafc' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <Link
          href="/admin/customers"
          style={{
            color: '#93c5fd',
            textDecoration: 'none',
          }}
        >
          ← Back to Customers
        </Link>

        <h1 style={{ fontSize: 28, marginTop: 24 }}>
          Customer Details
        </h1>

        {/* Customer Information */}
        <section
          style={{
            marginTop: 20,
            padding: 24,
            border: '1px solid #334155',
            borderRadius: 12,
            background: '#111827',
          }}
        >
          <h2 style={{ fontSize: 22, marginTop: 0 }}>
            {customer.name}
          </h2>

          <p>Phone: {customer.phone}</p>
          <p>Email: {customer.email || 'Not provided'}</p>
          <p>District: {customer.district || 'Not provided'}</p>
          <p>Area: {customer.area || 'Not provided'}</p>
          <p>Address: {customer.address || 'Not provided'}</p>
          <p>
            Customer Since: {dateFormat(customer.createdAt)}
          </p>
        </section>

        {/* Edit Customer Form */}
        <CustomerEditForm
          customer={{
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
            district: customer.district,
            area: customer.area,
            address: customer.address,
          }}
        />

        {/* Customer Summary */}
        <section
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            marginTop: 20,
          }}
        >
          <div
            style={{
              padding: 20,
              background: '#111827',
              borderRadius: 12,
              minWidth: 180,
            }}
          >
            <p style={{ color: '#94a3b8' }}>Total Orders</p>
            <strong style={{ fontSize: 26 }}>
              {totalOrders}
            </strong>
          </div>

          <div
            style={{
              padding: 20,
              background: '#111827',
              borderRadius: 12,
              minWidth: 180,
            }}
          >
            <p style={{ color: '#94a3b8' }}>Total Spent</p>
            <strong style={{ fontSize: 26 }}>
              {money(totalSpent)}
            </strong>
          </div>
        </section>

        {/* Order History */}
        <h2 style={{ marginTop: 32, fontSize: 22 }}>
          Order History
        </h2>

        {customer.orders.length === 0 ? (
          <p style={{ color: '#94a3b8' }}>
            This customer has no orders yet.
          </p>
        ) : (
          <div style={{ overflowX: 'auto', marginTop: 16 }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                background: '#111827',
                borderRadius: 12,
              }}
            >
              <thead>
                <tr
                  style={{
                    textAlign: 'left',
                    color: '#94a3b8',
                  }}
                >
                  <th style={{ padding: 14 }}>Order Number</th>
                  <th style={{ padding: 14 }}>Date</th>
                  <th style={{ padding: 14 }}>Items</th>
                  <th style={{ padding: 14 }}>Amount</th>
                  <th style={{ padding: 14 }}>Status</th>
                </tr>
              </thead>

              <tbody>
                {customer.orders.map((order) => (
                  <tr
                    key={order.id}
                    style={{ borderTop: '1px solid #334155' }}
                  >
                    <td style={{ padding: 14 }}>
                      <Link
                        href={`/admin/orders/${order.orderNumber}`}
                        style={{ color: '#93c5fd' }}
                      >
                        {order.orderNumber}
                      </Link>
                    </td>

                    <td style={{ padding: 14 }}>
                      {dateFormat(order.createdAt)}
                    </td>

                    <td style={{ padding: 14 }}>
                      {order.items.length}
                    </td>

                    <td style={{ padding: 14 }}>
                      {money(order.total)}
                    </td>

                    <td style={{ padding: 14 }}>
                      {statusLabel[order.status] || order.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
