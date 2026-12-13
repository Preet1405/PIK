import { useState, useEffect, useContext } from 'react';
import { StoreProvider } from './context/StoreContext';
import { StoreContext } from './context/storeContextValue';
import Navbar from './components/Navbar';
import Storefront from './pages/Storefront';
import AdminDashboard from './pages/AdminDashboard';
import CartDrawer from './components/CartDrawer';
import WishlistDrawer from './components/WishlistDrawer';
import OrdersDrawer from './components/OrdersDrawer';
import CheckoutModal from './components/CheckoutModal';
import CustomerAuthModal from './components/CustomerAuthModal';

const VALID_PAGES = new Set([
  'about',
  'pricing',
  'privacy-policy',
  'terms',
  'grievance',
  'contact'
]);

const getInitialPageFromUrl = () => {
  if (typeof window === 'undefined') return null;
  const page = new URLSearchParams(window.location.search).get('page');
  return page && VALID_PAGES.has(page) ? page : null;
};

function AppContent() {
  const { isInitialLoading } = useContext(StoreContext);
  const [currentView, setCurrentView] = useState('store');
  const [activePage, setActivePage] = useState(getInitialPageFromUrl);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Dismiss 0ms branded splash loader smoothly once store hydrates
  useEffect(() => {
    const splash = document.getElementById('pik-splash-loader');
    if (!splash) return undefined;
    if (isInitialLoading) {
      const safetyTimer = setTimeout(() => {
        splash.classList.add('pik-splash-hide');
        setTimeout(() => splash.remove(), 520);
      }, 2400);
      return () => clearTimeout(safetyTimer);
    }

    const revealTimer = setTimeout(() => {
      splash.classList.add('pik-splash-hide');
      setTimeout(() => splash.remove(), 520);
    }, 650);
    return () => clearTimeout(revealTimer);
  }, [isInitialLoading]);

  useEffect(() => {
    const handlePopState = () => {
      const page = new URLSearchParams(window.location.search).get('page');
      setActivePage(page && VALID_PAGES.has(page) ? page : null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleOpenPage = (pageId) => {
    if (!VALID_PAGES.has(pageId)) return;
    setCurrentView('store');
    setActivePage(pageId);
    const newUrl = `${window.location.protocol}//${window.location.host}${window.location.pathname}?page=${pageId}`;
    window.history.pushState({ page: pageId }, '', newUrl);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleClearPage = (scrollToId) => {
    setCurrentView('store');
    setActivePage(null);
    const newUrl = `${window.location.protocol}//${window.location.host}${window.location.pathname}`;
    window.history.pushState({}, '', newUrl);
    if (scrollToId) {
      setTimeout(() => {
        const el = document.getElementById(scrollToId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleOpenSection = (sectionId) => {
    setCurrentView('store');
    setActivePage(null);
    const newUrl = `${window.location.protocol}//${window.location.host}${window.location.pathname}#${sectionId}`;
    window.history.pushState({}, '', newUrl);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleNavbarSearchChange = (val) => {
    setSearchQuery(val);
    if (val.trim() && (activePage || currentView !== 'store' || window.location.search.includes('product='))) {
      handleOpenSection('products');
    }
  };

  return (
    <div className="app-container">
      <Navbar
        currentView={currentView}
        onNavigate={setCurrentView}
        onOpenPage={handleOpenPage}
        onOpenSection={handleOpenSection}
        searchQuery={searchQuery}
        onSearchChange={handleNavbarSearchChange}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />
      <main>
        {currentView === 'store' ? (
          <Storefront
            activePage={activePage}
            onOpenPage={handleOpenPage}
            onClearPage={handleClearPage}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />
        ) : (
          <AdminDashboard />
        )}
      </main>
      <CartDrawer />
      <WishlistDrawer />
      <OrdersDrawer />
      <CheckoutModal />
      <CustomerAuthModal />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}
