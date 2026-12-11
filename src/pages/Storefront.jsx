import { useState, useContext, useEffect } from 'react';
import { StoreContext } from '../context/storeContextValue';
import Hero from '../components/Hero';
import CategorySelector from '../components/CategorySelector';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import LegalAndInfoPages, { InquiryForm } from '../components/LegalAndInfoPages';
import SiteFooter from '../components/SiteFooter';
import {
  Search,
  ArrowUpDown,
  Sparkles,
  Mail,
  PhoneCall,
  MapPin,
  ExternalLink
} from 'lucide-react';

const PAGE_SIZE = 24;

const getInitialProductIdFromUrl = () => {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('product') || null;
};

export default function Storefront({
  activePage,
  onOpenPage,
  onClearPage
}) {
  const { products, settings, isInitialLoading } = useContext(StoreContext);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(getInitialProductIdFromUrl);
  const [priceSort, setPriceSort] = useState('default');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Always derive live product from latest synced products list
  const selectedProduct = selectedProductId
    ? products.find((p) => p.id === selectedProductId) || null
    : null;

  // Handle browser Back/Forward navigation (PopState)
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const productId = params.get('product');
      setSelectedProductId(productId || null);
      if (productId) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Handle Navbar clicks or internal hash changes
  useEffect(() => {
    const handleHashChange = () => {
      setSelectedProductId(null);
      const params = new URLSearchParams(window.location.search);
      if (params.has('product')) {
        const newUrl = window.location.protocol + '//' + window.location.host + window.location.pathname + window.location.hash;
        window.history.pushState({ path: newUrl }, '', newUrl);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleViewProduct = (product) => {
    setSelectedProductId(product.id);
    const newUrl = window.location.protocol + '//' + window.location.host + window.location.pathname + `?product=${product.id}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleCloseModal = () => {
    setSelectedProductId(null);
    const newUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
    window.history.pushState({ path: newUrl }, '', newUrl);
    setTimeout(() => {
      const el = document.getElementById('products');
      if (el) {
        el.scrollIntoView({ behavior: 'instant' });
      }
    }, 50);
  };

  const handleOpenCatalog = () => {
    setSelectedProductId(null);
    if (onClearPage) onClearPage('products');
  };

  // Filter products
  const filteredProducts = products
    .filter((product) => {
      const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
      const matchesSearch = (product.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (priceSort === 'low-to-high') return a.price - b.price;
      if (priceSort === 'high-to-low') return b.price - a.price;
      return 0;
    });

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const hasMoreProducts = visibleCount < filteredProducts.length;

  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSortChange = (val) => {
    setPriceSort(val);
    setVisibleCount(PAGE_SIZE);
  };

  const handleContactAction = (type) => {
    const email = settings.businessEmail || 'bagscovers1978@gmail.com';
    if (type === 'email') {
      window.open(`mailto:${email}`, '_blank');
    } else if (type === 'call') {
      window.open(`tel:${settings.whatsappNumber || '9869468143'}`, '_blank');
    } else if (type === 'map') {
      window.open('https://maps.app.goo.gl/5MZBfiAMHytTAoQM8?g_st=ic', '_blank');
    }
  };

  if (activePage) {
    return (
      <div className="storefront-page animate-fade">
        <LegalAndInfoPages
          page={activePage}
          onBackToShop={() => onClearPage && onClearPage()}
          onOpenPage={onOpenPage}
        />
        <SiteFooter
          onOpenPage={onOpenPage}
          onOpenCatalog={handleOpenCatalog}
        />
      </div>
    );
  }

  if (selectedProduct) {
    return (
      <div className="storefront-page animate-fade">
        <ProductModal
          product={selectedProduct}
          onClose={handleCloseModal}
        />
        <SiteFooter
          onOpenPage={onOpenPage}
          onOpenCatalog={handleOpenCatalog}
        />
      </div>
    );
  }

  return (
    <div className="storefront-page animate-fade">
      <Hero />

      <section id="products" className="section-container">
        <div className="catalog-header animate-scale">
          <div className="search-container">
            <div className="search-input-wrap">
              <Search className="search-icon" size={18} />
              <input
                type="text"
                placeholder="Search bags, sleeves, custom covers..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="search-input"
              />
            </div>
            {searchQuery && (
              <button
                className="btn btn-secondary"
                onClick={() => handleSearchChange('')}
                style={{ padding: '0.5rem 1rem' }}
              >
                Clear
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <ArrowUpDown size={16} style={{ color: 'var(--text-secondary)' }} />
            <select
              value={priceSort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="form-control"
              style={{ width: 'auto', padding: '0.5rem 2.5rem 0.5rem 1rem', borderRadius: 'var(--radius-md)', backgroundPosition: 'right 0.75rem center' }}
            >
              <option value="default">Default Sort</option>
              <option value="low-to-high">Price: Low to High</option>
              <option value="high-to-low">Price: High to Low</option>
            </select>
          </div>
        </div>

        <CategorySelector
          selectedCategory={selectedCategory}
          onSelectCategory={handleCategoryChange}
        />

        {isInitialLoading && products.length === 0 ? (
          <div className="empty-state animate-fade">
            <Sparkles className="empty-state-icon text-muted animate-pulse" size={42} style={{ margin: '0 auto 1rem auto' }} />
            <p className="empty-state-text">Loading catalog &amp; photos...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="empty-state animate-scale">
            <Sparkles className="empty-state-icon text-muted" size={48} style={{ margin: '0 auto 1.25rem auto' }} />
            <p className="empty-state-text">No items match your selection.</p>
            <button
              className="btn btn-primary"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
                setPriceSort('default');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <span>
                Showing <strong>{visibleProducts.length}</strong> of <strong>{filteredProducts.length}</strong> products
              </span>
            </div>
            <div className="products-grid">
              {visibleProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={idx < 8}
                  onViewDetails={handleViewProduct}
                />
              ))}
            </div>
            {hasMoreProducts && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2.25rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ borderRadius: 'var(--radius-full)', padding: '0.8rem 2rem', fontWeight: 600 }}
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  Load More Products ({filteredProducts.length - visibleProducts.length} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <section id="contact" className="section-container" style={{ borderTop: '1px solid var(--border-color)' }}>
        <div className="section-title-wrap">
          <h2 className="section-title">Get In Touch</h2>
        </div>

        <div className="contact-grid" style={{ gridTemplateColumns: settings.showInquiryForm !== false ? undefined : '1fr' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="contact-cards-container">
              <div className="contact-card" onClick={() => handleContactAction('call')}>
                <div className="contact-card-icon-wrap" style={{ background: 'rgba(231, 111, 81, 0.1)', color: 'var(--accent-coral)' }}>
                  <PhoneCall size={24} />
                </div>
                <span className="contact-card-title">Call Us Direct</span>
              </div>

              <div className="contact-card" onClick={() => handleContactAction('email')}>
                <div className="contact-card-icon-wrap" style={{ background: 'rgba(128, 44, 92, 0.1)', color: 'var(--accent-gold)' }}>
                  <Mail size={24} />
                </div>
                <span className="contact-card-title">Email Inquiry</span>
              </div>

              <div className="contact-card" style={{ gridColumn: '1 / -1' }} onClick={() => handleContactAction('map')}>
                <div className="contact-card-icon-wrap" style={{ background: 'rgba(128, 44, 92, 0.1)', color: 'var(--accent-gold)' }}>
                  <MapPin size={24} />
                </div>
                <span className="contact-card-title">Our Location</span>
                <span className="contact-card-value" style={{ fontSize: '0.8rem', textAlign: 'center' }}>
                  {settings.businessAddress || 'Avishkar Towers, Borivali West, Mumbai'}
                </span>
              </div>
            </div>

            {settings.showMapEmbed !== false && (
              <div className="contact-map-card">
                <a
                  href="https://maps.app.goo.gl/5MZBfiAMHytTAoQM8?g_st=ic"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-map-frame-wrap"
                  title="Open Sachin Novelty location in Google Maps"
                >
                  <iframe
                    src="https://maps.google.com/maps?q=Sachin+Novelty+Avishkar+Towers+Borivali+West+Mumbai&t=&z=16&ie=UTF8&iwloc=B&output=embed"
                    className="contact-map-iframe"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="PIK Location Map"
                    tabIndex={-1}
                  />
                  <span className="contact-map-pin-badge">
                    <MapPin size={12} />
                    <span>Sachin Novelty • Fixed Shop Pin</span>
                  </span>
                </a>
                <button
                  className="btn btn-secondary"
                  onClick={() => handleContactAction('map')}
                  style={{ width: '100%' }}
                >
                  <ExternalLink size={16} />
                  <span>Open in Google Maps</span>
                </button>
              </div>
            )}
          </div>

          {settings.showInquiryForm !== false && (
            <InquiryForm settings={settings} onOpenPage={onOpenPage} />
          )}
        </div>
      </section>

      <SiteFooter
        onOpenPage={onOpenPage}
        onOpenCatalog={handleOpenCatalog}
      />
    </div>
  );
}
