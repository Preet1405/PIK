import { useContext, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { ShieldCheck, LogOut, Cloud, Menu, X } from 'lucide-react';
import logoImg from '../assets/logo.jpg';

export default function Navbar({ currentView, onNavigate, onOpenPage, onOpenSection }) {
  const { isAdminLoggedIn, logoutAdmin, isSyncing, cloudStatus } = useContext(StoreContext);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logoutAdmin();
    onNavigate('store');
  };

  const handleSectionClick = (e, sectionId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (onOpenSection) {
      onOpenSection(sectionId);
    }
  };

  const handlePageClick = (e, pageId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (onOpenPage) {
      onOpenPage(pageId);
    }
  };

  const handleAdminClick = () => {
    setMobileMenuOpen(false);
    onNavigate('admin');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand" onClick={(e) => handleSectionClick(e, 'home')}>
          <img src={logoImg} alt="PIK Bags and Covers Brand Logo" className="brand-logo-img" />
          <span className="brand-name">PIK</span>
        </div>

        <div className="navbar-content">
          <div className="navbar-menu">
            <a href="#home" className="navbar-link" onClick={(e) => handleSectionClick(e, 'home')}>Home</a>
            <a href="#products" className="navbar-link" onClick={(e) => handleSectionClick(e, 'products')}>Products</a>
            <a href="?page=about" className="navbar-link" onClick={(e) => handlePageClick(e, 'about')}>About</a>
            <a href="?page=pricing" className="navbar-link" onClick={(e) => handlePageClick(e, 'pricing')}>Pricing</a>
            <a href="#contact" className="navbar-link" onClick={(e) => handleSectionClick(e, 'contact')}>Contact</a>
          </div>

          <div className="navbar-actions">
            {(isSyncing || cloudStatus === 'connected') && (
              <div className="sync-badge" title={isSyncing ? 'Synchronizing with cloud...' : 'Live global sync active'}>
                <Cloud size={12} className={isSyncing ? 'animate-pulse' : ''} style={{ color: cloudStatus === 'connected' ? 'var(--accent-whatsapp)' : 'var(--accent-coral)' }} />
                <span>{isSyncing ? 'Syncing' : 'Live'}</span>
              </div>
            )}

            {currentView === 'store' ? (
              <button
                className="btn btn-secondary"
                onClick={handleAdminClick}
                title="Go to Admin Panel"
                style={{ padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}
              >
                <ShieldCheck size={14} />
                <span>Admin</span>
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
      </div>

      {mobileMenuOpen && (
        <div className="mobile-nav-drawer animate-fade">
          <a href="#home" className="mobile-nav-link" onClick={(e) => handleSectionClick(e, 'home')}>Home</a>
          <a href="#products" className="mobile-nav-link" onClick={(e) => handleSectionClick(e, 'products')}>All Products</a>
          <a href="?page=about" className="mobile-nav-link" onClick={(e) => handlePageClick(e, 'about')}>About Us</a>
          <a href="?page=pricing" className="mobile-nav-link" onClick={(e) => handlePageClick(e, 'pricing')}>Pricing &amp; Shipping</a>
          <a href="#contact" className="mobile-nav-link" onClick={(e) => handleSectionClick(e, 'contact')}>Contact Us</a>
        </div>
      )}
    </nav>
  );
}
