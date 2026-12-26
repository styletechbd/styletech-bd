
'use client';

import { useEffect, useMemo, useState } from 'react';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';

type CampaignData = {
  id: string;
  title: string;
  slug: string;
  content: unknown;
};

type ProductData = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  sku: string | null;
  categoryName: string;
  images: string[];
  sizes: string[];
};

type RelatedProductData = {
  id: string;
  name: string;
  slug: string;
  price: number;
  imageUrl: string | null;
  categoryId: string | null;
};

type Props = {
  campaign: CampaignData;
  product: ProductData;
  relatedProducts: RelatedProductData[];
  brandName: string;
  logoUrl?: string | null;
  footerText?: string | null;
  contactEmail?: string | null;
  contactAddress?: string | null;
  whatsappPhone: string;
};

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

function readContent(content: unknown): Record<string, any> {
  if (typeof content === 'string') {
    try {
      const parsed = JSON.parse(content);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  return content && typeof content === 'object'
    ? (content as Record<string, any>)
    : {};
}

function money(value: number) {
  return `৳${new Intl.NumberFormat('en-BD').format(value)}`;
}

export default function CampaignLandingClient({
  campaign,
  product,
  relatedProducts,
  brandName,
  logoUrl,
  footerText,
  contactEmail,
  contactAddress,
  whatsappPhone,
}: Props) {
  const content = useMemo(
    () => readContent(campaign.content),
    [campaign.content]
  );

  const heroTitle = content.heroTitle || product.name;

  const heroSubtitle =
    content.heroSubtitle ||
    product.description ||
    'আপনার প্রতিদিনের ব্যবহারের জন্য প্রিমিয়াম কমফোর্ট ও স্টাইল।';

  const buttonText =
    content.buttonText || 'এখনই অর্ডার করুন';
  const heroImageUrl = typeof content.heroImageUrl === 'string' ? content.heroImageUrl : '';
  const mobileHeroImageUrl = typeof content.mobileHeroImageUrl === 'string' ? content.mobileHeroImageUrl : '';
  const heroStyle = content.heroStyle === 'SPLIT' ? 'SPLIT' : 'IMAGE_BACKGROUND';
  const heroEyebrow = typeof content.heroEyebrow === 'string' ? content.heroEyebrow : 'NORASHA · PREMIUM COLLECTION';
  const heroAlignment = content.heroAlignment === 'LEFT' ? 'LEFT' : 'CENTER';
  const heroHeight = ['COMPACT', 'TALL'].includes(content.heroHeight) ? content.heroHeight : 'STANDARD';
  const heroOverlay = ['LIGHT', 'DARK'].includes(content.heroOverlay) ? content.heroOverlay : 'MEDIUM';

  const productDetails = content.productDetails || {};
  const sizeGuide = content.sizeGuide || {};

  const images = useMemo(
    () => product.images.filter(Boolean),
    [product.images]
  );

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showZoom, setShowZoom] = useState(false);
  const [message, setMessage] = useState('');

  const selectedImage = images[activeImage] || '';

  const normalizedWhatsApp = whatsappPhone.replace(/\D/g, '').replace(/^0/, '880');
  const whatsappMessage = [
    `Hello NORASHA, I would like to order: ${product.name}`,
    `Price: Tk ${product.price}`,
    `Quantity: ${quantity}`,
    selectedSize ? `Size: ${selectedSize}` : '',
    `Product: https://norashalife.com/campaign/${campaign.slug}`,
  ].filter(Boolean).join('\n');
  const whatsappHref = normalizedWhatsApp
    ? `https://wa.me/${normalizedWhatsApp}?text=${encodeURIComponent(whatsappMessage)}`
    : '';

  // Discount calculation
  const hasDiscount =
    product.compareAtPrice !== null &&
    product.compareAtPrice > product.price;

  const discountPercent = hasDiscount
    ? Math.round(
        ((product.compareAtPrice! - product.price) /
          product.compareAtPrice!) *
          100
      )
    : 0;

  const discountAmount = hasDiscount
    ? product.compareAtPrice! - product.price
    : 0;

  // Scroll reveal animation
  useEffect(() => {
    const elements = document.querySelectorAll('.reveal');

    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) =>
        element.classList.add('is-visible')
      );
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -35px 0px',
      }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  // Close modals with Escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowSizeGuide(false);
        setShowZoom(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const addToCart = (buyNow: boolean) => {
    setMessage('');

    if (product.stock <= 0) {
      setMessage('দুঃখিত, এই প্রোডাক্টটি বর্তমানে স্টকে নেই।');
      return;
    }

    if (product.sizes.length > 0 && !selectedSize) {
      setMessage('অর্ডার করার আগে আপনার সাইজ নির্বাচন করুন।');
      return;
    }

    if (quantity < 1 || quantity > product.stock) {
      setMessage('স্টকের পরিমাণ অনুযায়ী Quantity নির্বাচন করুন।');
      return;
    }

    try {
      const existingCart: CartItem[] = JSON.parse(
        localStorage.getItem('styletech-cart') || '[]'
      );

      const existingIndex = existingCart.findIndex(
        (item) =>
          item.productId === product.id &&
          item.size === (selectedSize || null)
      );

      if (existingIndex >= 0) {
        const newQuantity =
          existingCart[existingIndex].quantity + quantity;

        if (newQuantity > product.stock) {
          setMessage(
            'আপনার নির্বাচিত সাইজের জন্য পর্যাপ্ত স্টক নেই।'
          );
          return;
        }

        existingCart[existingIndex] = {
          ...existingCart[existingIndex],
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          stock: product.stock,
          quantity: newQuantity,
        };
      } else {
        existingCart.push({
          productId: product.id,
          productSlug: product.slug,
          name: product.name,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          image: selectedImage,
          size: selectedSize || null,
          quantity,
          stock: product.stock,
        });
      }

      localStorage.setItem(
        'styletech-cart',
        JSON.stringify(existingCart)
      );

      if (buyNow) {
        window.location.href = '/checkout';
        return;
      }

      setMessage('প্রোডাক্টটি সফলভাবে Cart-এ যোগ হয়েছে।');
    } catch {
      setMessage('Cart আপডেট করা যায়নি। আবার চেষ্টা করুন।');
    }
  };

  return (
    <main className="campaign-page">
      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        html {
          scroll-behavior: smooth;
          scroll-padding-top: 85px;
        }

        body {
          margin: 0;
          background: #fff;
          color: #171717;
          font-family: 'DM Sans', sans-serif;
          /* Do not create an overflow scroll-container that can disable sticky positioning. */
          overflow-x: clip !important;
        }

        button,
        a {
          -webkit-tap-highlight-color: transparent;
        }

        .campaign-page {
          font-family: 'DM Sans', sans-serif;
        }

        .campaign-page h1,
        .campaign-page h2,
        .campaign-page h3 {
          font-family: 'Playfair Display', Georgia, serif;
        }

        .campaign-page .whatsapp-button {
          display: flex;
          width: 100%;
          min-height: 50px;
          align-items: center;
          justify-content: center;
          margin-top: 10px;
          background: #159B68;
          color: #fff;
          border: 1px solid #159B68;
          border-radius: 7px;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
          cursor: pointer;
        }

        .campaign-page .whatsapp-button:disabled {
          background: #e7e1e2;
          border-color: #e0d5d8;
          color: #776b6e;
          cursor: not-allowed;
        }

        .campaign-page {
          --luxury-red: #88001B;
          --luxury-red-dark: #6f0016;
          --luxury-gold: #A94E5D;
          --luxury-border: #ededed;
          --luxury-muted: #777;

          min-height: 100vh;
          /* Keep the shared homepage header sticky to the viewport while allowing
             campaign sections to render without horizontal overflow. */
          overflow-x: clip;
          background: #fff;
          color: #171717;
        }

        /* The shared global stylesheet sets .header back to position: relative.
           Re-assert sticky specifically for the campaign page and keep it above sections. */
        .campaign-page > .header {
          position: sticky !important;
          top: 0 !important;
          z-index: 10000 !important;
          align-self: flex-start;
        }

        @keyframes luxuryFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes luxuryFadeUp {
          from {
            opacity: 0;
            transform: translateY(28px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes luxuryFadeDown {
          from {
            opacity: 0;
            transform: translateY(-15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes luxuryZoom {
          from {
            opacity: 0;
            transform: scale(1.045);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes luxuryPop {
          from {
            opacity: 0;
            transform: scale(.94);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .reveal {
          opacity: 0;
          transform: translateY(32px);
          transition:
            opacity .8s ease,
            transform .8s cubic-bezier(.2,.7,.2,1);
        }

        .reveal.is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        .reveal-delay-1 { transition-delay: .08s; }
        .reveal-delay-2 { transition-delay: .16s; }
        .reveal-delay-3 { transition-delay: .24s; }

        .campaign-header {
          position: sticky;
          top: 0;
          z-index: 20;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding: 18px 6%;
          background: rgba(255,255,255,.88);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-bottom: 1px solid rgba(230,230,230,.85);
          box-shadow: 0 4px 20px rgba(0,0,0,.025);
          animation: luxuryFadeDown .65s ease both;
        }

        .brand-logo {
          color: #171717;
          font-weight: 900;
          letter-spacing: 2px;
          text-decoration: none;
          font-size: 19px;
          transition: color .3s ease;
        }

        .brand-logo:hover { color: var(--luxury-red); }

        .header-link {
          color: var(--luxury-red);
          text-decoration: none;
          font-size: 13px;
          font-weight: 800;
          transition: color .25s ease;
        }

        .header-link:hover { color: var(--luxury-red-dark); }

        .hero {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          padding: 38px 6% 42px;
          text-align: center;
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(255,231,228,.75),
              transparent 60%
            ),
            linear-gradient(135deg, #fff, #fafafa);
        }

        .hero::before {
          content: '';
          position: absolute;
          z-index: -1;
          width: 380px;
          height: 380px;
          top: -260px;
          left: calc(50% - 190px);
          border-radius: 50%;
          background: rgba(255,255,255,.75);
          filter: blur(25px);
        }


        .hero.has-image {
          display: flex;
          min-height: 430px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 56px 6%;
          background: #2a2022;
          color: #fff;
        }
        .hero-background { position: absolute; inset: 0; z-index: -2; }
        .hero-background img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center; }
        .hero-background--mobile { display: none; }
        .hero.has-image::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: -1;
          background: var(--hero-overlay, linear-gradient(90deg, rgba(22,8,12,.58), rgba(22,8,12,.28)));
        }
        .hero.overlay-light { --hero-overlay: linear-gradient(90deg, rgba(22,8,12,.28), rgba(22,8,12,.12)); }
        .hero.overlay-medium { --hero-overlay: linear-gradient(90deg, rgba(22,8,12,.58), rgba(22,8,12,.28)); }
        .hero.overlay-dark { --hero-overlay: linear-gradient(90deg, rgba(22,8,12,.78), rgba(22,8,12,.48)); }
        .hero.hero-compact { min-height: 300px; padding-top: 34px; padding-bottom: 34px; }
        .hero.hero-standard { min-height: 430px; }
        .hero.hero-tall { min-height: 560px; }
        .hero.align-left { text-align: left; align-items: flex-start; }
        .hero.align-center { text-align: center; align-items: center; }
        .hero.has-image .eyebrow,
        .hero.has-image h1 { color: #fff; }
        .hero.has-image p { color: rgba(255,255,255,.9); }
        .hero.split-hero { min-height: 340px; text-align: left; align-items: flex-start; }
        .hero.split-hero h1,
        .hero.split-hero p { margin-left: 0; margin-right: 0; }

        .eyebrow {
          color: var(--luxury-red);
          font-size: 12px;
          letter-spacing: 3px;
          font-weight: 800;
          text-transform: uppercase;
          animation: luxuryFadeUp .75s ease both;
        }

        .hero h1 {
          max-width: 850px;
          margin: 20px auto;
          font-size: clamp(32px, 6vw, 58px);
          line-height: 1.13;
          font-weight: 900;
          letter-spacing: -.8px;
          animation: luxuryFadeUp .85s ease .12s both;
        }

        .hero p {
          max-width: 650px;
          margin: 0 auto;
          color: #777;
          line-height: 1.9;
          font-size: 16px;
          animation: luxuryFadeUp .85s ease .23s both;
        }

        .hero-button {
          display: inline-block;
          margin-top: 30px;
          padding: 16px 34px;
          background: var(--luxury-red);
          color: #fff;
          border-radius: 8px;
          font-weight: 800;
          text-decoration: none;
          box-shadow: 0 10px 28px rgba(181,31,50,.18);
          animation: luxuryFadeUp .85s ease .34s both;
          transition:
            transform .35s ease,
            box-shadow .35s ease,
            background .35s ease;
        }

        .hero-button:hover {
          transform: translateY(-4px);
          background: var(--luxury-red-dark);
          box-shadow: 0 17px 35px rgba(181,31,50,.25);
        }

        .main-content {
          max-width: 1250px;
          margin: auto;
          padding: 60px 6%;
        }

        .product-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr);
          gap: 55px;
          align-items: start;
        }

        .gallery-main {
          width: 100%;
          aspect-ratio: 1 / 1;
          border-radius: 19px;
          overflow: hidden;
          background: linear-gradient(145deg, #fafafa, #f3f3f3);
          border: 1px solid #ededed;
          cursor: zoom-in;
          box-shadow: 0 8px 30px rgba(0,0,0,.025);
          transition:
            box-shadow .4s ease,
            border-color .4s ease,
            transform .4s ease;
        }

        .gallery-main:hover {
          box-shadow: 0 18px 45px rgba(0,0,0,.085);
          border-color: #e6c7cb;
        }

        .gallery-main img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          animation: luxuryZoom .55s ease both;
          transition: transform .65s cubic-bezier(.2,.7,.2,1);
        }

        .gallery-main:hover img { transform: scale(1.035); }

        .thumbnails {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 10px;
          margin-top: 14px;
        }

        .thumb {
          aspect-ratio: 1;
          padding: 0;
          border: 2px solid #eee;
          border-radius: 10px;
          overflow: hidden;
          background: #fafafa;
          cursor: pointer;
          transition:
            transform .3s ease,
            border-color .3s ease,
            box-shadow .3s ease;
        }

        .thumb:hover {
          transform: translateY(-4px);
          border-color: #d8b3b8;
          box-shadow: 0 9px 18px rgba(0,0,0,.07);
        }

        .thumb.active {
          border-color: var(--luxury-red);
          box-shadow: 0 0 0 3px rgba(181,31,50,.09);
        }

        .thumb img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          transition: transform .35s ease;
        }

        .thumb:hover img { transform: scale(1.06); }

        .product-info {
          animation: luxuryFadeUp .8s ease .12s both;
        }

        .category-label {
          color: var(--luxury-red);
          letter-spacing: 2px;
          font-size: 12px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .product-info h2 {
          font-size: clamp(29px, 4vw, 42px);
          line-height: 1.2;
          margin: 13px 0;
          letter-spacing: -.5px;
        }

        .price {
          color: var(--luxury-red);
          font-size: 33px;
          font-weight: 900;
          margin: 17px 0 8px;
        }

        .old-price {
          color: #999;
          font-size: 17px;
          text-decoration: line-through;
          margin-left: 10px;
          font-weight: 500;
        }

        .discount-badge {
          display: inline-block;
          margin-left: 10px;
          padding: 6px 10px;
          background: #88001B;
          color: #fff;
          border-radius: 5px;
          font-size: 12px;
          font-weight: 900;
          vertical-align: middle;
          letter-spacing: .5px;
        }

        .saving-text {
          display: inline-block;
          margin: 5px 0 15px;
          padding: 7px 11px;
          border-radius: 6px;
          background: #fff1f1;
          color: #a51d2e;
          font-size: 13px;
          font-weight: 800;
        }

        .description {
          color: #707070;
          line-height: 1.9;
          margin: 22px 0;
          white-space: pre-line;
        }

        .section-label {
          display: block;
          font-weight: 800;
          margin-bottom: 12px;
        }

        .size-list {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .size-button {
          min-width: 54px;
          height: 46px;
          padding: 0 12px;
          border: 1px solid #ddd;
          background: #fff;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 800;
          transition:
            transform .25s ease,
            background .25s ease,
            color .25s ease,
            border-color .25s ease,
            box-shadow .25s ease;
        }

        .size-button:hover {
          transform: translateY(-3px);
          border-color: var(--luxury-red);
        }

        .size-button.selected {
          background: var(--luxury-red);
          color: #fff;
          border-color: var(--luxury-red);
          box-shadow: 0 7px 17px rgba(181,31,50,.2);
          transform: scale(1.055);
        }

        .guide-button {
          border: 0;
          background: transparent;
          color: var(--luxury-red);
          font-weight: 800;
          cursor: pointer;
          text-decoration: underline;
          text-underline-offset: 4px;
          padding: 0;
          transition: color .25s ease;
        }

        .guide-button:hover { color: var(--luxury-red-dark); }

        .quantity-row {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-top: 27px;
        }

        .quantity-row button {
          width: 40px;
          height: 40px;
          border: 1px solid #ddd;
          background: #fff;
          border-radius: 8px;
          cursor: pointer;
          font-size: 19px;
          transition:
            transform .25s ease,
            background .25s ease,
            border-color .25s ease;
        }

        .quantity-row button:hover {
          transform: scale(1.08);
          background: #fff4f2;
          border-color: var(--luxury-red);
        }

        .quantity-row strong {
          min-width: 25px;
          text-align: center;
        }

        .action-button {
          width: 100%;
          padding: 17px;
          margin-top: 14px;
          border: 0;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 900;
          font-size: 15px;
          transition:
            transform .3s ease,
            box-shadow .3s ease,
            background .3s ease;
        }

        .buy-button {
          background: var(--luxury-red);
          color: #fff;
          box-shadow: 0 8px 20px rgba(181,31,50,.12);
        }

        .buy-button:hover:not(:disabled) {
          background: var(--luxury-red-dark);
          transform: translateY(-3px);
          box-shadow: 0 13px 28px rgba(181,31,50,.22);
        }

        .cart-button {
          background: #fff;
          color: var(--luxury-red);
          border: 1px solid var(--luxury-red);
        }

        .cart-button:hover:not(:disabled) {
          background: #fff5f5;
          transform: translateY(-3px);
          box-shadow: 0 10px 22px rgba(181,31,50,.09);
        }

        .action-button:active:not(:disabled) { transform: scale(.98); }

        .action-button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .message {
          margin-top: 15px;
          padding: 14px;
          border-radius: 9px;
          background: #fff4f2;
          border: 1px solid #f5d9dc;
          color: #a51d2e;
          line-height: 1.6;
          font-size: 14px;
          animation: luxuryFadeUp .3s ease both;
        }

        .delivery-box {
          margin-top: 26px;
          padding: 21px;
          border: 1px solid #e9e9e9;
          background: linear-gradient(135deg, #fff, #fafafa);
          border-radius: 12px;
          line-height: 2;
          color: #555;
          transition:
            border-color .3s ease,
            box-shadow .3s ease;
        }

        .delivery-box:hover {
          border-color: #e8d5d7;
          box-shadow: 0 10px 25px rgba(0,0,0,.035);
        }

        .feature-section {
          margin-top: 70px;
          padding: 65px 6%;
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(255,244,242,.8),
              transparent 60%
            ),
            #fafafa;
          border-top: 1px solid #eee;
          border-bottom: 1px solid #eee;
        }

        .feature-inner {
          max-width: 1100px;
          margin: auto;
        }

        .feature-inner h2 {
          text-align: center;
          font-size: clamp(25px, 4vw, 32px);
          margin: 0 0 38px;
        }

        .feature-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 19px;
        }

        .feature-card {
          padding: 27px;
          background: rgba(255,255,255,.85);
          backdrop-filter: blur(12px);
          border: 1px solid #ededed;
          border-radius: 14px;
          box-shadow: 0 8px 25px rgba(0,0,0,.025);
          transition:
            transform .35s ease,
            box-shadow .35s ease,
            border-color .35s ease;
        }

        .feature-card:hover {
          transform: translateY(-7px);
          box-shadow: 0 17px 36px rgba(0,0,0,.07);
          border-color: #e9cdd1;
        }

        .feature-card h3 {
          color: var(--luxury-red);
          margin-top: 0;
          margin-bottom: 13px;
          font-size: 17px;
        }

        .feature-card p {
          color: #777;
          line-height: 1.8;
          white-space: pre-line;
          margin-bottom: 0;
        }

        .trust-section {
          max-width: 1100px;
          margin: 70px auto;
          padding: 0 6%;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 17px;
          text-align: center;
        }

        .trust-card {
          padding: 25px 15px;
          border: 1px solid #eee;
          border-radius: 12px;
          background: #fff;
          transition:
            transform .3s ease,
            box-shadow .3s ease,
            border-color .3s ease;
        }

        .trust-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 13px 28px rgba(0,0,0,.05);
          border-color: #e8d0d3;
        }

        .trust-card strong {
          display: block;
          margin-bottom: 9px;
        }

        .trust-card span {
          color: #888;
          font-size: 13px;
        }

        .campaign-footer {
          text-align: center;
          padding: 36px 15px;
          background: #fafafa;
          border-top: 1px solid #eee;
          color: #777;
          font-size: 13px;
        }

        .campaign-footer > strong {
          color: #222;
          letter-spacing: 2px;
        }

        .campaign-footer p { line-height: 1.7; }

        .modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(20,15,15,.58);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          animation: luxuryFade .25s ease both;
        }

        .modal {
          width: 100%;
          max-width: 500px;
          padding: 30px;
          background: rgba(255,255,255,.97);
          border: 1px solid rgba(255,255,255,.8);
          border-radius: 17px;
          box-shadow: 0 25px 80px rgba(0,0,0,.22);
          animation: luxuryPop .35s cubic-bezier(.2,.7,.2,1) both;
        }

        .modal h2 {
          margin-top: 0;
          padding-right: 35px;
        }

        .modal p {
          color: #666;
          line-height: 1.9;
          white-space: pre-line;
        }

        .close-button {
          float: right;
          border: 0;
          background: #f3f3f3;
          border-radius: 50%;
          width: 36px;
          height: 36px;
          cursor: pointer;
          transition:
            transform .25s ease,
            background .25s ease;
        }

        .close-button:hover {
          transform: rotate(90deg);
          background: #ffe8eb;
        }

        .zoom-image {
          max-width: 95vw;
          max-height: 90vh;
          object-fit: contain;
          background: #fff;
          border-radius: 13px;
          animation: luxuryZoom .35s ease both;
          box-shadow: 0 20px 70px rgba(0,0,0,.2);
        }

        .campaign-discover-section {
          box-sizing: border-box;
          width: 100%;
          margin: 58px auto 0;
          padding: 42px max(24px, calc((100% - 1650px) / 2)) 48px;
          border-top: 1px solid #ededed;
          background: #fff;
          background-image: radial-gradient(#e8e8e8 1.35px, transparent 1.35px);
          background-size: 48px 48px;
        }
        .campaign-discover-eyebrow {
          max-width: 1650px;
          margin: 0 auto 8px;
          color: #A94E5D;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
        }
        .campaign-discover-heading {
          max-width: 1650px;
          margin: 0 auto 30px;
          color: #34292D;
          font-family: 'Playfair Display', Georgia, serif;
          font-size: clamp(25px, 3vw, 34px);
          line-height: 1.2;
        }
        .campaign-discover-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 28px 34px;
          max-width: 1650px;
          margin: 0 auto;
        }
        .campaign-discover-card {
          display: block;
          min-width: 0;
          color: #171717;
          text-decoration: none;
        }
        .campaign-discover-media {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          aspect-ratio: 1 / 1.08;
          overflow: hidden;
          border: 1px solid transparent;
          border-radius: 20px;
          background: #f0f0f2;
          transition: border-color .2s ease;
        }
        .campaign-discover-kicker {
          position: absolute;
          z-index: 2;
          top: 28px;
          left: 24px;
          max-width: calc(100% - 48px);
          overflow: hidden;
          color: #151515;
          font-size: 12px;
          font-weight: 800;
          line-height: 1.3;
          letter-spacing: 1.1px;
          text-overflow: ellipsis;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .campaign-discover-watermark {
          position: absolute;
          top: 50%;
          left: 50%;
          color: rgba(20,20,20,.10);
          font-size: clamp(34px, 5vw, 92px);
          line-height: 1;
          font-weight: 900;
          letter-spacing: -3px;
          transform: translate(-50%,-50%);
          white-space: nowrap;
          pointer-events: none;
        }
        .campaign-discover-image {
          position: relative;
          z-index: 1;
          display: block;
          width: 92%;
          height: 72%;
          margin-top: 24px;
          object-fit: contain;
          mix-blend-mode: multiply;
          transition: transform .28s ease;
        }
        .campaign-discover-placeholder {
          display: grid;
          place-items: center;
          color: #88001B;
          font-size: 56px;
          font-weight: 800;
        }
        .campaign-discover-copy {
          padding: 18px 10px 0;
        }
        .campaign-discover-card h3 {
          margin: 0;
          color: #111;
          font-family: 'DM Sans', sans-serif;
          font-size: clamp(13px, 1.15vw, 18px);
          line-height: 1.25;
          font-weight: 800;
          text-transform: uppercase;
          overflow-wrap: anywhere;
          transition: color .2s ease;
        }
        .campaign-discover-card strong {
          display: block;
          margin-top: 10px;
          color: #111;
          font-size: clamp(19px, 1.7vw, 29px);
          line-height: 1.1;
          font-weight: 800;
          white-space: nowrap;
        }
        .campaign-discover-card:hover .campaign-discover-media,
        .campaign-discover-card:focus-visible .campaign-discover-media { border-color: #222; }
        .campaign-discover-card:hover h3,
        .campaign-discover-card:focus-visible h3 { color: #18c9c5; }
        .campaign-discover-card:hover .campaign-discover-image,
        .campaign-discover-card:focus-visible .campaign-discover-image { transform: scale(1.045); }

        .mobile-buy { display: none; }

        @media (max-width: 900px) {
          .campaign-discover-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 18px; }
          .campaign-discover-section { padding: 34px 22px 40px; }
        }
        @media (max-width: 760px) {
          .campaign-discover-section { margin-top: 36px; padding: 30px 16px 38px; }
          .campaign-discover-heading { margin-bottom: 20px; font-size: 25px; }
        }

        @media (max-width: 560px) {
          .campaign-discover-grid { gap: 20px 12px; }
          .campaign-discover-media { border-radius: 12px; aspect-ratio: 1 / 1.05; }
          .campaign-discover-kicker { top: 14px; left: 12px; max-width: calc(100% - 24px); font-size: 9px; letter-spacing: .7px; }
          .campaign-discover-watermark { font-size: clamp(28px, 8vw, 48px); letter-spacing: -1px; }
          .campaign-discover-image { width: 94%; height: 68%; margin-top: 18px; }
          .campaign-discover-copy { padding: 12px 3px 0; }
          .campaign-discover-card h3 { font-size: 11px; line-height: 1.3; }
          .campaign-discover-card strong { margin-top: 7px; font-size: 18px; }
        }
        @media (max-width: 360px) {
          .campaign-discover-grid { grid-template-columns: minmax(0, 1fr); }
        }

        @media (max-width: 760px) {
          .campaign-header { padding: 15px 5%; }
          .brand-logo { font-size: 17px; }
          .hero { padding: 28px 6% 32px; }
          .hero.has-image { min-height: 330px; padding: 38px 6%; }
          .hero.has-image .hero-background--desktop { display: none; }
          .hero.has-image .hero-background--mobile { display: block; }
          /* Keep the complete mobile artwork visible instead of cropping its sides. */
          .hero.has-image .hero-background--mobile { background: #2a2022; }
          .hero.has-image .hero-background--mobile img { object-fit: contain; object-position: center center; }
          .hero.has-image:not(:has(.hero-background--mobile)) .hero-background--desktop { display: block; }
          /* Fallback to the full desktop artwork on mobile when no mobile-specific image exists. */
          .hero.has-image:not(:has(.hero-background--mobile)) .hero-background--desktop { background: #2a2022; }
          .hero.has-image:not(:has(.hero-background--mobile)) .hero-background--desktop img { object-fit: contain; object-position: center center; }
          .hero.has-image { min-height: clamp(470px, 125vw, 620px); padding: 48px 7% 56px; }
          .hero.has-image .eyebrow { font-size: 10px; letter-spacing: 2px; line-height: 1.5; }
          .hero.has-image h1 { max-width: 100%; margin: 18px auto; font-size: clamp(30px, 8.5vw, 40px); line-height: 1.12; overflow-wrap: anywhere; }
          .hero.has-image p { max-width: 32rem; font-size: 14px; line-height: 1.65; }
          .hero.has-image .hero-button { margin-top: 24px; padding: 14px 28px; }
          .hero.split-hero { min-height: 300px; }

          .hero h1 {
            font-size: clamp(30px, 9vw, 43px);
          }

          .hero p { font-size: 14px; }
          .main-content { padding: 28px 5%; }

          .product-grid {
            grid-template-columns: 1fr;
            gap: 33px;
          }

          .product-info h2 { font-size: 31px; }
          .price { font-size: 29px; }

          .feature-section {
            margin-top: 45px;
            padding: 48px 5%;
          }

          .feature-grid {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .feature-card { padding: 23px; }

          .trust-section {
            grid-template-columns: 1fr;
            margin: 45px auto;
            gap: 12px;
          }

          .thumbnails { gap: 7px; }

          .mobile-buy {
            display: block;
            position: fixed;
            z-index: 30;
            bottom: 0;
            left: 0;
            right: 0;
            padding: 12px 15px calc(12px + env(safe-area-inset-bottom));
            background: rgba(255,255,255,.96);
            border-top: 1px solid #eee;
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            box-shadow: 0 -7px 25px rgba(0,0,0,.045);
            animation: luxuryFadeUp .45s ease both;
          }

          .mobile-buy button {
            width: 100%;
            padding: 16px;
            border: 0;
            border-radius: 8px;
            background: var(--luxury-red);
            color: white;
            font-weight: 900;
            font-size: 15px;
            box-shadow: 0 7px 18px rgba(181,31,50,.17);
            transition:
              transform .25s ease,
              background .25s ease;
          }

          .mobile-buy button:active:not(:disabled) {
            transform: scale(.98);
          }

          .mobile-buy button:disabled { opacity: .5; }
          .campaign-footer { padding-bottom: 105px; }
        }

        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }

          *,
          *::before,
          *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }

          .reveal {
            opacity: 1;
            transform: none;
          }
        }
      `}</style>

      {/* HEADER */}

      <div className="announcement" style={{ background: '#88001B', color: '#ffffff' }}>
        CASH ON DELIVERY ALL OVER BANGLADESH
      </div>
      <SiteHeader brandName={brandName} logoUrl={logoUrl} />

      {/* HERO SECTION */}

      <section className={`hero ${heroImageUrl ? 'has-image' : ''} ${heroStyle === 'SPLIT' ? 'split-hero' : ''} hero-${heroHeight.toLowerCase()} align-${heroAlignment.toLowerCase()} overlay-${heroOverlay.toLowerCase()}`}>
        {heroImageUrl && (
          <div className="hero-background hero-background--desktop" aria-hidden="true">
            <img src={heroImageUrl} alt="" />
          </div>
        )}
        {mobileHeroImageUrl && (
          <div className="hero-background hero-background--mobile" aria-hidden="true">
            <img src={mobileHeroImageUrl} alt="" />
          </div>
        )}
        {heroEyebrow && <div className="eyebrow">{heroEyebrow}</div>}

        <h1>{heroTitle}</h1>

        <p>{heroSubtitle}</p>

        <a href="#order" className="hero-button">
          {buttonText}
        </a>
      </section>

      {/* PRODUCT SECTION */}

      <section className="main-content" id="order">
        <div className="product-grid">
          {/* PRODUCT GALLERY */}

          <div className="reveal">
            {selectedImage ? (
              <div
                className="gallery-main"
                onClick={() => setShowZoom(true)}
              >
                <img
                  key={selectedImage}
                  src={selectedImage}
                  alt={product.name}
                />
              </div>
            ) : (
              <div className="gallery-main" />
            )}

            <div className="thumbnails">
              {images.slice(0, 5).map((image, index) => (
                <button
                  type="button"
                  key={`${image}-${index}`}
                  className={`thumb ${
                    activeImage === index ? 'active' : ''
                  }`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`ছবি ${index + 1}`}
                >
                  <img
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* PRODUCT DETAILS */}

          <div className="product-info">
            <div className="category-label">
              {product.categoryName}
            </div>

            <h2>{product.name}</h2>

            {/* DISCOUNT PRICE */}

            <div className="price">
              {money(product.price)}

              {hasDiscount && (
                <>
                  <span className="old-price">
                    {money(product.compareAtPrice!)}
                  </span>

                  <span className="discount-badge">
                    {discountPercent}% OFF
                  </span>
                </>
              )}
            </div>

            {hasDiscount && (
              <div className="saving-text">
                🎉 আপনি সাশ্রয় করছেন {money(discountAmount)}
              </div>
            )}

            <p className="description">
              {product.description || heroSubtitle}
            </p>

            {product.stock > 0 ? (
              <p style={{ color: '#16844a', fontWeight: 800 }}>
                ✓ স্টকে আছে
              </p>
            ) : (
              <p style={{ color: '#b51f32', fontWeight: 800 }}>
                বর্তমানে স্টকে নেই
              </p>
            )}

            {/* SIZE SELECTION */}

            {product.sizes.length > 0 && (
              <div style={{ marginTop: 25 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  <span className="section-label">
                    আপনার সাইজ নির্বাচন করুন
                  </span>

                  <button
                    type="button"
                    className="guide-button"
                    onClick={() => setShowSizeGuide(true)}
                  >
                    Size Guide
                  </button>
                </div>

                <div className="size-list">
                  {product.sizes.map((size) => (
                    <button
                      type="button"
                      key={size}
                      className={`size-button ${
                        selectedSize === size ? 'selected' : ''
                      }`}
                      onClick={() => setSelectedSize(size)}
                      aria-pressed={selectedSize === size}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* QUANTITY */}

            <div className="quantity-row">
              <span className="section-label">পরিমাণ:</span>

              <button
                type="button"
                aria-label="পরিমাণ কমান"
                onClick={() =>
                  setQuantity((value) => Math.max(1, value - 1))
                }
              >
                −
              </button>

              <strong>{quantity}</strong>

              <button
                type="button"
                aria-label="পরিমাণ বাড়ান"
                onClick={() =>
                  setQuantity((value) =>
                    Math.min(product.stock, value + 1)
                  )
                }
              >
                +
              </button>
            </div>

            {/* BUY NOW */}

            <button
              type="button"
              className="action-button buy-button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(true)}
            >
              {buttonText}
            </button>

            {/* ADD TO CART */}

            <button
              type="button"
              className="action-button cart-button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(false)}
            >
              Cart-এ যোগ করুন
            </button>

            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="action-button whatsapp-button"
              >
                ORDER ON WHATSAPP
              </a>
            ) : (
              <button
                type="button"
                className="action-button whatsapp-button"
                disabled
                title="Set NORASHA_WHATSAPP_NUMBER to enable WhatsApp orders"
              >
                ORDER ON WHATSAPP
              </button>
            )}

            {message && (
              <div className="message" role="status">
                {message}
              </div>
            )}

            {/* DELIVERY */}

            <div className="delivery-box">
              <strong>🚚 ডেলিভারি চার্জ</strong>
              <br />
              ঢাকা শহরের ভিতরে: ৳70
              <br />
              ঢাকার বাইরে: ৳120
              <br />
              <strong>💳 Cash on Delivery সুবিধা</strong>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCT FEATURES */}

      <section className="feature-section">
        <div className="feature-inner">
          <h2 className="reveal">প্রোডাক্টের বিস্তারিত</h2>

          <div className="feature-grid">
            <div className="feature-card reveal">
              <h3>Material</h3>
              <p>
                {productDetails.material ||
                  'প্রিমিয়াম কোয়ালিটির উপকরণ।'}
              </p>
            </div>

            <div className="feature-card reveal reveal-delay-1">
              <h3>Design</h3>
              <p>
                {productDetails.design ||
                  'আধুনিক ও আকর্ষণীয় ডিজাইন।'}
              </p>
            </div>

            <div className="feature-card reveal reveal-delay-2">
              <h3>Comfort</h3>
              <p>
                {productDetails.comfort ||
                  'প্রতিদিনের ব্যবহারে আরামদায়ক।'}
              </p>
            </div>

            <div className="feature-card reveal">
              <h3>Sole</h3>
              <p>
                {productDetails.sole || 'টেকসই সোল।'}
              </p>
            </div>

            <div className="feature-card reveal reveal-delay-1">
              <h3>Quality</h3>
              <p>
                {productDetails.quality ||
                  'যত্নসহকারে নির্বাচিত পণ্য।'}
              </p>
            </div>

            <div className="feature-card reveal reveal-delay-2">
              <h3>NORASHA Promise</h3>
              <p>
                অর্ডারের আগে প্রয়োজনীয় তথ্য যাচাই করে নিন।
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST SECTION */}

      <section className="trust-section">
        <div className="trust-card reveal">
          <strong>🚚 ডেলিভারি সুবিধা</strong>
          <span>সারা বাংলাদেশে ডেলিভারি</span>
        </div>

        <div className="trust-card reveal reveal-delay-1">
          <strong>💳 Cash on Delivery</strong>
          <span>পণ্য হাতে পেয়ে মূল্য পরিশোধ</span>
        </div>

        <div className="trust-card reveal reveal-delay-2">
          <strong>☎ Customer Support</strong>
          <span>প্রয়োজনে আমাদের সঙ্গে যোগাযোগ করুন</span>
        </div>
      </section>

      {/* DISCOVER MORE / RELATED PRODUCTS */}
      {relatedProducts.length > 0 && (
        <section className="campaign-discover-section" aria-labelledby="campaign-discover-title">
          <p className="campaign-discover-eyebrow">DISCOVER MORE</p>
          <h2 id="campaign-discover-title" className="campaign-discover-heading">You May Also Like</h2>
          <div className="campaign-discover-grid">
            {relatedProducts.map((item) => (
              <a key={item.id} href={`/product/${item.slug}`} className="campaign-discover-card">
                <div className="campaign-discover-media">
                  <span className="campaign-discover-kicker">NORASHA COLLECTION</span>
                  <span className="campaign-discover-watermark" aria-hidden="true">NORASHA</span>
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} loading="lazy" className="campaign-discover-image" />
                  ) : (
                    <div className="campaign-discover-placeholder">N</div>
                  )}
                </div>
                <div className="campaign-discover-copy">
                  <h3>{item.name}</h3>
                  <strong>{money(item.price)}</strong>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* FOOTER */}

      <SiteFooter
        brandName={brandName}
        logoUrl={logoUrl}
        footerText={footerText}
        contactEmail={contactEmail}
        contactAddress={contactAddress}
      />

      {/* SIZE GUIDE MODAL */}

      {product.sizes.length > 0 && showSizeGuide && (
        <div
          className="modal-backdrop"
          onClick={() => setShowSizeGuide(false)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-guide-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="close-button"
              aria-label="বন্ধ করুন"
              onClick={() => setShowSizeGuide(false)}
            >
              ✕
            </button>

            <h2 id="size-guide-title">
              {sizeGuide.title || 'Size Guide'}
            </h2>

            <p>
              {sizeGuide.description ||
                'আপনার পায়ের সঠিক মাপ অনুযায়ী উপলব্ধ সাইজ নির্বাচন করুন। সাইজ নিয়ে নিশ্চিত না হলে অর্ডারের আগে আমাদের সঙ্গে যোগাযোগ করুন।'}
            </p>

            <strong>উপলব্ধ সাইজ:</strong>

            <p>{product.sizes.join('  ·  ')}</p>
          </div>
        </div>
      )}

      {/* IMAGE ZOOM MODAL */}

      {showZoom && selectedImage && (
        <div
          className="modal-backdrop"
          onClick={() => setShowZoom(false)}
        >
          <img
            className="zoom-image"
            src={selectedImage}
            alt={product.name}
          />
        </div>
      )}

      {/* MOBILE STICKY BUY BUTTON */}

      <div className="mobile-buy">
        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={() => addToCart(true)}
        >
          {buttonText} · {money(product.price)}
          {hasDiscount && ` · ${discountPercent}% OFF`}
        </button>
      </div>
    </main>
  );
}
