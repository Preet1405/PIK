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
  CheckCircle2
} from 'lucide-react';

export default function ProductModal({ product, onClose }) {
  const { settings, orderProductViaWhatsapp, showToast } = useContext(StoreContext);
  const [activeImgIndex, setActiveImgIndex] = useState(0);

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

          {/* ─── Right / Details Column (with floating Amazon Hover Zoom Flyout on Desktop) ─── */}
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

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              <span className="product-detail-category" style={{ marginBottom: 0 }}>{product.category}</span>
              <span className={`stock-pill ${product.inStock ? 'in' : 'out'}`}>
                <CheckCircle2 size={13} />
                <span>{product.inStock ? 'In Stock' : 'Out of Stock'}</span>
              </span>
            </div>

            <h1 className="product-detail-title">{product.name}</h1>

            <div className="product-detail-price-wrap">
              <span className="product-detail-price-label">Price</span>
              <div className="product-detail-price">
                {settings.currency}{(Number(product.price) || 0).toLocaleString()}
              </div>
              <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Transparent pricing • Zero hidden fees • Any delivery cost confirmed upfront
              </span>
            </div>

            <div className="product-detail-about">
              <span className="product-detail-about-title">About this item</span>
              <p className="product-detail-desc">{product.description}</p>
            </div>

            <div className="product-detail-action-wrap">
              <button
                onClick={() => orderProductViaWhatsapp(product)}
                className="btn btn-whatsapp"
                disabled={!product.inStock}
                style={{ width: '100%', display: 'flex', gap: '0.75rem', padding: '0.95rem 1.5rem', fontSize: '1rem', borderRadius: 'var(--radius-md)' }}
              >
                <MessageSquare size={20} />
                <span>{product.inStock ? 'Order this item on WhatsApp' : 'Currently Out of Stock'}</span>
              </button>
            </div>
          </div>
        </div>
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
