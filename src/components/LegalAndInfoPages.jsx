import { useState, useContext } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { DEFAULT_SETTINGS } from '../context/storeDefaults';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  UserCheck,
  Info,
  Tag,
  PhoneCall,
  Mail,
  MessageSquare,
  MapPin,
  ExternalLink,
  CheckCircle2,
  Clock
} from 'lucide-react';

export function InquiryForm({ settings, onOpenPage }) {
  const { showToast } = useContext(StoreContext);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [lastSubmitAt, setLastSubmitAt] = useState(0);
  const [consentChecked, setConsentChecked] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Silent bot trap (honeypot)
    if (honeypot.trim() !== '') {
      return;
    }
    const now = Date.now();
    if (now - lastSubmitAt < 10000) {
      showToast('Please wait a few seconds before sending another inquiry.');
      return;
    }
    if (!consentChecked) {
      showToast('Please accept the Privacy Policy and Terms & Conditions to submit.');
      return;
    }
    setLastSubmitAt(now);

    const cleanNumber = (settings.whatsappNumber || '9869468143').replace(/\D/g, '');
    const text =
      `Hello *${settings.storeName}*,\n\n` +
      `*Name:* ${name.trim()}\n` +
      `*Phone:* ${phone.trim()}\n` +
      (email.trim() ? `*Email:* ${email.trim()}\n` : '') +
      `*Inquiry:* ${message.trim()}\n\n` +
      `(Submitted with consent to Privacy Policy & Terms)`;

    window.open(`https://wa.me/${cleanNumber}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    showToast('✓ Opening WhatsApp to send your inquiry.');
    setName('');
    setPhone('');
    setEmail('');
    setMessage('');
    setConsentChecked(false);
  };

  return (
    <form className="compliance-form-card" onSubmit={handleSubmit}>
      <div className="compliance-form-head">
        <h3>Send an Inquiry</h3>
        <span className="dpdp-badge">DPDP Act 2023 Compliant • Minimal Data Only</span>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="inq-name">Full Name *</label>
        <input
          id="inq-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          className="form-control"
          maxLength={100}
          required
        />
      </div>

      {/* Hidden honeypot field to block automated form bots without bothering real visitors */}
      <div style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }} aria-hidden="true">
        <label htmlFor="inq-website">Leave this blank</label>
        <input
          id="inq-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="form-two-col">
        <div className="form-group">
          <label className="form-label" htmlFor="inq-phone">Phone / WhatsApp *</label>
          <input
            id="inq-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            className="form-control"
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="inq-email">Email (Optional)</label>
          <input
            id="inq-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="form-control"
          />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="inq-msg">Message / Order Requirement *</label>
        <textarea
          id="inq-msg"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask about custom bag sizes, bulk orders, or shipping..."
          className="form-control"
          style={{ minHeight: '95px' }}
          required
        />
      </div>

      <label className="consent-checkbox-row">
        <input
          type="checkbox"
          checked={consentChecked}
          onChange={(e) => setConsentChecked(e.target.checked)}
          required
        />
        <span>
          I agree to the{' '}
          <button type="button" className="inline-link-btn" onClick={() => onOpenPage('privacy-policy')}>
            Privacy Policy
          </button>{' '}
          and{' '}
          <button type="button" className="inline-link-btn" onClick={() => onOpenPage('terms')}>
            Terms &amp; Conditions
          </button>
          , and consent to <strong>{settings.storeName}</strong> contacting me regarding this inquiry.
        </span>
      </label>

      <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
        <MessageSquare size={16} />
        <span>Send Inquiry via WhatsApp</span>
      </button>
    </form>
  );
}

export default function LegalAndInfoPages({ page, onBackToShop, onOpenPage }) {
  const { settings, products } = useContext(StoreContext);

  const s = { ...DEFAULT_SETTINGS, ...settings };
  const storeName = (s.storeName || 'SACHIN NOVELTY').trim();
  const address = s.businessAddress;
  const email = s.businessEmail;
  const phone = s.whatsappNumber;
  const officerName = s.grievanceOfficerName;
  const officerHours = s.grievanceOfficerHours;
  const shippingNote = s.shippingNote;

  const renderGrievanceCard = () => (
    <div className="grievance-grid">
      <div className="grievance-details-box">
        <div className="grievance-row">
          <span>Grievance Officer</span>
          <strong>{officerName}</strong>
        </div>
        <div className="grievance-row">
          <span>Email</span>
          <a href={`mailto:${email}`}>{email}</a>
        </div>
        <div className="grievance-row">
          <span>Phone / WhatsApp</span>
          <a href={`tel:${phone}`}>{phone}</a>
        </div>
        <div className="grievance-row">
          <span>Registered Address</span>
          <strong>{address}</strong>
        </div>
        <div className="grievance-row">
          <span>Working Hours</span>
          <strong>{officerHours}</strong>
        </div>
      </div>

      <div className="grievance-sla-box">
        <Clock size={22} />
        <h4>48-Hour Resolution Window</h4>
        <p>{s.grievanceSlaNote}</p>
      </div>
    </div>
  );

  return (
    <div className="legal-page-container animate-fade">
      <div className="legal-page-topbar">
        <button type="button" className="back-to-shop-btn" onClick={onBackToShop}>
          <ArrowLeft size={16} />
          <span>Back to Storefront</span>
        </button>

        <div className="legal-quick-tabs">
          {[
            { id: 'about', label: 'About Us' },
            { id: 'pricing', label: 'Pricing & Shipping' },
            { id: 'privacy-policy', label: 'Privacy' },
            { id: 'terms', label: 'Terms' },
            { id: 'contact', label: 'Contact' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`legal-quick-tab ${page === tab.id ? 'active' : ''}`}
              onClick={() => onOpenPage(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {page === 'privacy-policy' && (
        <article className="legal-doc-card">
          <div className="legal-doc-header">
            <span className="legal-doc-kicker"><ShieldCheck size={14} /> Legal &amp; DPDP Act 2023 Compliance</span>
            <h1>Privacy Policy</h1>
            <p className="legal-doc-sub">
              Effective for <strong>{storeName} (PIK Bags &amp; Covers)</strong> • Last updated December 2026
            </p>
          </div>

          <section className="legal-section">
            <h2>1. Information We Collect (Data Minimization)</h2>
            <p>{s.privacyIntro}</p>
            <div className="legal-table-wrap">
              <table className="legal-table">
                <thead>
                  <tr>
                    <th>Data Item</th>
                    <th>Why We Collect It</th>
                    <th>Retention</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Name &amp; Phone / WhatsApp</td>
                    <td>Confirm prepaid orders, custom sizes, courier coordination &amp; delivery updates</td>
                    <td>Until order fulfillment &amp; support window</td>
                  </tr>
                  <tr>
                    <td>Shipping Address &amp; Pincode</td>
                    <td>Calculate distance/zone shipping rates and deliver your bags &amp; covers</td>
                    <td>As required for delivery &amp; invoicing</td>
                  </tr>
                  <tr>
                    <td>Email (Optional at Checkout / Required for Account)</td>
                    <td>Send automated order confirmations, invoices, tracking updates &amp; password resets</td>
                    <td>Until you request deletion</td>
                  </tr>
                  <tr>
                    <td>Optional Customer Account Profile</td>
                    <td>Auto-fill saved address &amp; sync order history across devices (Guest checkout needs no account)</td>
                    <td>While your account remains active</td>
                  </tr>
                  <tr>
                    <td>Promotional Updates (Optional Opt-In)</td>
                    <td>Share new launches or offers on WhatsApp/Email strictly if separately ticked</td>
                    <td>Until you opt out or request deletion</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="legal-section">
            <h2>2. Third-Party Services &amp; Embeds</h2>
            <p>{s.privacyThirdPartyNote}</p>
            <ul className="legal-list">
              <li><strong>Firebase Authentication &amp; Realtime Database:</strong> Serves public catalog items, stores encrypted customer orders (accessible only to our authorized store Admin), stores zero-PII hashed order tracking statuses, and secures optional Customer Accounts.</li>
              <li><strong>Automated Order Emails (EmailJS / Webhook, when active):</strong> Sends order confirmation &amp; dispatch emails strictly for orders you place.</li>
              <li><strong>Google Fonts:</strong> Loads typography for clean readability.</li>
              <li><strong>Google Maps Embed:</strong> Shows our fixed shop location pin in Borivali West, Mumbai.</li>
              <li><strong>WhatsApp (`wa.me`):</strong> Opened only when you click an order confirmation or inquiry button.</li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>3. Cookies &amp; Browser Storage</h2>
            <p>{s.privacyCookiesNote}</p>
          </section>

          <section className="legal-section">
            <h2>4. Your Rights Under Indian Law</h2>
            <p>{s.privacyRightsNote}</p>
          </section>

          <section className="legal-section">
            <h2>5. Grievance Officer (IT Act 2000 &amp; E-Commerce Rules 2020)</h2>
            {renderGrievanceCard()}
          </section>
        </article>
      )}

      {page === 'terms' && (
        <article className="legal-doc-card">
          <div className="legal-doc-header">
            <span className="legal-doc-kicker"><FileText size={14} /> Legal Terms</span>
            <h1>Terms &amp; Conditions</h1>
            <p className="legal-doc-sub">Please read these terms carefully before ordering from {storeName}.</p>
          </div>

          <div className="legal-two-col">
            <section className="legal-section">
              <h2>1. Acceptance of Terms</h2>
              <p>{s.termsAcceptance}</p>
            </section>

            <section className="legal-section">
              <h2>2. Transparent Pricing &amp; Payment Terms (No COD)</h2>
              <p>{s.termsPricing}</p>
              <p style={{ marginTop: '0.5rem', fontWeight: 600 }}>
                Payment Policy: Prepaid orders only via UPI, Bank Transfer, or verified online payment links. Cash on Delivery (COD) is not available.
              </p>
            </section>

            <section className="legal-section">
              <h2>3. Product Descriptions &amp; Media</h2>
              <p>{s.termsProducts}</p>
            </section>

            <section className="legal-section">
              <h2>4. Shipping &amp; Delivery</h2>
              <p>{shippingNote}</p>
            </section>

            <section className="legal-section">
              <h2>5. No Monetary Refunds &amp; Damaged Item Support</h2>
              <p>{s.termsNoRefund}</p>
            </section>

            <section className="legal-section">
              <h2>6. Governing Law &amp; Jurisdiction</h2>
              <p>{s.termsLaw}</p>
            </section>

            <section className="legal-section">
              <h2>7. Guest Checkout, Optional Accounts &amp; Tracking</h2>
              <p>
                You may place orders as a Guest without creating an account. If you create an optional Customer Account, you are responsible for keeping your password confidential. Order tracking lookup uses your Order ID and registered phone/account solely to display fulfillment status.
              </p>
            </section>
          </div>
        </article>
      )}

      {page === 'grievance' && (
        <article className="legal-doc-card">
          <div className="legal-doc-header">
            <span className="legal-doc-kicker"><UserCheck size={14} /> Consumer Protection (E-Commerce) Rules, 2020</span>
            <h1>Grievance Officer</h1>
            <p className="legal-doc-sub">Dedicated contact point for customer complaints, data requests, and order escalations.</p>
          </div>
          {renderGrievanceCard()}
        </article>
      )}

      {page === 'about' && (
        <article className="legal-doc-card">
          <div className="legal-doc-header">
            <span className="legal-doc-kicker"><Info size={14} /> Our Brand</span>
            <h1>About {storeName} (PIK Bags &amp; Covers)</h1>
            <p className="legal-doc-sub">{s.aboutHeadline}</p>
          </div>

          <div className="legal-two-col">
            <section className="legal-section">
              <h2>What We Make</h2>
              <p>{s.aboutWhatWeMake}</p>
            </section>
            <section className="legal-section">
              <h2>Direct &amp; Personal Service</h2>
              <p>{s.aboutServiceNote}</p>
            </section>
          </div>

          <div className="about-facts-strip">
            <div>
              <strong>Mumbai</strong>
              <span>Avishkar Towers, Borivali West</span>
            </div>
            <div>
              <strong>{products.length}</strong>
              <span>Active Catalog Products</span>
            </div>
            <div>
              <strong>Direct Support</strong>
              <span>WhatsApp &amp; Phone Ordering</span>
            </div>
          </div>
        </article>
      )}

      {page === 'pricing' && (
        <article className="legal-doc-card">
          <div className="legal-doc-header">
            <span className="legal-doc-kicker"><Tag size={14} /> Transparent Pricing</span>
            <h1>Pricing &amp; Shipping</h1>
            <p className="legal-doc-sub">Clear, upfront pricing with zero hidden charges for retail &amp; bulk orders.</p>
          </div>

          <div className="pricing-transparency-banner">
            <CheckCircle2 size={20} />
            <div>
              <strong>No Hidden Charges Guarantee</strong>
              <p>{shippingNote}</p>
            </div>
          </div>

          <div className="legal-two-col" style={{ marginTop: '1.75rem' }}>
            <section className="legal-section">
              <h2>1. Product &amp; Catalog Pricing</h2>
              <p>{s.pricingProductNote}</p>
            </section>

            <section className="legal-section">
              <h2>2. Bulk, Wholesale &amp; Custom Orders</h2>
              <p>{s.pricingBulkNote}</p>
            </section>

            <section className="legal-section">
              <h2>3. Shipping &amp; Delivery</h2>
              <p>{s.pricingShippingDetails}</p>
            </section>

            <section className="legal-section">
              <h2>4. Payment &amp; Billing (Prepaid Only • No COD)</h2>
              <p>{s.pricingPaymentNote}</p>
              <p style={{ marginTop: '0.5rem' }}>
                <strong>No Cash on Delivery (COD):</strong> All retail and bulk orders are fulfilled on a prepaid basis (UPI, Bank Transfer, or online payment link).
              </p>
            </section>
          </div>

          <div style={{ marginTop: '0.75rem' }}>
            <button type="button" className="btn btn-primary" onClick={onBackToShop}>
              Browse Live Catalog &amp; Prices
            </button>
          </div>
        </article>
      )}

      {page === 'contact' && (
        <article className="legal-doc-card">
          <div className="legal-doc-header">
            <span className="legal-doc-kicker"><PhoneCall size={14} /> Get In Touch</span>
            <h1>Contact {storeName}</h1>
            <p className="legal-doc-sub">Questions about sizes, bulk gifting, shipping, or existing orders? Reach us directly.</p>
          </div>

          <div className="contact-page-grid" style={{ gridTemplateColumns: '1fr' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="contact-info-list">
                <a className="contact-info-item" href={`tel:${phone}`}>
                  <PhoneCall size={18} />
                  <div>
                    <strong>Phone</strong>
                    <span>{phone}</span>
                  </div>
                </a>
                <a className="contact-info-item" href={`mailto:${email}`}>
                  <Mail size={18} />
                  <div>
                    <strong>Email</strong>
                    <span>{email}</span>
                  </div>
                </a>
                <div className="contact-info-item">
                  <MapPin size={18} />
                  <div>
                    <strong>Registered Business Address</strong>
                    <span>{address}</span>
                  </div>
                </div>
              </div>

              {s.showMapEmbed !== false && (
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
                      title="Sachin Novelty PIK Location Map"
                      tabIndex={-1}
                    />
                    <span className="contact-map-pin-badge">
                      <MapPin size={12} />
                      <span>Sachin Novelty • Fixed Shop Pin</span>
                    </span>
                  </a>
                  <a
                    className="btn btn-secondary"
                    href="https://maps.app.goo.gl/5MZBfiAMHytTAoQM8?g_st=ic"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ width: '100%', textDecoration: 'none' }}
                  >
                    <ExternalLink size={16} />
                    <span>Open in Google Maps</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
