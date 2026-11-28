
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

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

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState('');

  function saveCart(items: CartItem[]) {
    setCart(items);
    localStorage.setItem('styletech-cart', JSON.stringify(items));
    window.dispatchEvent(new Event('styletech-cart-updated'));
  }

  useEffect(() => {
    async function loadCart() {
      try {
        const saved = localStorage.getItem('styletech-cart');

        if (!saved) {
          setCart([]);
          return;
        }

        const parsed: CartItem[] = JSON.parse(saved);

        if (!Array.isArray(parsed) || parsed.length === 0) {
          setCart([]);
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

        let removedCount = 0;
        let adjustedCount = 0;

        const updatedCart = parsed
          .map((item) => {
            const product = products.find(
              (p) => p.id === item.productId
            );

            if (!product || product.stock <= 0) {
              removedCount++;
              return null;
            }

            const updatedQuantity = Math.min(
              item.quantity,
              product.stock
            );

            if (updatedQuantity !== item.quantity) {
              adjustedCount++;
            }

            return {
              ...item,
              price: product.price,
              compareAtPrice: product.compareAtPrice,
              stock: product.stock,
              quantity: updatedQuantity,
            };
          })
          .filter((item): item is CartItem => item !== null);

        setCart(updatedCart);

        localStorage.setItem(
          'styletech-cart',
          JSON.stringify(updatedCart)
        );

        window.dispatchEvent(
          new Event('styletech-cart-updated')
        );

        if (removedCount > 0 || adjustedCount > 0) {
          setNotice(
            'পণ্যের বর্তমান Stock অনুযায়ী আপনার Cart আপডেট করা হয়েছে।'
          );
        }
      } catch (error) {
        console.error('Cart sync error:', error);

        setNotice(
          'পণ্যের বর্তমান দাম যাচাই করা যায়নি। পেজটি Reload করে আবার চেষ্টা করুন।'
        );

        try {
          const saved = localStorage.getItem('styletech-cart');
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) setCart(parsed);
          }
        } catch {
          setCart([]);
        }
      } finally {
        setLoaded(true);
      }
    }

    loadCart();
  }, []);

  function updateQuantity(index: number, amount: number) {
    const updated = [...cart];
    const item = updated[index];
    const next = item.quantity + amount;

    if (next < 1 || next > item.stock) return;

    updated[index] = { ...item, quantity: next };
    saveCart(updated);
  }

  function removeItem(index: number) {
    saveCart(cart.filter((_, i) => i !== index));
  }

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const originalSubtotal = cart.reduce((total, item) => {
    const originalPrice =
      item.compareAtPrice && item.compareAtPrice > item.price
        ? item.compareAtPrice
        : item.price;

    return total + originalPrice * item.quantity;
  }, 0);

  const totalSavings = originalSubtotal - subtotal;

  const money = (value: number) =>
    `৳${new Intl.NumberFormat('en-BD').format(value)}`;

  if (!loaded) {
    return <main style={pageStyle}>Loading your cart...</main>;
  }

  return (
    <main style={pageStyle}>
      <header style={headerStyle}>
        <Link href="/" style={logoStyle}>
          STYLETECH <span style={{ color: '#c9a45d' }}>BD</span>
        </Link>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            flexWrap: 'wrap',
          }}
        >
          <Link href="/track-order" style={trackOrderStyle}>
            TRACK ORDER
          </Link>

          <Link href="/" style={backStyle}>
            CONTINUE SHOPPING
          </Link>
        </div>
      </header>

      <section style={{ maxWidth: 1100, margin: '45px auto' }}>
        <p style={{ color: '#c9a45d', letterSpacing: 3, fontSize: 12 }}>
          YOUR SELECTION
        </p>

        <h1 style={{ fontSize: 36, margin: '10px 0 35px' }}>
          Shopping Cart
        </h1>

        {notice && (
          <p
            style={{
              color: '#d4af67',
              background: '#171717',
              border: '1px solid #403522',
              padding: 14,
              borderRadius: 6,
              marginBottom: 20,
            }}
          >
            {notice}
          </p>
        )}

        {cart.length === 0 ? (
          <div style={emptyStyle}>
            <p style={{ fontSize: 45, margin: 0 }}>◇</p>
            <h2>Your cart is empty</h2>
            <p style={{ color: '#999' }}>
              Discover something beautiful from our collection.
            </p>

            <Link href="/" style={goldButton}>
              EXPLORE PRODUCTS
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: 30,
              alignItems: 'start',
            }}
          >
            <div>
              {cart.map((item, index) => {
                const hasDiscount =
                  item.compareAtPrice !== null &&
                  item.compareAtPrice !== undefined &&
                  item.compareAtPrice > item.price;

                const discountPercent = hasDiscount
                  ? Math.round(
                      ((item.compareAtPrice! - item.price) /
                        item.compareAtPrice!) *
                        100
                    )
                  : 0;

                return (
                  <article
                    key={`${item.productId}-${item.size ?? 'no-size'}-${index}`}
                    style={itemStyle}
                  >
                    <Link href={`/product/${item.productSlug}`}>
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          style={imageStyle}
                        />
                      ) : (
                        <div style={imageStyle}>✦</div>
                      )}
                    </Link>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link
                        href={`/product/${item.productSlug}`}
                        style={nameStyle}
                      >
                        {item.name}
                      </Link>

                      {item.size !== null && (
                        <p style={mutedStyle}>Size: {item.size}</p>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 9,
                          marginTop: 10,
                        }}
                      >
                        <strong
                          style={{
                            color: '#c9a45d',
                            fontSize: 17,
                          }}
                        >
                          {money(item.price)}
                        </strong>

                        {hasDiscount && (
                          <>
                            <span
                              style={{
                                color: '#888',
                                textDecoration: 'line-through',
                                fontSize: 13,
                              }}
                            >
                              {money(item.compareAtPrice!)}
                            </span>

                            <span style={discountBadgeStyle}>
                              {discountPercent}% OFF
                            </span>
                          </>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <button
                          onClick={() => updateQuantity(index, -1)}
                          disabled={item.quantity <= 1}
                          style={quantityButton}
                        >
                          −
                        </button>

                        <strong>{item.quantity}</strong>

                        <button
                          onClick={() => updateQuantity(index, 1)}
                          disabled={item.quantity >= item.stock}
                          style={quantityButton}
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(index)}
                        style={removeButton}
                      >
                        Remove
                      </button>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ color: '#f5f0e6' }}>
                        {money(item.price * item.quantity)}
                      </strong>

                      {hasDiscount && (
                        <p
                          style={{
                            color: '#69b987',
                            fontSize: 12,
                            marginTop: 6,
                          }}
                        >
                          Save {money(
                            (item.compareAtPrice! - item.price) *
                              item.quantity
                          )}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <aside style={summaryStyle}>
              <h2 style={{ marginTop: 0 }}>Order Summary</h2>

              <div style={summaryRow}>
                <span>
                  Items ({cart.reduce((n, item) => n + item.quantity, 0)})
                </span>
                <strong>{money(subtotal)}</strong>
              </div>

              {totalSavings > 0 && (
                <div style={summaryRow}>
                  <span>Discount Savings</span>
                  <strong style={{ color: '#69b987' }}>
                    -{money(totalSavings)}
                  </strong>
                </div>
              )}

              <div style={summaryRow}>
                <span>Delivery Charge</span>
                <span style={{ color: '#999' }}>At checkout</span>
              </div>

              <div style={summaryRow}>
                <strong>Subtotal</strong>
                <strong style={{ color: '#c9a45d', fontSize: 22 }}>
                  {money(subtotal)}
                </strong>
              </div>

              {totalSavings > 0 && (
                <p style={{ color: '#69b987', fontSize: 13 }}>
                  You are saving {money(totalSavings)} on this order!
                </p>
              )}

              <p style={{ color: '#999', fontSize: 12, lineHeight: 1.7 }}>
                Delivery charge will be calculated according to your delivery location.
              </p>

              <Link
                href="/checkout"
                style={{
                  ...goldButton,
                  display: 'block',
                  width: '100%',
                  boxSizing: 'border-box',
                  cursor: 'pointer',
                }}
              >
                PROCEED TO CHECKOUT
              </Link>
            </aside>
          </div>
        )}
      </section>

      <footer style={footerStyle}>
        <p>© 2026 STYLETECH BD · STYLE. QUALITY. CONFIDENCE.</p>

        <Link href="/track-order" style={trackOrderStyle}>
          TRACK ORDER
        </Link>
      </footer>
    </main>
  );
}

const pageStyle = {
  minHeight: '100vh',
  background: '#090909',
  color: '#f5f0e6',
  padding: '25px 6%',
};

const headerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 15,
  flexWrap: 'wrap' as const,
  borderBottom: '1px solid #29251d',
  paddingBottom: 22,
};

const logoStyle = {
  color: '#f5f0e6',
  textDecoration: 'none',
  fontWeight: 800,
  letterSpacing: 2,
};

const backStyle = {
  color: '#c9a45d',
  textDecoration: 'none',
  fontSize: 12,
};

const trackOrderStyle = {
  color: '#c9a45d',
  textDecoration: 'none',
  fontSize: 12,
  fontWeight: 800,
  letterSpacing: 1,
};

const emptyStyle = {
  textAlign: 'center' as const,
  padding: '70px 15px',
  border: '1px solid #30291d',
  borderRadius: 10,
};

const goldButton = {
  display: 'inline-block',
  padding: 15,
  marginTop: 15,
  background: '#c9a45d',
  color: '#090909',
  border: 'none',
  borderRadius: 5,
  fontWeight: 800,
  textDecoration: 'none',
  textAlign: 'center' as const,
};

const itemStyle = {
  display: 'flex',
  flexWrap: 'wrap' as const,
  alignItems: 'center',
  gap: 18,
  padding: 18,
  marginBottom: 15,
  border: '1px solid #30291d',
  borderRadius: 9,
};

const imageStyle = {
  width: 105,
  height: 110,
  objectFit: 'contain' as const,
  background: '#171717',
  borderRadius: 6,
};

const nameStyle = {
  color: '#f5f0e6',
  textDecoration: 'none',
  fontWeight: 700,
};

const mutedStyle = {
  color: '#999',
  fontSize: 13,
};

const discountBadgeStyle = {
  display: 'inline-block',
  padding: '4px 7px',
  background: '#24452f',
  color: '#8de0a9',
  borderRadius: 4,
  fontSize: 11,
  fontWeight: 800,
};

const quantityButton = {
  width: 30,
  height: 30,
  background: '#171717',
  color: '#c9a45d',
  border: '1px solid #51442d',
  borderRadius: 4,
  cursor: 'pointer',
};

const removeButton = {
  background: 'transparent',
  color: '#d88b80',
  border: 'none',
  padding: '10px 0',
  cursor: 'pointer',
};

const summaryStyle = {
  padding: 22,
  background: '#141414',
  border: '1px solid #403522',
  borderRadius: 9,
};

const summaryRow = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 10,
  padding: '15px 0',
  borderBottom: '1px solid #30291d',
};

const footerStyle = {
  textAlign: 'center' as const,
  color: '#777',
  borderTop: '1px solid #29251d',
  padding: 25,
  marginTop: 70,
  fontSize: 12,
};
