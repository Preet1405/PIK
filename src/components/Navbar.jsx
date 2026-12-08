import { useContext } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { ShieldCheck, LogOut, Cloud } from 'lucide-react';
import logoImg from '../assets/logo.jpg';

export default function Navbar({ currentView, onNavigate }) {
  const { isAdminLoggedIn, logoutAdmin, isSyncing, cloudStatus } = useContext(StoreContext);

  const handleLogout = () => {
    logoutAdmin();
    onNavigate('store');
  };

  const handleMenuClick = (e, sectionId) => {
    e.preventDefault();
    window.location.hash = sectionId;
    if (currentView !== 'store') {
      onNavigate('store');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  const handleAdminNavigate = () => {
    onNavigate('admin');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand" onClick={(e) => handleMenuClick(e, 'home')}>
          <img src={logoImg} alt="PIK Letter P Logo" className="brand-logo-img" />
          <span className="brand-name">PIK</span>
        </div>

        <div className="navbar-content">
          <div className="navbar-menu">
            <a href="#home" className="navbar-link" onClick={(e) => handleMenuClick(e, 'home')}>Home</a>
            <a href="#contact" className="navbar-link" onClick={(e) => handleMenuClick(e, 'contact')}>Contact</a>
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
                onClick={handleAdminNavigate}
                title="Go to Admin Panel"
                style={{ padding: '0.5rem 0.85rem', fontSize: '0.8rem' }}
              >
                <ShieldCheck size={14} />
                <span>Admin</span>
              </button>
            ) : (
              isAdminLoggedIn && (
                <button 
                  className="btn btn-primary" 
                  onClick={handleLogout}
                  style={{ background: '#ef4444', color: '#fff', boxShadow: 'none', padding: '0.5rem 0.85rem', fontSize: '0.8rem' }}
                  title="Logout from Admin"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
