import { useContext } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { MapPin, Mail, Phone } from 'lucide-react';

export default function SiteFooter({ onOpenPage, onOpenCatalog }) {
  const { settings } = useContext(StoreContext);

  const storeName = (settings.storeName || 'SACHIN NOVELTY').trim();
  const address = settings.businessAddress || 'Avishkar Towers, Borivali West, Mumbai, Maharashtra 400092, India';
  const email = settings.businessEmail || 'bagscovers1978@gmail.com';
  const phone = settings.whatsappNumber || '9869468143';

  return (
    <footer className="site-footer">
      <div className="site-footer-grid">
        <div className="site-footer-brand">
          <h3 className="site-footer-title">{storeName}</h3>
          <p className="site-footer-subtitle">PIK Bags &amp; Covers — Protective Storage, Pouches &amp; Custom Packaging</p>
          <div className="site-footer-meta">
            <p><MapPin size={14} /> <span>{address}</span></p>
            <p><Mail size={14} /> <a href={`mailto:${email}`}>{email}</a></p>
            <p><Phone size={14} /> <a href={`tel:${phone}`}>{phone}</a></p>
          </div>
        </div>

        <div className="site-footer-col">
          <h4>Shop &amp; Info</h4>
          <button type="button" onClick={onOpenCatalog}>All Products</button>
          <button type="button" onClick={() => onOpenPage('about')}>About Us</button>
          <button type="button" onClick={() => onOpenPage('pricing')}>Pricing &amp; Shipping</button>
          <button type="button" onClick={() => onOpenPage('contact')}>Contact Us</button>
        </div>

        <div className="site-footer-col">
          <h4>Legal &amp; Policies</h4>
          <button type="button" onClick={() => onOpenPage('privacy-policy')}>Privacy Policy</button>
          <button type="button" onClick={() => onOpenPage('terms')}>Terms &amp; Conditions</button>
          <button type="button" onClick={() => onOpenPage('grievance')}>Grievance Officer</button>
        </div>
      </div>

      <div className="site-footer-bottom">
        <span>&copy; {new Date().getFullYear()} <strong>{storeName}</strong> (PIK Bags &amp; Covers). All rights reserved.</span>
        <span>Powered by <strong>VOLITECH</strong></span>
      </div>
    </footer>
  );
}
