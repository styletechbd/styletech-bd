
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Props = {
  productId: string;
  productSlug: string;
  name: string;
  price: number;
  image: string;
  stock: number;
  category: string;
  sizes: string[];
};

type CartItem = {
  productId: string;
  productSlug: string;
  name: string;
  price: number;
  image: string;
  size: string | null;
  quantity: number;
  stock: number;
};

export default function HomeProductActions({
  productId,
  productSlug,
  name,
  price,
  image,
  stock,
  sizes,
}: Props) {
  const router = useRouter();
  const [selectedSize, setSelectedSize] = useState('');
  const [message, setMessage] = useState('');

  function addProduct(goToCheckout: boolean) {
    setMessage('');

    if (stock < 1) {
      setMessage('এই পণ্যটি বর্তমানে Stock Out।');
      return;
    }

    if (sizes.length > 0 && !selectedSize) {
      setMessage('প্রথমে Size নির্বাচন করুন।');
      return;
    }

    const size = sizes.length > 0 ? selectedSize : null;

    let cart: CartItem[] = [];

    try {
      const saved = JSON.parse(
        localStorage.getItem('styletech-cart') || '[]'
      );

      if (Array.isArray(saved)) cart = saved;
    } catch {
      cart = [];
    }

    const existingIndex = cart.findIndex(
      (item) =>
        item.productId === productId &&
        item.size === size
    );

    if (existingIndex >= 0) {
      const existing = cart[existingIndex];

      if (existing.quantity + 1 > stock) {
        setMessage('এই পণ্যের পর্যাপ্ত Stock নেই।');
        return;
      }

      cart[existingIndex] = {
        ...existing,
        quantity: existing.quantity + 1,
        stock,
        price,
        name,
        image,
        productSlug,
      };
    } else {
      cart.push({
        productId,
        productSlug,
        name,
        price,
        image,
        size,
        quantity: 1,
        stock,
      });
    }

    localStorage.setItem('styletech-cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('styletech-cart-updated'));

    if (goToCheckout) {
      router.push('/checkout');
    } else {
      setMessage('পণ্যটি Cart-এ যোগ হয়েছে!');
    }
  }

  return (
    <div className="home-product-actions">
      {sizes.length > 0 && (
        <div className="home-size-section">
          <label className="home-size-label">
            SELECT SIZE
          </label>

          <div className="home-size-list">
            {sizes.map((size) => {
              const isSelected = selectedSize === size;

              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    setSelectedSize(size);
                    setMessage('');
                  }}
                  aria-pressed={isSelected}
                  className={`home-size-button ${
                    isSelected ? 'selected' : ''
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="home-product-buttons">
        <button
          type="button"
          onClick={() => addProduct(false)}
          disabled={stock < 1}
          className="home-add-button"
        >
          ADD TO CART
        </button>

        <button
          type="button"
          onClick={() => addProduct(true)}
          disabled={stock < 1}
          className="home-buy-button"
        >
          BUY NOW ↗
        </button>
      </div>

      {message && (
        <p className="home-product-message" role="status">
          {message}
        </p>
      )}

      {stock < 1 && (
        <p className="home-out-of-stock">
          OUT OF STOCK
        </p>
      )}
    </div>
  );
}
