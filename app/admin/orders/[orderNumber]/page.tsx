
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { updateOrderStatus } from '../actions';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{
    orderNumber: string;
  }>;
};

const money = (value: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(value)}`;

const statuses = [
  { value: 'PENDING', label: 'Pending - নতুন অর্ডার' },
  { value: 'CONFIRMED', label: 'Confirmed - নিশ্চিত' },
  { value: 'PROCESSING', label: 'Processing - প্রস্তুত হচ্ছে' },
  { value: 'SHIPPED', label: 'Shipped - কুরিয়ারে পাঠানো হয়েছে' },
  { value: 'DELIVERED', label: 'Delivered - ডেলিভারি সম্পন্ন' },
  { value: 'CANCELLED', label: 'Cancelled - বাতিল' },
];

export default async function OrderDetailsPage({ params }: PageProps) {
  // Verify Admin before showing order details.
  await requireAdmin();

  const { orderNumber } = await params;

  const order = await prisma.order.findFirst({
    where: {
      orderNumber,
      brand: { slug: 'styletech-bd' },
    },
    include: {
      customer: true,
      items: true,
    },
  });

  if (!order) {
    notFound();
  }

  return (
    <main style={{
      minHeight: '100vh',
      background: '#090909',
      color: '#f5f0e6',
      padding: '35px 5%',
    }}>
      <div style={{ maxWidth: 1100, margin: 'auto' }}>
        <Link href="/admin/orders" style={{
          color: '#c9a45d',
          textDecoration: 'none',
        }}>
          ← Back to Orders
        </Link>

        <h1 style={{
          color: '#c9a45d',
          marginTop: 30,
        }}>
          Order Details
        </h1>

        <p style={{ color: '#999' }}>
          Order ID: #{order.orderNumber}
        </p>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>Customer Information</h2>

          <p><strong>Name:</strong> {order.customer.name}</p>
          <p><strong>Phone:</strong> {order.customer.phone}</p>

          <p>
            <strong>Order Date:</strong>{' '}
            {new Intl.DateTimeFormat('en-GB', {
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(order.createdAt)}
          </p>

          <p><strong>Order Status:</strong> {order.status}</p>
          <p><strong>Payment Method:</strong> {order.paymentMethod}</p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>Update Order Status</h2>

          <form action={updateOrderStatus}>
            <input
              type="hidden"
              name="orderNumber"
              value={order.orderNumber}
            />

            <label
              htmlFor="status"
              style={{
                display: 'block',
                marginBottom: 10,
                color: '#c9a45d',
              }}
            >
              Select New Status
            </label>

            <select
              id="status"
              name="status"
              defaultValue={order.status}
              required
              style={{
                width: '100%',
                maxWidth: 450,
                padding: 14,
                background: '#090909',
                color: '#f5f0e6',
                border: '1px solid #80683b',
                borderRadius: 6,
                fontSize: 14,
              }}
            >
              {statuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>

            <div>
              <button
                type="submit"
                style={{
                  marginTop: 18,
                  padding: '13px 25px',
                  background: '#c9a45d',
                  color: '#090909',
                  border: 'none',
                  borderRadius: 6,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Update Order Status
              </button>
            </div>
          </form>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>Ordered Products</h2>

          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: 650,
            }}>
              <thead>
                <tr>
                  {['PRODUCT', 'SIZE', 'PRICE', 'QUANTITY', 'TOTAL'].map((heading) => (
                    <th key={heading} style={thStyle}>{heading}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td style={tdStyle}>{item.productName}</td>
                    <td style={tdStyle}>{item.size ?? '—'}</td>
                    <td style={tdStyle}>{money(item.unitPrice)}</td>
                    <td style={tdStyle}>{item.quantity}</td>
                    <td style={tdStyle}>{money(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>Payment Summary</h2>

          <p>Subtotal: {money(order.subtotal)}</p>
          <p>Delivery Charge: {money(order.deliveryCharge)}</p>
          <p>Discount: {money(order.discount)}</p>

          <h2 style={{ color: '#c9a45d', marginTop: 20 }}>
            Grand Total: {money(order.total)}
          </h2>
        </section>

        <Link href="/admin/orders" style={{
          display: 'inline-block',
          marginTop: 25,
          color: '#c9a45d',
          textDecoration: 'none',
        }}>
          ← All Orders
        </Link>
      </div>
    </main>
  );
}

const sectionStyle = {
  background: '#171717',
  border: '1px solid #403522',
  borderRadius: 9,
  padding: 24,
  marginTop: 25,
};

const headingStyle = {
  color: '#c9a45d',
  marginTop: 0,
  marginBottom: 20,
};

const thStyle = {
  padding: 14,
  textAlign: 'left' as const,
  color: '#c9a45d',
  fontSize: 12,
  whiteSpace: 'nowrap' as const,
};

const tdStyle = {
  padding: 14,
  borderTop: '1px solid #30291d',
  fontSize: 13,
};
