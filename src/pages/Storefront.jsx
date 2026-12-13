import { useState, useContext, useEffect } from 'react';
import { StoreContext } from '../context/storeContextValue';
import Hero from '../components/Hero';
import CategorySelector from '../components/CategorySelector';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import LegalAndInfoPages from '../components/LegalAndInfoPages';
import SiteFooter from '../components/SiteFooter';
import {
  Search,
  ArrowUpDown,
  Sparkles,
  Mail,
  PhoneCall,
  MapPin,
  ExternalLink,
  SlidersHorizontal,
  X,
  Check
} from 'lucide-react';

const PAGE_SIZE = 24;

const PRICE_RANGES = [
  { id: 'all', label: 'All Prices' },
  { id: 'under-200', label: 'Under ₹200', min: 0, max: 199 },
  { id: '200-350', label: '₹200 – ₹350', min: 200, max: 350 },
  { id: 'above-350', label: 'Above ₹350', min: 351, max: Infinity }
];

const getInitialProductIdFromUrl = () => {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('product') || null;
};

export default function Storefront({
  activePage,
  onOpenPage,
  onClearPage,
  searchQuery = '',
  onSearchChange,
  selectedCategory = 'All',
  onSelectCategory
}) {
  const { products, categories, settings, isInitialLoading } = useContext(StoreContext);
  const [selectedProductId, setSelectedProductId] = useState(getInitialProductIdFromUrl);
  const [priceSort, setPriceSort] = useState('default');
  const [priceRange, setPriceRange] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Always derive live product from latest synced products list
  const selectedProduct = selectedProductId
    ? products.find((p) => p.id === selectedProductId) || null
    : null;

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
      if (el) el.scrollIntoView({ behavior: 'instant' });
    }, 50);
  };

  const handleOpenCatalog = () => {
    setSelectedProductId(null);
    if (onClearPage) {
      onClearPage('products');
    } else {
      const el = document.getElementById('products');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeRangeObj = PRICE_RANGES.find((r) => r.id === priceRange) || PRICE_RANGES[0];

  // Filter + Sort products
  const filteredProducts = products
    .filter((product) => {
      const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (product.name || '').toLowerCase().includes(q) ||
        (product.description || '').toLowerCase().includes(q) ||
        (product.category || '').toLowerCase().includes(q);
      const priceVal = Number(product.price) || 0;
      const matchesPrice =
        priceRange === 'all' ||
        (priceVal >= activeRangeObj.min && priceVal <= activeRangeObj.max);
      const matchesStock = !inStockOnly || product.inStock !== false;
      return matchesCategory && matchesSearch && matchesPrice && matchesStock;
    })
    .sort((a, b) => {
      if (priceSort === 'low-to-high') return (Number(a.price) || 0) - (Number(b.price) || 0);
      if (priceSort === 'high-to-low') return (Number(b.price) || 0) - (Number(a.price) || 0);
      if (priceSort === 'name-az') return (a.name || '').localeCompare(b.name || '');
      return 0;
    });

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const hasMoreProducts = visibleCount < filteredProducts.length;

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    Boolean(searchQuery.trim()) ||
    priceRange !== 'all' ||
    inStockOnly ||
    priceSort !== 'default';

  const handleCategoryChange = (cat) => {
    if (onSelectCategory) onSelectCategory(cat);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSearchUpdate = (val) => {
    if (onSearchChange) onSearchChange(val);
    setVisibleCount(PAGE_SIZE);
  };

  const handleResetFilters = () => {
    if (onSelectCategory) onSelectCategory('All');
    if (onSearchChange) onSearchChange('');
    setPriceRange('all');
    setInStockOnly(false);
    setPriceSort('default');
    setVisibleCount(PAGE_SIZE);
  };

  const handleContactAction = (type) => {
    const email = settings.businessEmail || 'bagscovers1978@gmail.com';
    if (type === 'email') {
      window.open(`mailto:${email}`, '_blank', 'noopener,noreferrer');
    } else if (type === 'call') {
      window.open(`tel:${settings.whatsappNumber || '9869468143'}`, '_blank', 'noopener,noreferrer');
    } else if (type === 'map') {
      window.open('https://maps.app.goo.gl/5MZBfiAMHytTAoQM8?g_st=ic', '_blank', 'noopener,noreferrer');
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
          onSelectProduct={handleViewProduct}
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
      <Hero
        onOpenCatalog={handleOpenCatalog}
        onViewProduct={handleViewProduct}
      />

      {/* Main E-Commerce Catalog Workspace: Sidebar Filters + Product Grid */}
      <section id="products" className="section-container ecom-catalog-section">
        <div className="ecom-catalog-topbar">
          <div>
            <h2 className="ecom-catalog-heading">
              {selectedCategory === 'All' ? 'All Bags & Covers' : selectedCategory}
            </h2>
            <p className="ecom-catalog-sub">
              Showing <strong>{visibleProducts.length}</strong> of <strong>{filteredProducts.length}</strong> products
              {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
            </p>
          </div>

          <div className="ecom-catalog-controls">
            <button
              type="button"
              className="btn btn-secondary ecom-mobile-filter-btn"
              onClick={() => setMobileFiltersOpen(true)}
            >
              <SlidersHorizontal size={15} />
              <span>Filters</span>
            </button>

            <div className="ecom-sort-wrap">
              <ArrowUpDown size={15} />
              <select
                aria-label="Sort products"
                value={priceSort}
                onChange={(e) => {
                  setPriceSort(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="form-control ecom-sort-select"
              >
                <option value="default">Sort: Featured</option>
                <option value="low-to-high">Price: Low to High</option>
                <option value="high-to-low">Price: High to Low</option>
                <option value="name-az">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mobile Category Quick Pills */}
        <div className="ecom-mobile-cat-pills">
          <CategorySelector
            selectedCategory={selectedCategory}
            onSelectCategory={handleCategoryChange}
          />
        </div>

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div className="ecom-active-chips">
            {selectedCategory !== 'All' && (
              <button type="button" className="ecom-chip" onClick={() => handleCategoryChange('All')}>
                <span>Category: {selectedCategory}</span>
                <X size={13} />
              </button>
            )}
            {priceRange !== 'all' && (
              <button type="button" className="ecom-chip" onClick={() => setPriceRange('all')}>
                <span>{activeRangeObj.label}</span>
                <X size={13} />
              </button>
            )}
            {inStockOnly && (
              <button type="button" className="ecom-chip" onClick={() => setInStockOnly(false)}>
                <span>In Stock Only</span>
                <X size={13} />
              </button>
            )}
            {searchQuery.trim() && (
              <button type="button" className="ecom-chip" onClick={() => handleSearchUpdate('')}>
                <span>Search: {searchQuery.trim()}</span>
                <X size={13} />
              </button>
            )}
            <button type="button" className="ecom-chip-reset" onClick={handleResetFilters}>
              Clear all filters
            </button>
          </div>
        )}

        <div className="ecom-workspace-grid">
          {/* Desktop Left Filter Sidebar */}
          <aside className="ecom-sidebar">
            <div className="ecom-filter-block">
              <h4>Departments</h4>
              <button
                type="button"
                className={`ecom-filter-row ${selectedCategory === 'All' ? 'active' : ''}`}
                onClick={() => handleCategoryChange('All')}
              >
                <span>All Categories</span>
                <span>{products.length}</span>
              </button>
              {categories.map((cat) => {
                const count = products.filter((p) => p.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`ecom-filter-row ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => handleCategoryChange(cat)}
                  >
                    <span>{cat}</span>
                    <span>{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="ecom-filter-block">
              <h4>Price Range</h4>
              {PRICE_RANGES.map((range) => (
                <button
                  key={range.id}
                  type="button"
                  className={`ecom-filter-row ${priceRange === range.id ? 'active' : ''}`}
                  onClick={() => {
                    setPriceRange(range.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                >
                  <span>{range.label}</span>
                  {priceRange === range.id && <Check size={14} />}
                </button>
              ))}
            </div>

            <div className="ecom-filter-block">
              <h4>Availability</h4>
              <label className="ecom-checkbox-row">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setVisibleCount(PAGE_SIZE);
                  }}
                />
                <span>Include In-Stock Only</span>
              </label>
            </div>

            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={handleResetFilters}>
                Reset All Filters
              </button>
            )}
          </aside>

          {/* Product Results Grid */}
          <div className="ecom-results-pane">
            {isInitialLoading && products.length === 0 ? (
              <div className="empty-state animate-fade">
                <Sparkles className="empty-state-icon text-muted animate-pulse" size={42} style={{ margin: '0 auto 1rem auto' }} />
                <p className="empty-state-text">Loading catalog &amp; photos...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="empty-state animate-scale">
                <Search className="empty-state-icon text-muted" size={44} style={{ margin: '0 auto 1.25rem auto' }} />
                <p className="empty-state-text">No products match your current filters.</p>
                <button className="btn btn-primary" onClick={handleResetFilters}>
                  Show All Products
                </button>
              </div>
            ) : (
              <>
                <div className="products-grid ecom-products-grid">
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
          </div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="ecom-modal-backdrop" onClick={() => setMobileFiltersOpen(false)}>
          <div className="ecom-bottom-sheet animate-fade" onClick={(e) => e.stopPropagation()}>
            <div className="ecom-small-modal-head">
              <h3>Filter Products</h3>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters">
                <X size={20} />
              </button>
            </div>

            <div className="ecom-filter-block">
              <h4>Price Range</h4>
              <div className="ecom-mobile-filter-pills">
                {PRICE_RANGES.map((range) => (
                  <button
                    key={range.id}
                    type="button"
                    className={`category-pill ${priceRange === range.id ? 'active' : ''}`}
                    onClick={() => setPriceRange(range.id)}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ecom-filter-block">
              <h4>Availability</h4>
              <label className="ecom-checkbox-row">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                />
                <span>Show In-Stock Products Only</span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  handleResetFilters();
                  setMobileFiltersOpen(false);
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => setMobileFiltersOpen(false)}
              >
                Apply Filters ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact & Store Location */}
      <section id="contact" className="section-container" style={{ borderTop: '1px solid var(--border-color)' }}>
        <div className="section-title-wrap">
          <h2 className="section-title">Store Support &amp; Bulk Inquiries</h2>
        </div>

        <div className="contact-grid" style={{ gridTemplateColumns: '1fr' }}>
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
                <span className="contact-card-title">Our Store &amp; Pickup Counter</span>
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
        </div>
      </section>

      <SiteFooter
        onOpenPage={onOpenPage}
        onOpenCatalog={handleOpenCatalog}
      />
    </div>
  );
}
