
'use client';

import { useState } from 'react';

type TrackedOrder = {
  orderNumber: string;
  status: string;
  createdAt: string;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  paymentMethod: string;
  customerName: string;
  items: {
    productName: string;
    quantity: number;
    size: string | null;
    unitPrice: number;
    lineTotal: number;
  }[];
  shipment: {
    courier: string;
    trackingCode: string | null;
    consignmentId: string | null;
    status: string;
  } | null;
};

const steps = [
  { key: 'PENDING', label: 'Order Placed', bn: 'অর্ডার গ্রহণ করা হয়েছে' },
  { key: 'CONFIRMED', label: 'Confirmed', bn: 'অর্ডার নিশ্চিত হয়েছে' },
  { key: 'PROCESSING', label: 'Processing', bn: 'পণ্য প্রস্তুত হচ্ছে' },
  { key: 'SHIPPED', label: 'Shipped', bn: 'কুরিয়ারে পাঠানো হয়েছে' },
  { key: 'DELIVERED', label: 'Delivered', bn: 'পণ্য পৌঁছে গেছে' },
];

const statusLabels: Record<string, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const gold = '#D4AF37';

const money = (amount: number) =>
  `৳${amount.toLocaleString('en-BD')}`;

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleTrack(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError('');
    setOrder(null);

    try {
      const response = await fetch('/api/track-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          phone: phone.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Order not found.');
      }

      setOrder(data.order);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  const currentStep = order
    ? steps.findIndex((step) => step.key === order.status)
    : -1;

  const cancelled = order?.status === 'CANCELLED';

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#080808',
        color: '#fff',
        padding: '55px 16px 80px',
      }}
    >
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <p
            style={{
              color: gold,
              letterSpacing: 4,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            STYLETECH BD
          </p>

          <h1 style={{ fontSize: 34, margin: '12px 0' }}>
            Track Your Order
          </h1>

          <p style={{ color: '#aaa', fontSize: 14 }}>
            আপনার অর্ডারের বর্তমান অবস্থা জানতে তথ্য দিন।
          </p>
        </div>

        <section
          style={{
            background: '#141414',
            border: '1px solid #333',
            borderRadius: 14,
            padding: 24,
          }}
        >
          <form onSubmit={handleTrack}>
            <label style={{ display: 'block', marginBottom: 8 }}>
              Order Number
            </label>

            <input
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="যেমন: STB-123456"
              required
              style={inputStyle}
            />

            <label
              style={{
                display: 'block',
                margin: '18px 0 8px',
              }}
            >
              Phone Number
            </label>

            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="আপনার অর্ডারের ফোন নম্বর"
              required
              style={inputStyle}
            />

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                marginTop: 22,
                padding: 15,
                background: gold,
                color: '#080808',
                border: 0,
                borderRadius: 8,
                fontWeight: 800,
                cursor: loading ? 'wait' : 'pointer',
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? 'CHECKING...' : 'TRACK MY ORDER'}
            </button>
          </form>

          {error && (
            <p
              role="alert"
              style={{
                color: '#ff7777',
                marginTop: 18,
                textAlign: 'center',
              }}
            >
              {error}
            </p>
          )}
        </section>

        {order && (
          <section
            style={{
              marginTop: 28,
              background: '#141414',
              border: '1px solid #333',
              borderRadius: 14,
              padding: 24,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <p style={{ color: '#999', fontSize: 12 }}>
                  ORDER NUMBER
                </p>
                <h2 style={{ color: gold, fontSize: 18 }}>
                  {order.orderNumber}
                </h2>
              </div>

              <div>
                <p style={{ color: '#999', fontSize: 12 }}>
                  CURRENT STATUS
                </p>
                <strong
                  style={{
                    color: cancelled ? '#ff7777' : gold,
                  }}
                >
                  {statusLabels[order.status] || order.status}
                </strong>
              </div>
            </div>

            <p style={{ color: '#aaa', marginTop: 12, fontSize: 13 }}>
              Order Date: {new Date(order.createdAt).toLocaleString('en-BD')}
            </p>

            <hr style={dividerStyle} />

            <h3 style={{ color: gold, marginBottom: 22 }}>
              Order Progress
            </h3>

            {cancelled ? (
              <div
                style={{
                  padding: 18,
                  border: '1px solid #773333',
                  borderRadius: 8,
                  color: '#ff7777',
                }}
              >
                This order has been cancelled.
                <p style={{ marginTop: 8, fontSize: 13 }}>
                  এই অর্ডারটি বাতিল করা হয়েছে।
                </p>
              </div>
            ) : (
              <div>
                {steps.map((step, index) => {
                  const completed = currentStep >= index;
                  const active = currentStep === index;

                  return (
                    <div
                      key={step.key}
                      style={{
                        display: 'flex',
                        gap: 15,
                        minHeight: 76,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                        }}
                      >
                        <div
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            background: completed ? gold : '#333',
                            color: '#080808',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 13,
                            fontWeight: 800,
                          }}
                        >
                          {completed ? '✓' : index + 1}
                        </div>

                        {index !== steps.length - 1 && (
                          <div
                            style={{
                              width: 2,
                              flex: 1,
                              minHeight: 35,
                              background: completed ? gold : '#333',
                            }}
                          />
                        )}
                      </div>

                      <div style={{ paddingBottom: 22 }}>
                        <strong
                          style={{
                            color: completed ? gold : '#888',
                          }}
                        >
                          {step.label}
                          {active ? ' (Current)' : ''}
                        </strong>
                        <p
                          style={{
                            color: '#999',
                            fontSize: 13,
                            marginTop: 5,
                          }}
                        >
                          {step.bn}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <hr style={dividerStyle} />

            <h3 style={{ color: gold, marginBottom: 16 }}>
              Order Items
            </h3>

            {order.items.map((item, index) => (
              <div
                key={index}
                style={{
                  padding: '12px 0',
                  borderBottom: '1px solid #292929',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <strong>{item.productName}</strong>
                  <p style={{ color: '#999', fontSize: 13, marginTop: 5 }}>
                    Qty: {item.quantity}
                    {item.size ? ` | Size: ${item.size}` : ''}
                  </p>
                </div>

                <strong>{money(item.lineTotal)}</strong>
              </div>
            ))}

            <div style={{ marginTop: 20 }}>
              <SummaryRow label="Subtotal" value={money(order.subtotal)} />
              <SummaryRow
                label="Delivery Charge"
                value={money(order.deliveryCharge)}
              />
              {order.discount > 0 && (
                <SummaryRow
                  label="Discount"
                  value={`-${money(order.discount)}`}
                />
              )}
              <SummaryRow
                label="Payment Method"
                value={order.paymentMethod}
              />

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: `1px solid ${gold}`,
                  marginTop: 15,
                  paddingTop: 16,
                  fontSize: 19,
                  fontWeight: 800,
                }}
              >
                <span>Total</span>
                <span style={{ color: gold }}>{money(order.total)}</span>
              </div>
            </div>

            {order.shipment && (
              <>
                <hr style={dividerStyle} />
                <h3 style={{ color: gold, marginBottom: 12 }}>
                  Courier Information
                </h3>
                <p style={{ color: '#ccc', fontSize: 14 }}>
                  Courier: {order.shipment.courier}
                </p>
                <p style={{ color: '#ccc', fontSize: 14, marginTop: 8 }}>
                  Tracking Code: {order.shipment.trackingCode || 'Not available'}
                </p>
                <p style={{ color: '#ccc', fontSize: 14, marginTop: 8 }}>
                  Consignment ID: {order.shipment.consignmentId || 'Not available'}
                </p>
                <p style={{ color: '#ccc', fontSize: 14, marginTop: 8 }}>
                  Courier Status: {order.shipment.status}
                </p>
              </>
            )}
          </section>
        )}

        <p
          style={{
            textAlign: 'center',
            color: '#777',
            fontSize: 12,
            marginTop: 35,
          }}
        >
          Thank you for shopping with StyleTech BD.
        </p>
      </div>
    </main>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 12,
        color: '#aaa',
        fontSize: 14,
        marginTop: 12,
      }}
    >
      <span>{label}</span>
      <span style={{ color: '#fff' }}>{value}</span>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: 14,
  background: '#090909',
  border: '1px solid #444',
  borderRadius: 8,
  color: '#fff',
  outline: 'none',
  fontSize: 15,
  boxSizing: 'border-box',
};

const dividerStyle: React.CSSProperties = {
  border: 0,
  borderTop: '1px solid #333',
  margin: '24px 0',
};
