
'use client';

import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type ProductGalleryProps = {
  images: string[];
  productName: string;
};

type ProductPurchasePanelProps = {
  productName: string;
  productId: string;
  productSlug: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  sizes: string[];
  images: string[];
  categoryName: string;
  description: string | null;
  sku: string | null;
  whatsappPhone: string;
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

const gold = '#88001B';
const cream = '#171717';
const lightGlass = 'rgba(255, 255, 255, 0.72)';

export default function ProductGallery({
  images,
  productName,
}: ProductGalleryProps) {
  const productImages = images.filter(Boolean);

  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);

  const pinchStartDistance = useRef(0);
  const pinchStartScale = useRef(1);

  const safeActiveImage = Math.min(
    activeImage,
    Math.max(productImages.length - 1, 0)
  );

  const currentImage = productImages[safeActiveImage];

  function resetZoom() {
    setZoomScale(1);
    pinchStartDistance.current = 0;
    pinchStartScale.current = 1;
  }

  function changeImage(direction: number) {
    if (productImages.length <= 1) return;

    setActiveImage((current) =>
      (current + direction + productImages.length) %
      productImages.length
    );

    resetZoom();
  }

  function closeLightbox() {
    setLightboxOpen(false);
    resetZoom();
  }

  function getTouchDistance(touches: React.TouchList) {
    const first = touches[0];
    const second = touches[1];

    if (!first || !second) return 0;

    return Math.hypot(
      first.clientX - second.clientX,
      first.clientY - second.clientY
    );
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length === 2) {
      pinchStartDistance.current = getTouchDistance(event.touches);
      pinchStartScale.current = zoomScale;
    }
  }

  function handleTouchMove(event: TouchEvent<HTMLDivElement>) {
    if (
      event.touches.length === 2 &&
      pinchStartDistance.current > 0
    ) {
      event.preventDefault();

      const distance = getTouchDistance(event.touches);

      const nextScale =
        (distance / pinchStartDistance.current) *
        pinchStartScale.current;

      setZoomScale(Math.min(3, Math.max(1, nextScale)));
    }
  }

  function handleTouchEnd() {
    pinchStartDistance.current = 0;
    pinchStartScale.current = zoomScale;
  }

  useEffect(() => {
    if (!lightboxOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeLightbox();
      if (event.key === 'ArrowRight') changeImage(1);
      if (event.key === 'ArrowLeft') changeImage(-1);
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen]);

  return (
    <div style={{ width: '100%', minWidth: 0 }}>
      {/* Main Product Image */}
      <div
        onClick={() => {
          if (currentImage) {
            resetZoom();
            setLightboxOpen(true);
          }
        }}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 480,
          margin: '0 auto',
          aspectRatio: '1 / 1',
          background: '#fafafa',
          border: '1px solid #eeeeee',
          borderRadius: 10,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: currentImage ? 'zoom-in' : 'default',
        }}
      >
        {currentImage ? (
          <img
            src={currentImage}
            alt={productName}
            draggable={false}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
            }}
          />
        ) : (
          <span style={{ color: '#888' }}>
            No Product Image
          </span>
        )}

        {productImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                changeImage(-1);
              }}
              style={galleryArrowStyle}
              aria-label="Previous image"
            >
              ‹
            </button>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                changeImage(1);
              }}
              style={{
                ...galleryArrowStyle,
                left: 'auto',
                right: 12,
              }}
              aria-label="Next image"
            >
              ›
            </button>
          </>
        )}

        {currentImage && (
          <span
            style={{
              position: 'absolute',
              bottom: 12,
              right: 12,
              padding: '7px 11px',
              background: 'rgba(0,0,0,0.75)',
              color: gold,
              borderRadius: 5,
              fontSize: 11,
            }}
          >
            ⛶ View Full Image
          </span>
        )}
      </div>

      {/* Horizontal Thumbnail Images */}
      {productImages.length > 1 && (
        <div
          style={{
            width: '100%',
            maxWidth: 480,
            margin: '14px auto 0',
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: 9,
          }}
        >
          {productImages.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveImage(index)}
              aria-pressed={safeActiveImage === index}
              style={{
                minWidth: 0,
                aspectRatio: '1 / 1',
                padding: 3,
                background: '#fafafa',
                border:
                  safeActiveImage === index
                    ? `2px solid ${gold}`
                    : '1px solid #383838',
                borderRadius: 6,
                overflow: 'hidden',
                cursor: 'pointer',
              }}
            >
              <img
                src={image}
                alt={`${productName} ${index + 1}`}
                draggable={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Image Viewer */}
      {lightboxOpen && currentImage && (
        <div
          onClick={closeLightbox}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0,0,0,0.97)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 15,
          }}
        >
          <button
            type="button"
            onClick={closeLightbox}
            style={{
              position: 'absolute',
              top: 18,
              right: 20,
              zIndex: 5,
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: '#222',
              color: '#fff',
              border: '1px solid #555',
              fontSize: 25,
              cursor: 'pointer',
            }}
            aria-label="Close image viewer"
          >
            ×
          </button>

          <div
            style={{
              position: 'absolute',
              top: 25,
              left: 20,
              color: gold,
              fontSize: 13,
            }}
          >
            {safeActiveImage + 1} / {productImages.length}
          </div>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              changeImage(-1);
            }}
            style={{
              ...galleryArrowStyle,
              position: 'absolute',
              left: 12,
              zIndex: 5,
            }}
            aria-label="Previous image"
          >
            ‹
          </button>

          <div
            onClick={(event) => event.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
              width: 'min(85vw, 900px)',
              height: 'min(80vh, 800px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              touchAction: 'none',
            }}
          >
            <img
              src={currentImage}
              alt={productName}
              draggable={false}
              style={{
                width: '100%',
                height: '100%',
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                transform: `scale(${zoomScale})`,
                transition: 'transform 0.08s ease-out',
                pointerEvents: 'none',
              }}
            />
          </div>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              changeImage(1);
            }}
            style={{
              ...galleryArrowStyle,
              position: 'absolute',
              left: 'auto',
              right: 12,
              zIndex: 5,
            }}
            aria-label="Next image"
          >
            ›
          </button>

          {/* Zoom Controls */}
          <div
            style={{
              position: 'absolute',
              bottom: 20,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 9,
              padding: '8px 12px',
              background: 'rgba(20,20,20,0.9)',
              borderRadius: 8,
            }}
          >
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setZoomScale((value) =>
                  Math.max(1, value - 0.25)
                );
              }}
              style={zoomButtonStyle}
              aria-label="Zoom out"
            >
              −
            </button>

            <span style={{ color: gold, fontSize: 12 }}>
              {Math.round(zoomScale * 100)}%
            </span>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setZoomScale((value) =>
                  Math.min(3, value + 0.25)
                );
              }}
              style={zoomButtonStyle}
              aria-label="Zoom in"
            >
              +
            </button>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                resetZoom();
              }}
              style={zoomButtonStyle}
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProductPurchasePanel({
  productName,
  productId,
  productSlug,
  price,
  compareAtPrice,
  stock,
  sizes,
  images,
  categoryName,
  description,
  sku,
  whatsappPhone,
}: ProductPurchasePanelProps) {
  const router = useRouter();

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [actionLoading, setActionLoading] = useState<'cart' | 'checkout' | null>(null);

  const hasDiscount =
    compareAtPrice !== null &&
    compareAtPrice !== undefined &&
    compareAtPrice > price;

  const discountPercent = hasDiscount
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

  const normalizedWhatsApp = whatsappPhone.replace(/\D/g, '').replace(/^0/, '880');
  const whatsappMessage = [
    `Hello NORASHA, I would like to order: ${productName}`,
    `Price: Tk ${price}`,
    `Quantity: ${quantity}`,
    selectedSize ? `Size: ${selectedSize}` : '',
    `Product: https://norashalife.com/product/${productSlug}`,
  ].filter(Boolean).join('\n');
  const whatsappHref = normalizedWhatsApp
    ? `https://wa.me/${normalizedWhatsApp}?text=${encodeURIComponent(whatsappMessage)}`
    : '';

  async function addProduct(goToCheckout: boolean) {
    if (actionLoading) return;

    setMessage('');

    if (stock < 1) {
      setMessage('Sorry, this product is out of stock.');
      return;
    }

    if (sizes.length > 0 && !selectedSize) {
      setMessage('Please select a size first.');
      return;
    }

    if (quantity > stock) {
      setMessage(`Only ${stock} items are available.`);
      return;
    }

    setActionLoading(goToCheckout ? 'checkout' : 'cart');

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 150));

      const saved = JSON.parse(
        localStorage.getItem('styletech-cart') || '[]'
      );

      const cart: CartItem[] = Array.isArray(saved) ? saved : [];
      const size = sizes.length > 0 ? selectedSize : null;

      const existingIndex = cart.findIndex(
        (item) =>
          item.productId === productId &&
          item.size === size
      );

      if (existingIndex >= 0) {
        const newQuantity =
          cart[existingIndex].quantity + quantity;

        if (newQuantity > stock) {
          setMessage(`Only ${stock} items are available.`);
          setActionLoading(null);
          return;
        }

        cart[existingIndex] = {
          ...cart[existingIndex],
          quantity: newQuantity,
          stock,
          price,
          name: productName,
          image: images[0] || '',
          productSlug,
        };
      } else {
        cart.push({
          productId,
          productSlug,
          name: productName,
          price,
          image: images[0] || '',
          size,
          quantity,
          stock,
        });
      }

      localStorage.setItem('styletech-cart', JSON.stringify(cart));

      window.dispatchEvent(
        new Event('styletech-cart-updated')
      );

      if (goToCheckout) {
        router.push('/checkout');
      } else {
        setMessage('✓ Successfully added to your cart!');
        setActionLoading(null);
      }
    } catch {
      setMessage('Unable to update cart. Please try again.');
      setActionLoading(null);
    }
  }

  return (
    <div
      style={{
        width: '100%',
        minWidth: 0,
        color: '#171717',
        padding: '8px 0',
      }}
    >
      <p
        style={{
          color: gold,
          fontSize: 12,
          letterSpacing: 2,
          textTransform: 'uppercase',
          marginBottom: 12,
        }}
      >
        {categoryName}
      </p>

      <h1
        style={{
          color: '#171717',
          fontSize: 'clamp(23px, 3vw, 34px)',
          fontFamily: 'Playfair Display, Georgia, serif',
          lineHeight: 1.35,
          fontWeight: 700,
          margin: 0,
        }}
      >
        {productName}
      </h1>

      {/* Price */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginTop: 18,
        }}
      >
        <span style={{ color: '#111111', fontSize: 26, fontWeight: 800 }}>
          ৳{price.toLocaleString('en-IN')}
        </span>

        {hasDiscount && (
          <>
            <span
              style={{
                color: '#999',
                fontSize: 16,
                textDecoration: 'line-through',
              }}
            >
              ৳{compareAtPrice.toLocaleString('en-IN')}
            </span>

            <span
              style={{
                background: gold,
                color: '#090909',
                padding: '5px 9px',
                fontSize: 11,
                fontWeight: 800,
                borderRadius: 4,
              }}
            >
              {discountPercent}% OFF
            </span>
          </>
        )}
      </div>

      <div
        style={{
          borderTop: '1px solid #eadde0',
          margin: '23px 0',
        }}
      />

      {/* Description */}
      {description && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ color: '#171717', fontSize: 15, marginBottom: 8 }}>
            Product Details
          </h3>

          <p
            style={{
              color: '#6d6264',
              fontSize: 13,
              lineHeight: 1.8,
              whiteSpace: 'pre-line',
            }}
          >
            {description}
          </p>
        </div>
      )}

      {/* Size Selection */}
      {sizes.length > 0 && (
        <div style={{ marginBottom: 25 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 12,
            }}
          >
            <h3 style={{ color: '#171717', fontSize: 15 }}>
              Select Size
            </h3>

            <span style={{ color: '#999', fontSize: 12 }}>
              {selectedSize
                ? `Selected: ${selectedSize}`
                : 'Choose your preferred size'}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
            {sizes.map((size) => {
              const selected = selectedSize === size;

              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    setSelectedSize(size);
                    setMessage('');
                  }}
                  style={{
                    minWidth: 48,
                    padding: '12px 14px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    fontWeight: 700,
                    color: '#171717',
                    background: selected ? '#f6e8eb' : lightGlass,
                    border: selected
                      ? `2px solid ${gold}`
                      : '1px solid #d8c4c9',
                  }}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={{ color: '#171717', fontSize: 15, marginBottom: 12 }}>
          Quantity
        </h3>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 18,
            border: '1px solid #e5e5e5',
            background: lightGlass,
            backdropFilter: 'blur(10px)',
            padding: '5px 12px',
            borderRadius: 5,
          }}
        >
          <button
            type="button"
            onClick={() =>
              setQuantity((value) => Math.max(1, value - 1))
            }
            disabled={quantity <= 1}
            style={quantityButtonStyle}
          >
            −
          </button>

          <strong style={{ color: cream }}>{quantity}</strong>

          <button
            type="button"
            onClick={() =>
              setQuantity((value) => Math.min(stock, value + 1))
            }
            disabled={quantity >= stock}
            style={quantityButtonStyle}
          >
            +
          </button>
        </div>
      </div>

      {/* Stock */}
      <p
        style={{
          color: stock > 0 ? '#79c99b' : '#ef7777',
          fontSize: 13,
          marginBottom: 18,
        }}
      >
        {stock > 0 ? '✓ In Stock' : 'Out of Stock'}
      </p>

      {/* Purchase Buttons */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={() => addProduct(false)}
          disabled={stock < 1 || actionLoading !== null}
          style={{
            minWidth: 0,
            padding: '15px 5px',
            background: '#88001B',
            color: '#ffffff',
            border: '1px solid #88001B',
            borderRadius: 5,
            fontWeight: 800,
            fontSize: 11,
            cursor: stock > 0 && actionLoading === null ? 'pointer' : 'not-allowed',
            opacity: stock > 0 && actionLoading === null ? 1 : 0.5,
          }}
        >
          {actionLoading === 'cart' ? (
            <span className="purchase-loading">
              <span className="purchase-spinner" />
              ADDING...
            </span>
          ) : (
            'ADD TO CART'
          )}
        </button>

        <button
          type="button"
          onClick={() => addProduct(true)}
          disabled={stock < 1 || actionLoading !== null}
          style={{
            minWidth: 0,
            padding: '15px 5px',
            background: stock > 0 ? '#A6002B' : '#777777',
            color: '#ffffff',
            border: '1px solid #A6002B',
            borderRadius: 6,
            fontWeight: 900,
            fontSize: 12,
            letterSpacing: '0.45px',
            cursor: stock > 0 && actionLoading === null ? 'pointer' : 'not-allowed',
            opacity: stock > 0 ? 1 : 0.55,
            filter: 'none',
            boxShadow: stock > 0 ? '0 5px 14px rgba(166, 0, 43, 0.28)' : 'none',
            textShadow: 'none',
            transition: 'background 160ms ease, box-shadow 160ms ease, transform 160ms ease',
          }}
        >
          {actionLoading === 'checkout' ? (
            <span className="purchase-loading">
              <span className="purchase-spinner" />
              PROCESSING...
            </span>
          ) : (
            'BUY NOW ↗'
          )}
        </button>
      </div>

      <div style={{ marginTop: 10 }}>
        {whatsappHref ? (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              width: '100%',
              minHeight: 50,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 9,
              padding: '14px 12px',
              background: '#159B68',
              color: '#fff',
              border: '1px solid #159B68',
              borderRadius: 5,
              fontWeight: 800,
              fontSize: 12,
              textDecoration: 'none',
            }}
          >
            ORDER ON WHATSAPP
          </a>
        ) : (
          <button
            type="button"
            disabled
            title="Set NORASHA_WHATSAPP_NUMBER to enable WhatsApp orders"
            style={{
              width: '100%',
              minHeight: 50,
              padding: '14px 12px',
              background: '#e7e1e2',
              color: '#776b6e',
              border: '1px solid #e0d5d8',
              borderRadius: 5,
              fontWeight: 800,
              fontSize: 12,
              cursor: 'not-allowed',
            }}
          >
            ORDER ON WHATSAPP
          </button>
        )}
      </div>

      <style jsx>{`
        .purchase-loading {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
        }

        .purchase-spinner {
          width: 12px;
          height: 12px;
          border: 2px solid currentColor;
          border-right-color: transparent;
          border-radius: 50%;
          display: inline-block;
          animation: purchaseSpin 0.7s linear infinite;
        }

        @keyframes purchaseSpin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>

      {message && (
        <p
          role="status"
          style={{
            color: message.startsWith('✓') ? '#79c99b' : '#e5a66d',
            fontSize: 13,
            marginTop: 13,
          }}
        >
          {message}
        </p>
      )}

      {/* Delivery Information */}
      <div
        style={{
          borderTop: '1px solid #383838',
          borderBottom: '1px solid #eadde0',
          padding: '20px 0',
          marginTop: 25,
        }}
      >
        <p style={{ color: '#171717', fontSize: 14, fontWeight: 700 }}>
          🚚 Delivery Information
        </p>

        <p
          style={{
            color: '#aaa',
            fontSize: 13,
            lineHeight: 1.8,
            marginTop: 8,
          }}
        >
          Inside Dhaka: ৳70
          <br />
          Outside Dhaka: ৳120
        </p>

        <p
          style={{
            color: '#171717',
            fontSize: 14,
            fontWeight: 700,
            marginTop: 17,
          }}
        >
          ✓ Cash on Delivery
        </p>

        <p style={{ color: '#aaa', fontSize: 13, marginTop: 6 }}>
          Pay when your product arrives.
        </p>
      </div>

      {sku && (
        <p style={{ color: '#888', fontSize: 12, marginTop: 16 }}>
          SKU: {sku}
        </p>
      )}

      <Link
        href="/"
        style={{
          display: 'inline-block',
          color: gold,
          fontSize: 13,
          marginTop: 22,
          textDecoration: 'underline',
          textUnderlineOffset: 4,
        }}
      >
        Continue Shopping
      </Link>
    </div>
  );
}

/* Gallery Arrow Style */
const galleryArrowStyle = {
  position: 'absolute' as const,
  left: 12,
  top: '50%',
  transform: 'translateY(-50%)',
  width: 38,
  height: 38,
  borderRadius: '50%',
  background: 'rgba(0,0,0,0.8)',
  color: gold,
  border: '1px solid #665333',
  fontSize: 25,
  cursor: 'pointer',
};

/* Zoom Button Style - Fixed */
const zoomButtonStyle = {
  background: '#222',
  color: gold,
  border: '1px solid #665333',
  borderRadius: 5,
  padding: '6px 13px',
  fontSize: 13,
  cursor: 'pointer',
};

/* Quantity Button Style */
const quantityButtonStyle = {
  width: 32,
  height: 32,
  background: '#ffffff',
  color: '#171717',
  border: '1px solid #dddddd',
  backdropFilter: 'blur(10px)',
  borderRadius: 5,
  fontSize: 19,
  cursor: 'pointer',
};
