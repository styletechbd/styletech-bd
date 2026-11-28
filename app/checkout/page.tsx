
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BANGLADESH_DISTRICTS } from '@/lib/bangladesh-districts';

type CartItem = {
  productId: string;
  productSlug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
  size: string | null;
  quantity: number;
  stock: number;
};

type ProductPrice = {
  id: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '14px',
  background: '#111',
  border: '1px solid #333',
  color: '#fff',
  borderRadius: '6px',
  fontSize: '14px',
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: '8px',
  color: '#d4af67',
  fontSize: '13px',
  fontWeight: 600,
};

const money = (amount: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(amount)}`;

const trackOrderStyle: React.CSSProperties = {
  color: '#d4af67',
  textDecoration: 'none',
  fontSize: '12px',
  fontWeight: 700,
  letterSpacing: 1,
};

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [priceVerified, setPriceVerified] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [orderTotal, setOrderTotal] = useState(0);

  useEffect(() => {
    async function loadCart() {
      try {
        const saved = localStorage.getItem('styletech-cart');

        if (!saved) {
          setCart([]);
          setPriceVerified(true);
          return;
        }

        const parsed = JSON.parse(saved) as CartItem[];

        if (!Array.isArray(parsed) || parsed.length === 0) {
          setCart([]);
          setPriceVerified(true);
          return;
        }

        const response = await fetch('/api/cart-prices', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            productIds: parsed.map((item) => item.productId),
          }),
        });

        if (!response.ok) {
          throw new Error('পণ্যের বর্তমান দাম যাচাই করা যায়নি।');
        }

        const data = await response.json();
        const products = data.products as ProductPrice[];

        const updatedCart: CartItem[] = [];

        for (const item of parsed) {
          const product = products.find(
            (p) => p.id === item.productId
          );

          if (!product || product.stock <= 0) {
            continue;
          }

          updatedCart.push({
            ...item,
            price: product.price,
            compareAtPrice: product.compareAtPrice,
            stock: product.stock,
            quantity: Math.min(item.quantity, product.stock),
          });
        }

        setCart(updatedCart);
        localStorage.setItem(
          'styletech-cart',
          JSON.stringify(updatedCart)
        );

        setPriceVerified(true);
      } catch (err) {
        console.error('Checkout cart sync error:', err);
        setError(
          'পণ্যের বর্তমান দাম যাচাই করা যায়নি। পেজটি আবার Reload করুন।'
        );
        setPriceVerified(false);
      } finally {
        setLoaded(true);
      }
    }

    loadCart();
  }, []);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const originalSubtotal = cart.reduce((sum, item) => {
    const originalPrice =
      item.compareAtPrice !== null &&
      item.compareAtPrice > item.price
        ? item.compareAtPrice
        : item.price;

    return sum + originalPrice * item.quantity;
  }, 0);

  const totalSavings = originalSubtotal - subtotal;

  // জেলা অনুযায়ী Delivery Charge
  const deliveryCharge =
    district === 'Dhaka' ? 70 : district ? 120 : 0;

  const total = subtotal + deliveryCharge;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!priceVerified) {
      setError(
        'পণ্যের বর্তমান দাম যাচাই হয়নি। পেজটি Reload করে আবার চেষ্টা করুন।'
      );
      return;
    }

    if (!cart.length) {
      setError('আপনার Cart-এ কোনো পণ্য নেই।');
      return;
    }

    if (!district) {
      setError('অনুগ্রহ করে আপনার জেলা নির্বাচন করুন।');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          phone,
          district,
          area,
          address,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            size: item.size,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'অর্ডার করা যায়নি।');
      }

      localStorage.removeItem('styletech-cart');
      window.dispatchEvent(new Event('styletech-cart-updated'));

      setCart([]);
      setOrderNumber(data.orderNumber);
      setOrderTotal(data.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'সমস্যা হয়েছে। আবার চেষ্টা করুন।'
      );
    } finally {
      setLoading(false);
    }
  }

  if (!loaded) {
    return (
      <main style={{
        background: '#080808',
        color: '#fff',
        minHeight: '100vh',
        padding: 40,
      }}>
        Loading...
      </main>
    );
  }

  if (orderNumber) {
    return (
      <main style={{
        background: '#080808',
        color: '#fff',
        minHeight: '100vh',
        padding: '70px 20px',
        textAlign: 'center',
      }}>
        <div style={{
          maxWidth: 520,
          margin: 'auto',
          border: '1px solid #b89552',
          borderRadius: 12,
          padding: 35,
        }}>
          <div style={{ fontSize: 48, color: '#d4af67' }}>✓</div>
          <h1 style={{ color: '#d4af67' }}>ORDER SUCCESSFUL!</h1>
          <p>আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।</p>
          <p>Order Number:</p>
          <h2 style={{ color: '#d4af67' }}>{orderNumber}</h2>
          <h3>Total: {money(orderTotal)}</h3>
          <p>Payment Method: Cash on Delivery</p>

          <Link href="/track-order" style={{
            display: 'inline-block',
            marginTop: 20,
            padding: '14px 25px',
            border: '1px solid #d4af67',
            color: '#d4af67',
            textDecoration: 'none',
            fontWeight: 700,
            borderRadius: 5,
          }}>
            TRACK YOUR ORDER
          </Link>

          <br />

          <Link href="/" style={{
            display: 'inline-block',
            marginTop: 15,
            padding: '14px 25px',
            background: '#d4af67',
            color: '#000',
            textDecoration: 'none',
            fontWeight: 700,
            borderRadius: 5,
          }}>
            CONTINUE SHOPPING
          </Link>
        </div>

        <footer style={{
          marginTop: 60,
          color: '#777',
          fontSize: 12,
        }}>
          © 2026 STYLETECH BD · STYLE. QUALITY. CONFIDENCE.
          <p>
            <Link href="/track-order" style={trackOrderStyle}>
              TRACK ORDER
            </Link>
          </p>
        </footer>
      </main>
    );
  }

  if (!cart.length) {
    return (
      <main style={{
        background: '#080808',
        color: '#fff',
        minHeight: '100vh',
        padding: 50,
        textAlign: 'center',
      }}>
        <h1 style={{ color: '#d4af67' }}>YOUR CART IS EMPTY</h1>
        <p>Checkout করার জন্য আগে Cart-এ পণ্য যোগ করুন।</p>
        <Link href="/cart" style={{ color: '#d4af67' }}>
          Back to Cart
        </Link>

        <p style={{ marginTop: 25 }}>
          <Link href="/track-order" style={trackOrderStyle}>
            TRACK ORDER
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main style={{
      background: '#080808',
      color: '#fff',
      minHeight: '100vh',
      padding: '45px 20px 80px',
    }}>
      <div style={{ maxWidth: 1100, margin: 'auto' }}>
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 15,
        }}>
          <Link href="/" style={{
            color: '#d4af67',
            textDecoration: 'none',
            fontWeight: 800,
            letterSpacing: 2,
          }}>
            STYLETECH BD
          </Link>

          <Link href="/track-order" style={trackOrderStyle}>
            TRACK ORDER
          </Link>
        </header>

        <Link href="/cart" style={{
          display: 'inline-block',
          marginTop: 30,
          color: '#d4af67',
          textDecoration: 'none',
          fontSize: 13,
        }}>
          ← BACK TO CART
        </Link>

        <h1 style={{
          color: '#d4af67',
          letterSpacing: 2,
          marginTop: 25,
        }}>
          CHECKOUT
        </h1>

        <p style={{ color: '#999', marginBottom: 35 }}>
          Complete your information to place your order.
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 35,
          }}>
            <section>
              <h2 style={{
                fontSize: 19,
                borderBottom: '1px solid #333',
                paddingBottom: 15,
                marginBottom: 25,
              }}>
                CUSTOMER INFORMATION
              </h2>

              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>Full Name *</label>
                <input
                  style={inputStyle}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="আপনার সম্পূর্ণ নাম"
                  required
                  minLength={2}
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>Phone Number *</label>
                <input
                  style={inputStyle}
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  required
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>District *</label>
                <select
                  style={inputStyle}
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  required
                >
                  <option value="">আপনার জেলা নির্বাচন করুন</option>
                  {BANGLADESH_DISTRICTS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>Area / Thana *</label>
                <input
                  style={inputStyle}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="যেমন: Banani / Pekua"
                  required
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>Full Address *</label>
                <textarea
                  style={{
                    ...inputStyle,
                    minHeight: 110,
                    resize: 'vertical',
                  }}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="বাসা নম্বর, রোড, এলাকা ইত্যাদি লিখুন"
                  required
                  minLength={5}
                />
              </div>

              <div style={{
                marginBottom: 20,
                padding: 15,
                background: '#151515',
                border: '1px solid #333',
                borderRadius: 8,
              }}>
                <label style={labelStyle}>DELIVERY CHARGE</label>
                <strong style={{ fontSize: 17 }}>
                  {!district
                    ? 'জেলা নির্বাচন করুন'
                    : district === 'Dhaka'
                      ? 'Inside Dhaka — ৳70'
                      : 'Outside Dhaka — ৳120'}
                </strong>
              </div>
            </section>

            <section>
              <h2 style={{
                fontSize: 19,
                borderBottom: '1px solid #333',
                paddingBottom: 15,
                marginBottom: 25,
              }}>
                YOUR ORDER
              </h2>

              {cart.map((item, index) => {
                const hasDiscount =
                  item.compareAtPrice !== null &&
                  item.compareAtPrice > item.price;

                const discountPercent = hasDiscount
                  ? Math.round(
                      ((item.compareAtPrice! - item.price) /
                        item.compareAtPrice!) *
                        100
                    )
                  : 0;

                return (
                  <div
                    key={`${item.productId}-${item.size}-${index}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '15px 0',
                      borderBottom: '1px solid #292929',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <strong>{item.name}</strong>

                      <p style={{ color: '#999', fontSize: 13 }}>
                        Qty: {item.quantity}
                        {item.size !== null ? ` | Size: ${item.size}` : ''}
                      </p>

                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginTop: 7,
                      }}>
                        <strong style={{ color: '#d4af67' }}>
                          {money(item.price)}
                        </strong>

                        {hasDiscount && (
                          <>
                            <span style={{
                              color: '#888',
                              textDecoration: 'line-through',
                              fontSize: 13,
                            }}>
                              {money(item.compareAtPrice!)}
                            </span>

                            <span style={{
                              background: '#d4af67',
                              color: '#080808',
                              padding: '3px 7px',
                              borderRadius: 3,
                              fontSize: 10,
                              fontWeight: 800,
                            }}>
                              {discountPercent}% OFF
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <strong>
                        {money(item.price * item.quantity)}
                      </strong>
                      {hasDiscount && (
                        <p style={{
                          color: '#999',
                          fontSize: 11,
                          textDecoration: 'line-through',
                          marginTop: 5,
                        }}>
                          {money(item.compareAtPrice! * item.quantity)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}

              <div style={{
                border: '1px solid #333',
                padding: 22,
                marginTop: 25,
                borderRadius: 8,
              }}>
                {totalSavings > 0 && (
                  <>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 15,
                      color: '#999',
                    }}>
                      <span>Original Subtotal</span>
                      <span style={{ textDecoration: 'line-through' }}>
                        {money(originalSubtotal)}
                      </span>
                    </div>

                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 18,
                      color: '#d4af67',
                    }}>
                      <span>Discount Savings</span>
                      <strong>- {money(totalSavings)}</strong>
                    </div>
                  </>
                )}

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: 18,
                }}>
                  <span>Subtotal</span>
                  <strong>{money(subtotal)}</strong>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: 18,
                }}>
                  <span>Delivery Charge</span>
                  <strong>{money(deliveryCharge)}</strong>
                </div>

                <div style={{
                  borderTop: '1px solid #444',
                  paddingTop: 18,
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: '#d4af67',
                  fontSize: 19,
                }}>
                  <strong>Total</strong>
                  <strong>{money(total)}</strong>
                </div>
              </div>

              <div style={{
                marginTop: 25,
                padding: 18,
                background: '#151515',
                border: '1px solid #333',
                borderRadius: 8,
              }}>
                <strong style={{ color: '#d4af67' }}>
                  CASH ON DELIVERY
                </strong>
                <p style={{ color: '#aaa', fontSize: 13, marginBottom: 0 }}>
                  পণ্য হাতে পাওয়ার পর মূল্য পরিশোধ করবেন।
                </p>
              </div>

              {error && (
                <p style={{ color: '#ff7777', marginTop: 20 }}>
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !district || !priceVerified}
                style={{
                  width: '100%',
                  marginTop: 25,
                  padding: 17,
                  background:
                    loading || !district || !priceVerified
                      ? '#777'
                      : '#d4af67',
                  color: '#080808',
                  border: 'none',
                  borderRadius: 5,
                  fontWeight: 800,
                  letterSpacing: 1,
                  cursor:
                    loading || !district || !priceVerified
                      ? 'not-allowed'
                      : 'pointer',
                }}
              >
                {loading ? 'PROCESSING...' : 'PLACE ORDER'}
              </button>
            </section>
          </div>
        </form>

        <footer style={{
          textAlign: 'center',
          color: '#777',
          borderTop: '1px solid #292929',
          marginTop: 70,
          paddingTop: 25,
          fontSize: 12,
        }}>
          © 2026 STYLETECH BD · STYLE. QUALITY. CONFIDENCE.
          <p>
            <Link href="/track-order" style={trackOrderStyle}>
              TRACK ORDER
            </Link>
          </p>
        </footer>
      </div>
    </main>
  );
}
