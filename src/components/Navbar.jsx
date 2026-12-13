import { useContext, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import {
  ShieldCheck,
  LogOut,
  Cloud,
  Menu,
  X,
  Search,
  ShoppingCart,
  Heart,
  Package,
  MapPin,
  User
} from 'lucide-react';
import logoImg from '../assets/logo.jpg';

export default function Navbar({
  currentView,
  onNavigate,
  onOpenPage,
  onOpenSection,
  searchQuery = '',
  onSearchChange,
  selectedCategory = 'All',
  onSelectCategory
}) {
  const {
    categories,
    isAdminLoggedIn,
    logoutAdmin,
    isSyncing,
    cloudStatus,
    cartCount,
    cartSubtotal,
    wishlistCount,
    orders,
    settings,
    deliveryPincode,
    setDeliveryPincode,
    setIsCartOpen,
    setIsWishlistOpen,
    setIsOrdersOpen,
    customerUser,
    setIsCustomerModalOpen,
    showToast
  } = useContext(StoreContext);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pincodeModalOpen, setPincodeModalOpen] = useState(false);
  const [pincodeDraft, setPincodeDraft] = useState(deliveryPincode || '');

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logoutAdmin();
    onNavigate('store');
  };

  const handleSectionClick = (e, sectionId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (onOpenSection) onOpenSection(sectionId);
  };

  const handlePageClick = (e, pageId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (onOpenPage) onOpenPage(pageId);
  };

  const handleAdminClick = () => {
    setMobileMenuOpen(false);
    onNavigate('admin');
  };

  const handleCategoryNav = (cat) => {
    setMobileMenuOpen(false);
    if (onSelectCategory) onSelectCategory(cat);
    if (onOpenSection) onOpenSection('products');
  };

  const handleSearchInput = (val) => {
    if (onSearchChange) onSearchChange(val);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onOpenSection) onOpenSection('products');
  };

  const handleSavePincode = (e) => {
    e.preventDefault();
    const cleaned = pincodeDraft.trim();
    if (cleaned && !/^\d{6}$/.test(cleaned) && cleaned.toLowerCase() !== 'intl') {
      showToast('Enter a valid 6-digit Indian pincode or leave blank.');
      return;
    }
    setDeliveryPincode(cleaned);
    setPincodeModalOpen(false);
    showToast(cleaned ? `Delivery location set to ${cleaned}` : 'Reset to Borivali West, Mumbai');
  };

  const locationLabel = deliveryPincode
    ? (deliveryPincode.toLowerCase() === 'intl' ? 'Worldwide' : `Pin ${deliveryPincode}`)
    : 'Mumbai 400092';

  return (
    <>
      <header className="navbar">
        <div className="navbar-container">
          <div className="navbar-left-cluster">
            <div className="navbar-brand" onClick={(e) => handleSectionClick(e, 'home')}>
              <img src={logoImg} alt="PIK Bags and Covers Brand Logo" className="brand-logo-img" />
              <div className="brand-text-stack">
                <span className="brand-name">PIK</span>
                <span className="brand-sub">{(settings.storeName || 'SACHIN NOVELTY').trim()}</span>
              </div>
            </div>

            {currentView === 'store' && (
              <button
                type="button"
                className="nav-deliver-pill"
                onClick={() => {
                  setPincodeDraft(deliveryPincode || '');
                  setPincodeModalOpen(true);
                }}
                title="Set delivery pincode"
              >
                <MapPin size={14} />
                <div className="nav-deliver-text">
                  <span className="nav-deliver-top">Deliver to</span>
                  <span className="nav-deliver-bottom">{locationLabel}</span>
                </div>
              </button>
            )}
          </div>

          {currentView === 'store' && (
            <form className="ecom-search-bar ecom-search-desktop" onSubmit={handleSearchSubmit}>
              <select
                aria-label="Filter search by category"
                className="ecom-search-cat"
                value={selectedCategory}
                onChange={(e) => handleCategoryNav(e.target.value)}
              >
                <option value="All">All</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <input
                type="text"
                className="ecom-search-input"
                placeholder="Search saree covers, pouches, puja bags..."
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="ecom-search-clear"
                  onClick={() => handleSearchInput('')}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
              <button type="submit" className="ecom-search-submit" aria-label="Search products">
                <Search size={17} />
              </button>
            </form>
          )}

          <div className="navbar-actions">
            {(isSyncing || cloudStatus === 'connected') && (
              <div className="sync-badge" title={isSyncing ? 'Synchronizing with cloud...' : 'Live global sync active'}>
                <Cloud size={12} className={isSyncing ? 'animate-pulse' : ''} style={{ color: cloudStatus === 'connected' ? 'var(--accent-whatsapp)' : 'var(--accent-coral)' }} />
                <span className="sync-badge-label">{isSyncing ? 'Syncing' : 'Live'}</span>
              </div>
            )}

            {currentView === 'store' && (
              <>
                <button
                  type="button"
                  className="nav-icon-btn nav-account-btn"
                  onClick={() => setIsCustomerModalOpen(true)}
                  title={customerUser ? `Signed in as ${customerUser.fullName}` : 'Customer Account / Sign In'}
                >
                  <User size={17} />
                  <span className="nav-icon-label">
                    {customerUser ? (customerUser.fullName || 'Account').split(' ')[0] : 'Account'}
                  </span>
                </button>

                <button
                  type="button"
                  className="nav-icon-btn nav-orders-btn"
                  onClick={() => setIsOrdersOpen(true)}
                  title="My Orders"
                >
                  <Package size={18} />
                  <span className="nav-icon-label">Orders</span>
                  {orders.length > 0 && <span className="nav-count-badge subtle">{orders.length}</span>}
                </button>

                <button
                  type="button"
                  className="nav-icon-btn"
                  onClick={() => setIsWishlistOpen(true)}
                  title="Wishlist"
                  aria-label={`Open wishlist (${wishlistCount} saved)`}
                >
                  <Heart size={18} />
                  <span className="nav-icon-label">Saved</span>
                  {wishlistCount > 0 && <span className="nav-count-badge">{wishlistCount}</span>}
                </button>

                <button
                  type="button"
                  className="nav-cart-btn"
                  onClick={() => setIsCartOpen(true)}
                  title="Shopping Cart"
                  aria-label={`Open shopping cart (${cartCount} items)`}
                >
                  <div className="nav-cart-icon-wrap">
                    <ShoppingCart size={18} />
                    {cartCount > 0 && <span className="nav-cart-badge">{cartCount}</span>}
                  </div>
                  <div className="nav-cart-text">
                    <span className="nav-cart-top">Cart</span>
                    <span className="nav-cart-bottom">
                      {cartCount > 0 ? `${settings.currency || '₹'}${cartSubtotal.toLocaleString()}` : 'Empty'}
                    </span>
                  </div>
                </button>
              </>
            )}

            {currentView === 'store' ? (
              <button
                className="btn btn-secondary nav-admin-btn"
                onClick={handleAdminClick}
                title="Go to Admin Panel"
              >
                <ShieldCheck size={14} />
                <span className="nav-admin-label">Admin</span>
              </button>
            ) : (
              isAdminLoggedIn && (
                <button
                  className="btn btn-primary"
                  onClick={handleLogout}
                  style={{ background: '#ef4444', color: '#fff', boxShadow: 'none', padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}
                  title="Logout from Admin"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              )
            )}

            <button
              type="button"
              className="navbar-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {currentView === 'store' && (
          <div className="ecom-search-mobile-wrap">
            <form className="ecom-search-bar ecom-search-mobile" onSubmit={handleSearchSubmit}>
              <Search size={16} className="ecom-search-mobile-icon" />
              <input
                type="text"
                className="ecom-search-input"
                placeholder="Search covers, pouches, bags..."
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="ecom-search-clear"
                  onClick={() => handleSearchInput('')}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
              <button type="submit" className="ecom-search-submit">
                Go
              </button>
            </form>
          </div>
        )}

        {/* Amazon/Flipkart Sub-Navigation Ribbon */}
        {currentView === 'store' && (
          <div className="subnav-ribbon">
            <div className="subnav-inner">
              <button
                type="button"
                className={`subnav-item ${selectedCategory === 'All' ? 'active' : ''}`}
                onClick={() => handleCategoryNav('All')}
              >
                All Products
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`subnav-item ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => handleCategoryNav(cat)}
                >
                  {cat}
                </button>
              ))}
              <span className="subnav-divider" />
              <a href="?page=about" className="subnav-item" onClick={(e) => handlePageClick(e, 'about')}>About Us</a>
              <a href="?page=pricing" className="subnav-item" onClick={(e) => handlePageClick(e, 'pricing')}>Pricing &amp; Shipping</a>
              <a href="#contact" className="subnav-item" onClick={(e) => handleSectionClick(e, 'contact')}>Contact &amp; Bulk Orders</a>
            </div>
          </div>
        )}

        {mobileMenuOpen && (
          <div className="mobile-nav-drawer animate-fade">
            <a href="#home" className="mobile-nav-link" onClick={(e) => handleSectionClick(e, 'home')}>Home</a>
            <a href="#products" className="mobile-nav-link" onClick={(e) => handleSectionClick(e, 'products')}>All Products</a>
            <button
              type="button"
              className="mobile-nav-link mobile-nav-btn"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsCustomerModalOpen(true);
              }}
            >
              {customerUser ? `My Account (${customerUser.fullName})` : 'Sign In / Create Account (Optional)'}
            </button>
            <button
              type="button"
              className="mobile-nav-link mobile-nav-btn"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsOrdersOpen(true);
              }}
            >
              My Orders &amp; Track Order ({orders.length})
            </button>
            <button
              type="button"
              className="mobile-nav-link mobile-nav-btn"
              onClick={() => {
                setMobileMenuOpen(false);
                setPincodeDraft(deliveryPincode || '');
                setPincodeModalOpen(true);
              }}
            >
              Delivery Location ({locationLabel})
            </button>
            <a href="?page=about" className="mobile-nav-link" onClick={(e) => handlePageClick(e, 'about')}>About Us</a>
            <a href="?page=pricing" className="mobile-nav-link" onClick={(e) => handlePageClick(e, 'pricing')}>Pricing &amp; Shipping</a>
            <a href="#contact" className="mobile-nav-link" onClick={(e) => handleSectionClick(e, 'contact')}>Contact &amp; Bulk Orders</a>
          </div>
        )}
      </header>

      {/* Delivery Pincode Popover Modal */}
      {pincodeModalOpen && (
        <div className="ecom-modal-backdrop" onClick={() => setPincodeModalOpen(false)}>
          <div className="ecom-small-modal animate-scale" onClick={(e) => e.stopPropagation()}>
            <div className="ecom-small-modal-head">
              <h3>Choose your delivery location</h3>
              <button type="button" onClick={() => setPincodeModalOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <p className="ecom-small-modal-desc">
              See estimated dispatch &amp; pickup availability from our Borivali West, Mumbai store.
            </p>
            <form onSubmit={handleSavePincode} className="ecom-pincode-form">
              <input
                type="text"
                maxLength={6}
                className="form-control"
                placeholder="Enter 6-digit pincode (e.g. 400092)"
                value={pincodeDraft}
                onChange={(e) => setPincodeDraft(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Apply</button>
            </form>
            <div className="ecom-pincode-presets">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setDeliveryPincode('400092');
                  setPincodeModalOpen(false);
                  showToast('Mumbai 400092 selected — Same/Next-Day Dispatch & Store Pickup');
                }}
              >
                Mumbai (400092)
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setDeliveryPincode('intl');
                  setPincodeModalOpen(false);
                  showToast('Worldwide delivery selected');
                }}
              >
                Outside India
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
