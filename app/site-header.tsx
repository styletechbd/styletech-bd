
'use client';

import { useState } from 'react';
import Link from 'next/link';

type SiteHeaderProps = {
  brandName: string;
  logoUrl?: string | null;
};

export default function SiteHeader({
  brandName,
  logoUrl,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="header">
      <Link
        className="logo"
        href="/"
        onClick={closeMenu}
      >
        {logoUrl && (
          <img
            src={logoUrl}
            alt={`${brandName} Logo`}
          />
        )}

        <span>{brandName}</span>
      </Link>

      <nav className="desktop-nav">
        <Link href="/">HOME</Link>
        <Link href="/#shop">SHOP</Link>
        <Link href="/#categories">COLLECTIONS</Link>
        <Link href="/#story">OUR STORY</Link>
        <Link href="/track-order">TRACK ORDER</Link>
      </nav>

      <div className="actions">
        <Link href="/#shop">SEARCH</Link>
        <Link href="/cart">BAG</Link>
        <Link href="/track-order">TRACK ORDER</Link>
      </div>

      <button
        type="button"
        className="mobile-menu-toggle"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? '×' : '☰'}
      </button>

      <nav
        className={`mobile-nav ${menuOpen ? 'is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <Link href="/" onClick={closeMenu}>HOME</Link>
        <Link href="/#shop" onClick={closeMenu}>SHOP</Link>
        <Link href="/#categories" onClick={closeMenu}>COLLECTIONS</Link>
        <Link href="/#story" onClick={closeMenu}>OUR STORY</Link>
        <Link href="/cart" onClick={closeMenu}>BAG</Link>
        <Link href="/track-order" onClick={closeMenu}>TRACK ORDER</Link>
      </nav>
    </header>
  );
}
