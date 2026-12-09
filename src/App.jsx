import { useState, useEffect } from 'react';
import { StoreProvider } from './context/StoreContext';
import Navbar from './components/Navbar';
import Storefront from './pages/Storefront';
import AdminDashboard from './pages/AdminDashboard';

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
  const [currentView, setCurrentView] = useState('store');
  const [activePage, setActivePage] = useState(getInitialPageFromUrl);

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
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  return (
    <div className="app-container">
      <Navbar
        currentView={currentView}
        onNavigate={setCurrentView}
        onOpenPage={handleOpenPage}
        onOpenSection={handleOpenSection}
      />
      <main>
        {currentView === 'store' ? (
          <Storefront
            activePage={activePage}
            onOpenPage={handleOpenPage}
            onClearPage={handleClearPage}
          />
        ) : (
          <AdminDashboard />
        )}
      </main>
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
