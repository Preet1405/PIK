import { useState, useContext, useEffect, useMemo } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { getSafeHttpUrl } from '../config/cloudConfig';
import { DEFAULT_SETTINGS } from '../context/storeDefaults';
import {
  ArrowRight,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
  RefreshCw,
  ShoppingBag,
  Eye
} from 'lucide-react';
import AppInstallModal from './AppInstallModal';

// Deterministic pure hash for stable per-visit random ordering without side-effects in render
function seededFraction(str, seed) {
  let hash = 2166136261 ^ Math.floor(seed * 1000000);
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

export default function Hero({ onOpenCatalog, onViewProduct }) {
  const { settings, products } = useContext(StoreContext);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [visitSeed] = useState(() => Math.random());
  const [activeSlide, setActiveSlide] = useState(0);

  // Build randomized showcase from the best in-stock catalog items with photos
  const showcaseSlides = useMemo(() => {
    const withPhotos = products.filter(
      (p) => Boolean(p.imageUrl || (Array.isArray(p.imageUrls) && p.imageUrls.length > 0))
    );
    const inStockPool = withPhotos.filter((p) => p.inStock !== false);
    const basePool = inStockPool.length > 0 ? inStockPool : withPhotos;

    return basePool
      .map((p) => {
        const imgs = Array.isArray(p.imageUrls) && p.imageUrls.length > 0
          ? p.imageUrls.filter(Boolean)
          : [p.imageUrl];
        const photoIdx = Math.floor(seededFraction(String(p.id || p.name || ''), visitSeed) * imgs.length);
        return {
          product: p,
          image: imgs[photoIdx] || imgs[0],
          sortRank: seededFraction(`${p.id}-${p.name}`, visitSeed + 0.37)
        };
      })
      .sort((a, b) => a.sortRank - b.sortRank);
  }, [products, visitSeed]);

  // Auto-rotate randomized best items every 4 seconds
  useEffect(() => {
    if (showcaseSlides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % showcaseSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [showcaseSlides.length]);

  const handleAppClick = (e) => {
    e.preventDefault();
    const safeApkUrl = getSafeHttpUrl(settings?.apkUrl);
    if (safeApkUrl) {
      window.open(safeApkUrl, '_blank', 'noopener,noreferrer');
    } else {
      setIsInstallModalOpen(true);
    }
  };

  const safeIndex = showcaseSlides.length > 0 ? activeSlide % showcaseSlides.length : 0;
  const currentItem = showcaseSlides.length > 0 ? showcaseSlides[safeIndex] : null;
  const currency = settings.currency || '₹';

  return (
    <>
      <section id="home" className="ecom-hero-section animate-fade">
        <div className="ecom-hero-banner ecom-hero-showcase-banner">
          <div className="ecom-hero-content">
            <h1 className="ecom-hero-title">{((settings.heroTitle || settings.storeName || 'SACHIN NOVELTY') + '').trim()}</h1>
            <p className="ecom-hero-subtitle">
              {(settings.heroSubtitle || DEFAULT_SETTINGS.heroSubtitle).trim()}
            </p>
            <p className="ecom-hero-desc">
              {settings.heroDescription && settings.heroDescription.trim()
                ? settings.heroDescription
                : settings.description && settings.description.trim() !== '🙏'
                  ? settings.description
                  : DEFAULT_SETTINGS.heroDescription}
            </p>

            <div className="ecom-hero-actions">
              <button
                type="button"
                className="btn btn-primary ecom-hero-cta"
                onClick={() => onOpenCatalog && onOpenCatalog()}
              >
                <ShoppingBag size={16} />
                <span>{(settings.heroCtaText || DEFAULT_SETTINGS.heroCtaText).trim()}</span>
                <ArrowRight size={16} />
              </button>
              {settings.showInstallAppBtn !== false && (
                <button type="button" onClick={handleAppClick} className="btn btn-secondary ecom-hero-app-btn">
                  <Smartphone size={16} />
                  <span>{(settings.heroAppBtnText || DEFAULT_SETTINGS.heroAppBtnText).trim()}</span>
                </button>
              )}
            </div>
          </div>

          {currentItem && (
            <div className="ecom-hero-showcase-col">
              <div
                className="ecom-hero-product-stage"
                onClick={() => onViewProduct && onViewProduct(currentItem.product)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && onViewProduct) onViewProduct(currentItem.product);
                }}
              >
                <div className="ecom-hero-stage-top">
                  <span className="ecom-hero-stage-kicker">Best Seller Spotlight</span>
                  <span className="ecom-hero-stage-cat">{currentItem.product.category}</span>
                </div>

                <div className="ecom-hero-stage-img-wrap">
                  <img
                    key={`${currentItem.product.id}-${safeIndex}`}
                    src={currentItem.image}
                    alt={currentItem.product.name}
                    className="animate-fade"
                    loading="eager"
                  />
                </div>

                <div className="ecom-hero-stage-footer">
                  <div className="ecom-hero-stage-meta">
                    <strong>{currentItem.product.name}</strong>
                    <span>{currency}{(Number(currentItem.product.price) || 0).toLocaleString()}</span>
                  </div>
                  <span className="ecom-hero-stage-view">
                    <Eye size={14} />
                    <span>View</span>
                  </span>
                </div>

                {showcaseSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="ecom-hero-arrow left"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSlide((prev) => (prev - 1 + showcaseSlides.length) % showcaseSlides.length);
                      }}
                      aria-label="Previous featured item"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="ecom-hero-arrow right"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSlide((prev) => (prev + 1) % showcaseSlides.length);
                      }}
                      aria-label="Next featured item"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}
              </div>

              {showcaseSlides.length > 1 && (
                <div className="ecom-hero-dots ecom-hero-showcase-dots">
                  {showcaseSlides.map((item, idx) => (
                    <button
                      key={item.product.id}
                      type="button"
                      className={`ecom-hero-dot ${idx === safeIndex ? 'active' : ''}`}
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Show ${item.product.name}`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Amazon/Flipkart Marketplace Assurance Strip */}
        <div className="ecom-trust-strip">
          <div className="ecom-trust-item">
            <ShieldCheck size={18} />
            <div>
              <strong>Quality Checked Fabrics</strong>
              <span>Durable GSM &amp; finishing</span>
            </div>
          </div>
          <div className="ecom-trust-item">
            <Truck size={18} />
            <div>
              <strong>Pan-India &amp; Global Dispatch</strong>
              <span>Dispatched from Borivali West, Mumbai</span>
            </div>
          </div>
          <div className="ecom-trust-item">
            <ShoppingBag size={18} />
            <div>
              <strong>Multi-Item Cart Checkout</strong>
              <span>Order 1 piece or bulk packs</span>
            </div>
          </div>
          <div className="ecom-trust-item">
            <RefreshCw size={18} />
            <div>
              <strong>7-Day Damage Replacement</strong>
              <span>With unboxing photo/video</span>
            </div>
          </div>
        </div>
      </section>

      <AppInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        settings={settings}
      />
    </>
  );
}
