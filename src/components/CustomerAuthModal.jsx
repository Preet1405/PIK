import { useContext, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { X, User, LogOut, Package, Check, ShieldCheck } from 'lucide-react';

export default function CustomerAuthModal() {
  const { isCustomerModalOpen } = useContext(StoreContext);
  if (!isCustomerModalOpen) return null;
  return <CustomerAuthModalInner />;
}

function CustomerAuthModalInner() {
  const {
    setIsCustomerModalOpen,
    customerUser,
    registerCustomer,
    loginCustomer,
    logoutCustomer,
    saveCustomerProfile,
    sendCustomerPasswordReset,
    setIsOrdersOpen,
    settings,
    showToast
  } = useContext(StoreContext);

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [registerConsent, setRegisterConsent] = useState(false);
  const [showAuthPolicy, setShowAuthPolicy] = useState(false);

  // Login / Register fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Signed-in Profile editor
  const [profileForm, setProfileForm] = useState(() => ({
    fullName: customerUser?.fullName || '',
    phone: customerUser?.phone || '',
    address: customerUser?.address || '',
    city: customerUser?.city || '',
    state: customerUser?.state || 'Maharashtra',
    pincode: customerUser?.pincode || '',
    country: customerUser?.country || 'India'
  }));

  const closeModal = () => setIsCustomerModalOpen(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'register' && !registerConsent) {
      setErrorMsg('Please accept the Privacy Policy and Terms & Conditions to create an account.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = mode === 'register'
        ? await registerCustomer({ fullName, email, password, phone })
        : await loginCustomer({ email, password });

      if (res.ok) {
        closeModal();
      } else {
        setErrorMsg(res.error || 'Authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const res = await sendCustomerPasswordReset(email);
    if (res.ok) {
      showToast(`✓ Password reset email sent to ${email}`);
    } else {
      setErrorMsg(res.error || 'Enter your email above first.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await saveCustomerProfile(profileForm);
      showToast('✓ Delivery profile saved!');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ecom-modal-backdrop" onClick={closeModal}>
      <div className="ecom-checkout-modal animate-scale" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
        <div className="ecom-checkout-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <User size={20} style={{ color: 'var(--accent-gold)' }} />
            <h2>{customerUser ? 'My Customer Account' : 'Customer Account (Optional)'}</h2>
          </div>
          <button type="button" className="ecom-drawer-close" onClick={closeModal} aria-label="Close account">
            <X size={18} />
          </button>
        </div>

        <div className="ecom-checkout-body">
          {customerUser ? (
            <div>
              <div className="ecom-review-address-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <strong>{customerUser.fullName || 'Customer'}</strong>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{customerUser.email}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
                  onClick={() => {
                    closeModal();
                    setIsOrdersOpen(true);
                  }}
                >
                  <Package size={14} />
                  <span>My Orders ({customerUser.savedOrderIds?.length || 0})</span>
                </button>
              </div>

              <form onSubmit={handleSaveProfile}>
                <h4 className="ecom-subhead">Saved Delivery Address (Auto-fills Checkout)</h4>
                <div className="form-two-col">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone / WhatsApp</label>
                    <input
                      type="tel"
                      className="form-control"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Shipping Address</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="House/Flat No., Building, Street"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  />
                </div>

                <div className="form-two-col">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.city}
                      onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.pincode}
                      onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.25rem' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submitting}>
                    <Check size={16} />
                    <span>{submitting ? 'Saving...' : 'Save Address'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.35)' }}
                    onClick={() => {
                      logoutCustomer();
                      closeModal();
                    }}
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div>
              <p className="ecom-small-modal-desc" style={{ marginBottom: '1rem' }}>
                Save your address &amp; track orders across any phone. <strong>Optional:</strong> You can also buy directly as a Guest without an account.
              </p>

              <div className="ecom-auth-tabs">
                <button
                  type="button"
                  className={mode === 'login' ? 'active' : ''}
                  onClick={() => { setMode('login'); setErrorMsg(''); }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={mode === 'register' ? 'active' : ''}
                  onClick={() => { setMode('register'); setErrorMsg(''); }}
                >
                  Create Account
                </button>
              </div>

              {errorMsg && <div className="alert-error" style={{ marginBottom: '1rem' }}>{errorMsg}</div>}

              <form onSubmit={handleAuthSubmit}>
                {mode === 'register' && (
                  <div className="form-two-col">
                    <div className="form-group">
                      <label className="form-label">Full Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone / WhatsApp *</label>
                      <input
                        type="tel"
                        className="form-control"
                        placeholder="+91 98XXXXXXXX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                {mode === 'register' && (
                  <div style={{ marginBottom: '0.85rem' }}>
                    <label className="ecom-consent-row">
                      <input
                        type="checkbox"
                        checked={registerConsent}
                        onChange={(e) => setRegisterConsent(e.target.checked)}
                        required
                      />
                      <span>
                        I agree to the{' '}
                        <button
                          type="button"
                          className="inline-link-btn"
                          onClick={(e) => {
                            e.preventDefault();
                            setShowAuthPolicy((v) => !v);
                          }}
                        >
                          Privacy Policy &amp; Terms
                        </button>{' '}
                        and consent to {(settings?.storeName || 'SACHIN NOVELTY').trim()} storing my saved delivery profile &amp; order history (DPDP Act 2023).
                      </span>
                    </label>
                    {showAuthPolicy && (
                      <div style={{ marginTop: '0.45rem', background: 'rgba(128,44,92,0.06)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.65rem 0.8rem', fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        Your account is optional (Guest checkout is always available). Saved details are stored securely under your private login solely to prefill checkout addresses and show your orders. Email {settings?.businessEmail || 'bagscovers1978@gmail.com'} anytime for deletion.
                      </div>
                    )}
                  </div>
                )}

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                  <ShieldCheck size={16} />
                  <span>{submitting ? 'Please wait...' : (mode === 'register' ? 'Create Account' : 'Sign In')}</span>
                </button>

                {mode === 'login' && (
                  <button
                    type="button"
                    className="ecom-continue-link"
                    style={{ display: 'block', margin: '0.85rem auto 0', fontSize: '0.82rem' }}
                    onClick={handleForgotPassword}
                  >
                    Forgot password? Send reset email
                  </button>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
