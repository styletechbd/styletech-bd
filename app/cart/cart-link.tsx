
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type CartItem = {
  quantity: number;
};

export default function CartLink() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const updateCount = () => {
      try {
        const cart: CartItem[] = JSON.parse(
          localStorage.getItem('styletech-cart') || '[]'
        );

        const total = cart.reduce(
          (sum, item) => sum + (Number(item.quantity) || 0),
          0
        );

        setCount(total);
      } catch {
        setCount(0);
      }
    };

    updateCount();

    window.addEventListener('styletech-cart-updated', updateCount);
    window.addEventListener('storage', updateCount);

    return () => {
      window.removeEventListener('styletech-cart-updated', updateCount);
      window.removeEventListener('storage', updateCount);
    };
  }, []);

  return (
    <Link
      href="/cart"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        color: '#d4af37',
        textDecoration: 'none',
        fontWeight: 700,
        fontSize: '14px',
        border: '1px solid rgba(212,175,55,.5)',
        padding: '10px 16px',
        borderRadius: '30px',
      }}
    >
      BAG
      <span
        style={{
          background: '#d4af37',
          color: '#090909',
          minWidth: '22px',
          height: '22px',
          borderRadius: '50%',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '12px',
        }}
      >
        {count}
      </span>
    </Link>
  );
}
