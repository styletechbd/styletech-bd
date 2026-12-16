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
    case 'NEW_ARRIVALS':
      return 'NEW ARRIVALS';
    case 'FLASH_SALE':
      return 'FLASH SALE';
    case 'SPECIAL_OFFER':
      return 'SPECIAL OFFER';
    default:
      return 'NORASHA';
  }
};

export default function HeroSection({
  slides,
  mode,
  autoplay,
  interval,
  animation,
}: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (
      mode !== 'AUTOMATIC' ||
      !autoplay ||
      slides.length <= 1
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, Math.max(interval, 2000));

    return () => window.clearInterval(timer);
  }, [mode, autoplay, interval, slides.length]);

  if (slides.length === 0) {
    return null;
  }

  const currentSlide = slides[activeIndex];

  const previousSlide = () => {
    setActiveIndex(
      (current) => (current - 1 + slides.length) % slides.length
    );
  };

  const nextSlide = () => {
    setActiveIndex((current) => (current + 1) % slides.length);
  };

  const animationClass = {
    PREMIUM: 'premium',
    FADE: 'fade',
    SLIDE: 'slide',
    ZOOM: 'zoom',
  }[animation] || 'premium';

  const hasDiscount =
    currentSlide.productPrice !== null &&
    currentSlide.productPrice !== undefined &&
    currentSlide.originalPrice !== null &&
    currentSlide.originalPrice !== undefined &&
    currentSlide.originalPrice > currentSlide.productPrice;

  const discountPercent = hasDiscount
    ? Math.round(
        ((currentSlide.originalPrice! - currentSlide.productPrice!) /
          currentSlide.originalPrice!) *
          100
      )
    : 0;

  const buttonLink =
    currentSlide.buttonLink ||
    (currentSlide.productSlug
      ? `/product/${currentSlide.productSlug}`
      : '/#shop');

  return (
    <section className={`promo-hero promo-animation-${animationClass}`}>
      <div className="promo-hero-background" />

      {currentSlide.imageUrl && (
        <div className="promo-hero-image">
          <img
            key={currentSlide.imageUrl}
            src={currentSlide.imageUrl}
            alt={currentSlide.title}
          />
        </div>
      )}

      <div className="promo-hero-overlay" />

      <div
        className="promo-hero-content"
        key={currentSlide.id}
      >
        <div className="promo-hero-copy">
          <p className="promo-hero-eyebrow">
            <span />
            {getTypeLabel(currentSlide.type)}
          </p>

          <h1>{currentSlide.title}</h1>

          {currentSlide.subtitle && (
            <h2 className="promo-hero-product-name">{currentSlide.subtitle}</h2>
          )}

          {currentSlide.description && (
            <p className="promo-hero-description">
              {currentSlide.description}
            </p>
          )}

          {hasDiscount && (
            <div className="promo-hero-price">
              <strong>
                {formatPrice(currentSlide.productPrice!)}
              </strong>

              <del>
                {formatPrice(currentSlide.originalPrice!)}
              </del>

              <span>{discountPercent}% OFF</span>
            </div>
          )}

          <Link
            href={buttonLink}
            className="promo-hero-button"
          >
            {currentSlide.buttonText || 'SHOP NOW'}
            <span>↗</span>
          </Link>
        </div>

        <div className="promo-hero-decoration">
          <span className="promo-hero-number">
            {String(activeIndex + 1).padStart(2, '0')}
          </span>

          <span className="promo-hero-line" />

          <span className="promo-hero-total">
            {String(slides.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="promo-hero-controls">
          <button
            type="button"
            onClick={previousSlide}
            aria-label="Previous slide"
          >
            ←
          </button>

          <div className="promo-hero-indicators">
            {slides.map((slide, index) => (
              <button
                type="button"
                key={slide.id}
                className={index === activeIndex ? 'active' : ''}
                onClick={() => setActiveIndex(index)}
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === activeIndex ? 'true' : undefined}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next slide"
          >
            →
          </button>
        </div>
      )}
    </section>
  );
}