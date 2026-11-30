
'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

export default function CustomerProgress() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(false);
  }, [pathname]);

  useEffect(() => {
    if (pathname.startsWith('/admin')) return;

    function handleClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement;
      const link = target.closest('a');

      if (!link || link.target === '_blank') return;

      const url = new URL(link.href, window.location.href);

      if (
        url.origin !== window.location.origin ||
        url.pathname === pathname ||
        url.pathname.startsWith('/admin')
      ) {
        return;
      }

      setLoading(true);
    }

    document.addEventListener('click', handleClick, true);

    return () => {
      document.removeEventListener('click', handleClick, true);
    };
  }, [pathname]);

  if (pathname.startsWith('/admin') || !loading) {
    return null;
  }

  return (
    <div
      role="progressbar"
      aria-label="Page loading"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: 3,
        zIndex: 99999,
        background: 'rgba(201,164,93,0.18)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: '35%',
          height: '100%',
          background: '#c9a45d',
          animation: 'customerProgress 1s ease-in-out infinite',
        }}
      />

      <style jsx>{`
        @keyframes customerProgress {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(300%);
          }
        }
      `}</style>
    </div>
  );
}
