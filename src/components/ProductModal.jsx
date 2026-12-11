import { useContext, useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { StoreContext } from '../context/storeContextValue';
import {
  MessageSquare,
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  Share2,
  CheckCircle2,
  ShoppingCart,
  Zap,
  Heart,
  Truck,
  MapPin,
  ShieldCheck,
  RefreshCw,
  Plus,
  Minus
} from 'lucide-react';
import ProductCard from './ProductCard';

export default function ProductModal({ product, onClose, onSelectProduct }) {
  const {
    settings,
    products,
    orderProductViaWhatsapp,
    addToCart,
    buyNowProduct,
    toggleWishlist,
    isInWishlist,
    getCartQty,
    deliveryPincode,
    setDeliveryPincode,
    calculateShippingDetails,
    showToast
  } = useContext(StoreContext);
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [selectedQty, setSelectedQty] = useState(1);
  const [pinInput, setPinInput] = useState(deliveryPincode || '');

  // Desktop Amazon-style hover lens + side zoom panel
  const [isHoverZoom, setIsHoverZoom] = useState(false);
  const [hoverPos, setHoverPos] = useState({ x: 50, y: 50 });
  const [canHoverZoom, setCanHoverZoom] = useState(false);

  // Fullscreen Lightbox with multi-level zoom + drag pan + pinch zoom
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0, originX: 0, originY: 0 });
  const pinchStartDistRef = useRef(null);
  const pinchStartScaleRef = useRef(1);
  const thumbnailsRef = useRef(null);

  const images = product
    ? (product.imageUrls && product.imageUrls.length > 0
      ? product.imageUrls
      : (product.imageUrl ? [product.imageUrl] : []))
    : [];

  const safeImgIndex = images.length > 0 ? Math.min(activeImgIndex, images.length - 1) : 0;
  const activeImage = images[safeImgIndex] || '';

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 993px)');
    const updateMatch = () => setCanHoverZoom(mq.matches);
    updateMatch();
    mq.addEventListener('change', updateMatch);
    return () => mq.removeEventListener('change', updateMatch);
  }, []);

  const resetLightboxZoom = useCallback(() => {
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  const goNext = useCallback(() => {
    if (images.length <= 1) return;
    resetLightboxZoom();
    setActiveImgIndex((prev) => (prev + 1) % images.length);
  }, [images.length, resetLightboxZoom]);

  const goPrev = useCallback(() => {
    if (images.length <= 1) return;
    resetLightboxZoom();
    setActiveImgIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length, resetLightboxZoom]);

  const selectImage = (idx) => {
    resetLightboxZoom();
    setActiveImgIndex(idx);
  };

  const openLightbox = () => {
    resetLightboxZoom();
    setIsHoverZoom(false);
    setIsLightboxOpen(true);
  };

  const closeLightbox = useCallback(() => {
    resetLightboxZoom();
    setIsLightboxOpen(false);
  }, [resetLightboxZoom]);

  useEffect(() => {
    if (isLightboxOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isLightboxOpen]);

  useEffect(() => {
    const handleKey = (e) => {
      if (!isLightboxOpen) return;
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'Escape') closeLightbox();
      if (e.key === '+' || e.key === '=') {
        setZoomScale((s) => Math.min(4, +(s + 0.5).toFixed(2)));
      }
      if (e.key === '-') {
        setZoomScale((s) => {
          const next = Math.max(1, +(s - 0.5).toFixed(2));
          if (next === 1) setPanOffset({ x: 0, y: 0 });
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isLightboxOpen, goNext, goPrev, closeLightbox]);

  useEffect(() => {
    if (thumbnailsRef.current) {
      const activeTh = thumbnailsRef.current.children[safeImgIndex];
      if (activeTh) {
        activeTh.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }, [safeImgIndex]);

  if (!product) return null;

  const isAvailable = product.inStock !== false;
  const savedInWishlist = isInWishlist(product.id);
  const currentInCartQty = getCartQty(product.id);

  // Split multi-line descriptions cleanly into specification rows
  const specLines = (product.description || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Similar products in same category
  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  const handleCheckPincode = (e) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      showToast('Enter a valid 6-digit pincode (e.g. 400092)');
      return;
    }
    setDeliveryPincode(cleaned);
    showToast(`Delivery check updated for ${cleaned}`);
  };

  const getPincodeEstimate = (pin) => {
    if (!pin) return 'Enter pincode to see distance-based shipping from Borivali West (400092) or Free Store Pickup';
    const isIntl = pin.toLowerCase() === 'intl';
    const details = calculateShippingDetails(
      (Number(product.price) || 0) * selectedQty,
      'courier',
      { pincode: isIntl ? '' : pin, country: isIntl ? 'International' : 'India' }
    );
    if (!details.ready) return 'Enter a valid 6-digit Indian pincode to see exact courier charge.';
    if (details.distanceKm) {
      return `${details.area} (~${details.distanceKm} km from Borivali West) • Delivery: ${settings.currency || '₹'}${details.fee} (actual distance charge, zero extra markup)`;
    }
    return `${details.zone} • Shipping: ${details.fee === 0 ? 'Free' : `${settings.currency || '₹'}${details.fee}`}`;
  };

  // Main gallery touch swipe (when not zoomed)
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
      if (dx < 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  // Desktop Amazon-style hover lens tracking
  const hoverZoomEnabled = settings.showHoverZoom !== false;

  const handleMouseEnter = () => {
    if (canHoverZoom && hoverZoomEnabled && activeImage) {
      setIsHoverZoom(true);
    }
  };

  const handleMouseMove = (e) => {
    if (!canHoverZoom || !hoverZoomEnabled) return;
    if (!isHoverZoom) setIsHoverZoom(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setHoverPos({ x, y });
  };

  const handleMouseLeave = () => {
    setIsHoverZoom(false);
  };

  // Lightbox zoom controls & pan/pinch handlers
  const handleZoomIn = (e) => {
    e?.stopPropagation();
    setZoomScale((s) => Math.min(4, +(s + 0.75).toFixed(2)));
  };

  const handleZoomOut = (e) => {
    e?.stopPropagation();
    setZoomScale((s) => {
      const next = Math.max(1, +(s - 0.75).toFixed(2));
      if (next === 1) setPanOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handleLightboxImageClick = (e) => {
    e.stopPropagation();
    if (isDragging) return;
    setZoomScale((s) => {
      if (s < 1.5) return 2.25;
      setPanOffset({ x: 0, y: 0 });
      return 1;
    });
  };

  const handleLightboxPointerDown = (e) => {
    if (zoomScale <= 1) return;
    e.preventDefault();
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      originX: panOffset.x,
      originY: panOffset.y
    };
    setIsDragging(true);
  };

  const handleLightboxPointerMove = (e) => {
    if (!isDragging || zoomScale <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPanOffset({
      x: dragStartRef.current.originX + dx,
      y: dragStartRef.current.originY + dy
    });
  };

  const handleLightboxPointerUp = () => {
    if (isDragging) {
      setTimeout(() => setIsDragging(false), 30);
    }
  };

  const handleLightboxTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartScaleRef.current = zoomScale;
    } else if (e.touches.length === 1) {
      if (zoomScale > 1) {
        dragStartRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          originX: panOffset.x,
          originY: panOffset.y
        };
      } else {
        touchStartX.current = e.touches[0].clientX;
        touchStartY.current = e.touches[0].clientY;
      }
    }
  };

  const handleLightboxTouchMove = (e) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextScale = Math.max(1, Math.min(4, +(pinchStartScaleRef.current * (dist / pinchStartDistRef.current)).toFixed(2)));
      setZoomScale(nextScale);
      if (nextScale === 1) setPanOffset({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && zoomScale > 1) {
      e.preventDefault();
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setPanOffset({
        x: dragStartRef.current.originX + dx,
        y: dragStartRef.current.originY + dy
      });
    }
  };

  const handleLightboxTouchEnd = (e) => {
    if (e.touches.length < 2) {
      pinchStartDistRef.current = null;
    }
    if (zoomScale === 1 && touchStartX.current !== null && e.changedTouches.length === 1) {
      handleTouchEnd(e);
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const handleShareProduct = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} at ${settings.storeName}`,
          url: shareUrl
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('✓ Product link copied!');
      }
    } catch {
      // User cancelled share sheet
    }
  };

  return (
    <>
      <div className="product-detail-container animate-fade">
        <div className="product-detail-topbar">
          <button className="back-to-shop-btn" onClick={onClose} aria-label="Back to products list">
            <ArrowLeft size={16} />
            <span>Back to Products</span>
          </button>

          {settings.showShareBtn !== false && (
            <button className="share-product-btn" onClick={handleShareProduct} title="Share this product">
              <Share2 size={15} />
              <span>Share</span>
            </button>
          )}
        </div>

        <div className="product-detail-grid amazon-style-grid">
          {/* ─── Left / Gallery Column (Amazon-style vertical thumbs + white studio stage) ─── */}
          <div className="product-detail-gallery-col">
            {images.length > 1 && (
              <div className="amazon-thumbs-rail" ref={thumbnailsRef}>
                {images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`amazon-thumb-btn ${idx === safeImgIndex ? 'active' : ''}`}
                    onMouseEnter={() => selectImage(idx)}
                    onClick={() => selectImage(idx)}
                    aria-label={`View photo ${idx + 1}`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      className="amazon-thumb-img"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="product-detail-stage-wrap">
              <div
                className="product-detail-main-img-container amazon-stage"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onMouseEnter={handleMouseEnter}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onClick={openLightbox}
              >
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={product.name}
                    className="product-detail-main-img"
                  />
                ) : (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No image available</div>
                )}

                {/* Desktop Amazon-style hover lens indicator */}
                {isHoverZoom && canHoverZoom && activeImage && (
                  <div
                    className="amazon-zoom-lens"
                    style={{
                      left: `${hoverPos.x}%`,
                      top: `${hoverPos.y}%`
                    }}
                  />
                )}

                {/* Prev/Next arrows */}
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="img-nav-btn img-nav-prev"
                      onClick={(e) => { e.stopPropagation(); goPrev(); }}
                      aria-label="Previous image"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      type="button"
                      className="img-nav-btn img-nav-next"
                      onClick={(e) => { e.stopPropagation(); goNext(); }}
                      aria-label="Next image"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}

                {/* Expand fullscreen button */}
                <button
                  type="button"
                  className="img-zoom-btn"
                  onClick={(e) => { e.stopPropagation(); openLightbox(); }}
                  title="Open HD fullscreen zoom"
                  aria-label="Open HD fullscreen image"
                >
                  <Maximize2 size={16} />
                </button>

                {/* Photo counter badge */}
                {images.length > 1 && (
                  <div className="img-count-pill">
                    {safeImgIndex + 1} / {images.length}
                  </div>
                )}

                {/* Dot indicators (mobile friendly) */}
                {images.length > 1 && (
                  <div className="img-dot-indicators" onClick={(e) => e.stopPropagation()}>
                    {images.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`img-dot ${idx === safeImgIndex ? 'active' : ''}`}
                        onClick={() => selectImage(idx)}
                        aria-label={`Go to image ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="amazon-zoom-caption">
                <ZoomIn size={13} />
                <span>{canHoverZoom ? 'Roll over image to zoom in • Click for HD view' : 'Swipe photos • Tap image to zoom HD'}</span>
              </div>
            </div>
          </div>

          {/* ─── Middle / Specs Column (with floating Amazon Hover Zoom Flyout on Desktop) ─── */}
          <div className="product-detail-details" style={{ position: 'relative' }}>
            {isHoverZoom && canHoverZoom && activeImage && (
              <div
                className="amazon-zoom-flyout"
                style={{
                  backgroundImage: `url(${activeImage})`,
                  backgroundPosition: `${hoverPos.x}% ${hoverPos.y}%`
                }}
              >
                <span className="amazon-zoom-flyout-badge">HD 2.5× Zoom</span>
              </div>
            )}

            <div className="ecom-detail-breadcrumb">
              <span>Home</span>
              <span>/</span>
              <span>{product.category}</span>
              <span>/</span>
              <span className="current">{product.name}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
              <span className="product-detail-category" style={{ marginBottom: 0 }}>{product.category}</span>
              <span className={`stock-pill ${isAvailable ? 'in' : 'out'}`}>
                <CheckCircle2 size={13} />
                <span>{isAvailable ? 'In Stock' : 'Out of Stock'}</span>
              </span>
            </div>

            <h1 className="product-detail-title">{product.name}</h1>

            <div className="product-detail-price-wrap">
              <span className="product-detail-price-label">Direct Shop Price</span>
              <div className="product-detail-price">
                {settings.currency || '₹'}{(Number(product.price) || 0).toLocaleString()}
              </div>
              <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Zero platform markup • Transparent pricing • Shipping shared upfront
              </span>
            </div>

            {/* Pincode Delivery Checker */}
            <div className="ecom-pincode-box">
              <div className="ecom-pincode-box-title">
                <MapPin size={15} />
                <span>Check Delivery &amp; Pickup</span>
              </div>
              <form onSubmit={handleCheckPincode} className="ecom-pincode-inline-form">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit pincode"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                />
                <button type="submit">Check</button>
              </form>
              <p className="ecom-pincode-status">{getPincodeEstimate(deliveryPincode)}</p>
            </div>

            <div className="product-detail-about">
              <span className="product-detail-about-title">Product Specifications &amp; Highlights</span>
              {specLines.length > 1 ? (
                <ul className="ecom-spec-list">
                  {specLines.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              ) : (
                <p className="product-detail-desc">{product.description}</p>
              )}
            </div>
          </div>

          {/* ─── Right / Amazon-Style Buy Box Column ─── */}
          <aside className="ecom-buybox">
            <div className="ecom-buybox-price">
              {settings.currency || '₹'}{(Number(product.price) || 0).toLocaleString()}
            </div>
            <div className="ecom-buybox-stock">
              <span className={isAvailable ? 'in' : 'out'}>
                {isAvailable ? 'In Stock — Ready to Dispatch' : 'Currently Out of Stock'}
              </span>
            </div>

            <div className="ecom-buybox-seller">
              <Truck size={15} />
              <span>
                Sold &amp; Fulfilled by <strong>{(settings.storeName || 'SACHIN NOVELTY').trim()}</strong>, Borivali West, Mumbai
              </span>
            </div>

            {isAvailable && (
              <div className="ecom-buybox-qty">
                <label>Quantity:</label>
                <div className="ecom-qty-control">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                  >
                    <Minus size={14} />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={selectedQty}
                    onChange={(e) => setSelectedQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  />
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setSelectedQty((q) => Math.min(999, q + 1))}
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            )}

            <div className="ecom-buybox-actions">
              <button
                type="button"
                className="btn ecom-btn-cart ecom-buybox-btn"
                disabled={!isAvailable}
                onClick={() => addToCart(product, selectedQty, true)}
              >
                <ShoppingCart size={18} />
                <span>
                  {currentInCartQty > 0
                    ? `Add ${selectedQty} More (${currentInCartQty} in Cart)`
                    : 'Add to Cart'}
                </span>
              </button>

              <button
                type="button"
                className="btn ecom-btn-buy ecom-buybox-btn"
                disabled={!isAvailable}
                onClick={() => buyNowProduct(product, selectedQty)}
              >
                <Zap size={18} />
                <span>Buy Now</span>
              </button>

              <button
                type="button"
                className={`btn btn-secondary ecom-buybox-btn ${savedInWishlist ? 'wishlist-active' : ''}`}
                onClick={() => toggleWishlist(product.id)}
              >
                <Heart size={16} fill={savedInWishlist ? 'currentColor' : 'none'} />
                <span>{savedInWishlist ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
              </button>
            </div>

            {settings.showQuickWhatsappOrder !== false && (
              <button
                type="button"
                onClick={() => orderProductViaWhatsapp(product)}
                className="ecom-buybox-whatsapp-link"
                disabled={!isAvailable}
              >
                <MessageSquare size={15} />
                <span>Need custom size? Ask on WhatsApp</span>
              </button>
            )}

            <div className="ecom-buybox-policies">
              <div>
                <ShieldCheck size={14} />
                <span>UPI, Bank Transfer &amp; Mumbai Store Pickup</span>
              </div>
              <div>
                <RefreshCw size={14} />
                <span>7-Day replacement for damaged/wrong item (No cash refunds)</span>
              </div>
            </div>
          </aside>
        </div>

        {/* ─── Related Products Strip ─── */}
        {relatedProducts.length > 0 && (
          <section className="ecom-related-section">
            <h3>More in {product.category}</h3>
            <div className="products-grid ecom-related-grid">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  onViewDetails={(p) => {
                    setActiveImgIndex(0);
                    setSelectedQty(1);
                    if (onSelectProduct) onSelectProduct(p);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ─── Fullscreen Amazon-Style HD Lightbox (Portaled to body for true viewport centering on mobile) ─── */}
      {isLightboxOpen && createPortal(
        <div
          className="lightbox-overlay"
          onClick={closeLightbox}
        >
          {/* Top toolbar */}
          <div className="lightbox-toolbar" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-zoom-controls">
              <button type="button" className="lightbox-tool-btn" onClick={handleZoomOut} disabled={zoomScale <= 1} title="Zoom Out (-)">
                <ZoomOut size={18} />
              </button>
              <span className="lightbox-zoom-level">{Math.round(zoomScale * 100)}%</span>
              <button type="button" className="lightbox-tool-btn" onClick={handleZoomIn} disabled={zoomScale >= 4} title="Zoom In (+)">
                <ZoomIn size={18} />
              </button>
              {zoomScale > 1 && (
                <button type="button" className="lightbox-tool-btn" onClick={resetLightboxZoom} title="Reset Zoom">
                  <RotateCcw size={16} />
                </button>
              )}
            </div>

            <button
              type="button"
              className="lightbox-close"
              onClick={closeLightbox}
              aria-label="Close lightbox"
            >
              <X size={24} />
            </button>
          </div>

          {/* Main Lightbox Stage */}
          <div
            className="lightbox-inner"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={handleLightboxPointerDown}
            onPointerMove={handleLightboxPointerMove}
            onPointerUp={handleLightboxPointerUp}
            onPointerCancel={handleLightboxPointerUp}
            onTouchStart={handleLightboxTouchStart}
            onTouchMove={handleLightboxTouchMove}
            onTouchEnd={handleLightboxTouchEnd}
            style={{ touchAction: zoomScale > 1 ? 'none' : 'pan-y' }}
          >
            <img
              src={activeImage}
              alt={product.name}
              className="lightbox-img"
              draggable={false}
              onClick={handleLightboxImageClick}
              style={{
                cursor: zoomScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
                transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.25, 1, 0.5, 1)',
                transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomScale})`
              }}
            />

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="lightbox-nav lightbox-prev"
                  onClick={(e) => { e.stopPropagation(); goPrev(); }}
                  aria-label="Previous image"
                >
                  <ChevronLeft size={26} />
                </button>
                <button
                  type="button"
                  className="lightbox-nav lightbox-next"
                  onClick={(e) => { e.stopPropagation(); goNext(); }}
                  aria-label="Next image"
                >
                  <ChevronRight size={26} />
                </button>
              </>
            )}
          </div>

          {/* Bottom thumbnails + counter in Lightbox */}
          <div className="lightbox-footer" onClick={(e) => e.stopPropagation()}>
            {images.length > 1 && (
              <div className="lightbox-thumbs">
                {images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`lightbox-thumb-btn ${idx === safeImgIndex ? 'active' : ''}`}
                    onClick={() => selectImage(idx)}
                  >
                    <img src={imgUrl} alt={`${product.name} preview ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
            <div className="lightbox-counter">
              {safeImgIndex + 1} / {images.length || 1} • {zoomScale > 1 ? 'Drag to inspect • Tap to reset' : 'Tap or pinch to zoom HD'}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
