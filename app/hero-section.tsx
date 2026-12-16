'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export type HeroSlideData = {
  id: string;
  type: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  imageUrl: string | null;
  buttonText: string | null;
  buttonLink: string | null;
  productName?: string | null;
  productPrice?: number | null;
  originalPrice?: number | null;
  productSlug?: string | null;
};

type HeroSectionProps = {
  slides: HeroSlideData[];
  mode: string;
  autoplay: boolean;
  interval: number;
  animation: string;
};

const formatPrice = (price: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(price)}`;

const getTypeLabel = (type: string) => {
  switch (type) {
    case 'NEW_ARRIVALS': return 'FRESH FINDS · NORASHA';
    case 'FLASH_SALE': return 'SPECIAL PRICES · NORASHA';
    case 'SPECIAL_OFFER': return 'CURATED FOR YOU';
    default: return 'WELCOME TO NORASHA';
  }
};

export default function HeroSection({
  slides,
  mode,
  autoplay,
  interval,
}: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => setActiveIndex(0), [slides.length]);

  useEffect(() => {
    if (!autoplay || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, Math.max(interval, 2500));
    return () => window.clearInterval(timer);
  }, [mode, autoplay, interval, slides.length]);

  if (slides.length === 0) return null;

  const currentSlide = slides[activeIndex];
  const hasDiscount =
    currentSlide.productPrice != null &&
    currentSlide.originalPrice != null &&
    currentSlide.originalPrice > currentSlide.productPrice;
  const discountPercent = hasDiscount
    ? Math.round(((currentSlide.originalPrice! - currentSlide.productPrice!) /
        currentSlide.originalPrice!) * 100)
    : 0;
  const buttonLink = currentSlide.buttonLink ||
    (currentSlide.productSlug ? `/product/${currentSlide.productSlug}` : '/#shop');

  return (
    <section className="norasha-hero" aria-label="NORASHA featured collection">
      <div className="norasha-hero-inner">
        <div className="norasha-hero-visual">
          {currentSlide.imageUrl ? (
            <img key={currentSlide.imageUrl} src={currentSlide.imageUrl} alt={currentSlide.title} />
          ) : (
            <div className="norasha-hero-image-placeholder" aria-hidden="true">NORASHA</div>
          )}
          {slides.length > 1 && (
            <div className="norasha-hero-dots" aria-label="Choose featured slide">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  className={index === activeIndex ? 'active' : ''}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show featured item ${index + 1}`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                />
              ))}
            </div>
          )}
        </div>

        <div className="norasha-hero-copy" key={currentSlide.id}>
          <p className="norasha-hero-eyebrow">{getTypeLabel(currentSlide.type)}</p>
          <p className="norasha-hero-brand">NORASHA</p>
          <h1>{currentSlide.title}</h1>
          {currentSlide.subtitle && <h2>{currentSlide.subtitle}</h2>}
          {currentSlide.description && <p className="norasha-hero-description">{currentSlide.description}</p>}

          {hasDiscount && (
            <div className="norasha-hero-price">
              <strong>{formatPrice(currentSlide.productPrice!)}</strong>
              <del>{formatPrice(currentSlide.originalPrice!)}</del>
              <span>{discountPercent}% OFF</span>
            </div>
          )}

          <div className="norasha-hero-actions">
            <Link href={buttonLink} className="norasha-hero-shop-button">
              {currentSlide.buttonText || 'SHOP NOW'} <span>↗</span>
            </Link>
            <a
              href="https://wa.me/8801601748748"
              target="_blank"
              rel="noreferrer"
              className="norasha-hero-whatsapp-button"
            >
              <span aria-hidden="true">◉</span> Order on WhatsApp
            </a>
          </div>

          <p className="norasha-hero-trust">Shoes · Fashion · Ornaments · Skincare</p>
          {slides.length > 1 && (
            <div className="norasha-hero-counter">
              <span>{String(activeIndex + 1).padStart(2, '0')}</span>
              <i />
              <span>{String(slides.length).padStart(2, '0')}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
