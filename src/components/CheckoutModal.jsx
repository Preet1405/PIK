import { useContext, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { getSafeHttpUrl } from '../config/cloudConfig';
import {
  X,
  CheckCircle2,
  Truck,
  Store,
  CreditCard,
  MessageSquare,
  Mail,
  Copy,
  ArrowLeft,
  ShieldCheck,
  ExternalLink,
  User
} from 'lucide-react';

export default function CheckoutModal() {
  const { isCheckoutOpen } = useContext(StoreContext);
  if (!isCheckoutOpen) return null;
  return <CheckoutModalInner />;
}

function CheckoutModalInner() {
  const {
    closeCheckout,
    checkoutItems,
    cartItems,
    settings,
    deliveryPincode,
    calculateShippingDetails,
    placeOrder,
    buildOrderSummaryText,
    sendOrderViaWhatsapp,
    sendOrderViaEmail,
    customerUser,
    setIsCustomerModalOpen,
    showToast
  } = useContext(StoreContext);

  const [step, setStep] = useState(1); // 1 = Address & Auto-Shipping, 2 = Prepaid Payment & Review, 3 = Receipt
  const [deliveryType, setDeliveryType] = useState('courier');
  const [paymentMethod, setPaymentMethod] = useState('UPI / GPay / Bank Transfer');
  const [orderNote, setOrderNote] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [promoOptIn, setPromoOptIn] = useState(false);
  const [showPolicySummary, setShowPolicySummary] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [customer, setCustomer] = useState(() => ({
    fullName: customerUser?.fullName || '',
    phone: customerUser?.phone || '',
    email: customerUser?.email || '',
    address: customerUser?.address || '',
    city: customerUser?.city || '',
    state: customerUser?.state || 'Maharashtra',
    pincode:
      customerUser?.pincode ||
      (deliveryPincode && /^\d{6}$/.test(deliveryPincode) ? deliveryPincode : ''),
    country: customerUser?.country || 'India'
  }));

  const activeItems = Array.isArray(checkoutItems) && checkoutItems.length > 0
    ? checkoutItems
    : cartItems;

  const usedCart = !(Array.isArray(checkoutItems) && checkoutItems.length > 0);
  const currency = settings.currency || '₹';
  const subtotal = activeItems.reduce(
    (sum, item) => sum + (Number(item.product.price) || 0) * (Number(item.quantity) || 1),
    0
  );

  // Automatically compute shipping charge live from customer address/pincode
  const shippingDetails = calculateShippingDetails(subtotal, deliveryType, customer);
  const shippingAmount = shippingDetails.ready ? shippingDetails.fee : 0;
  const grandTotal = subtotal + shippingAmount;

  const handleClose = () => {
    setStep(1);
    setConfirmedOrder(null);
    closeCheckout();
  };

  const handleContinueToPayment = (e) => {
    e.preventDefault();
    if (!customer.fullName.trim() || !customer.phone.trim()) {
      showToast('Please enter your name and mobile/WhatsApp number.');
      return;
    }
    if (deliveryType === 'courier' && (!customer.address.trim() || !customer.city.trim() || !customer.pincode.trim())) {
      showToast('Please complete your shipping address and pincode.');
      return;
    }
    if (!consentChecked) {
      showToast('Please accept the privacy & order terms to proceed.');
      return;
    }
    setStep(2);
  };

  const handleConfirmOrder = async () => {
    setIsPlacingOrder(true);
    try {
      const created = await placeOrder({
        items: activeItems,
        customer: {
          ...customer,
          fullName: customer.fullName.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim(),
          address: customer.address.trim(),
          city: customer.city.trim(),
          state: customer.state.trim(),
          pincode: customer.pincode.trim(),
          country: customer.country.trim() || 'India'
        },
        deliveryType,
        paymentMethod,
        orderNote,
        promoOptIn,
        usedCart
      });
      setConfirmedOrder(created);
      setStep(3);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleCopySummary = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(buildOrderSummaryText(confirmedOrder).replace(/\*/g, ''));
      showToast('✓ Order summary copied!');
    } catch {
      showToast('Could not copy automatically.');
    }
  };

  const handleCopyUpi = async () => {
    if (!settings.upiId) return;
    try {
      await navigator.clipboard.writeText(settings.upiId);
      showToast(`✓ Copied UPI ID: ${settings.upiId}`);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="ecom-modal-backdrop" onClick={handleClose}>
      <div className="ecom-checkout-modal animate-scale" onClick={(e) => e.stopPropagation()}>
        <div className="ecom-checkout-header">
          <div>
            <h2>{step === 3 ? 'Order Placed' : 'Secure Prepaid Checkout'}</h2>
            <div className="ecom-checkout-steps">
              <span className={step >= 1 ? 'active' : ''}>1. Address &amp; Shipping</span>
              <span>›</span>
              <span className={step >= 2 ? 'active' : ''}>2. Prepaid Payment</span>
              <span>›</span>
              <span className={step >= 3 ? 'active' : ''}>3. Receipt</span>
            </div>
          </div>
          <button type="button" className="ecom-drawer-close" onClick={handleClose} aria-label="Close checkout">
            <X size={20} />
          </button>
        </div>

        <div className="ecom-checkout-body">
          {step !== 3 && activeItems.length === 0 && (
            <div className="ecom-drawer-empty">
              <h4>Your checkout cart is empty</h4>
              <p>Please add at least one product to your cart before checking out.</p>
              <button type="button" className="btn btn-primary" onClick={handleClose}>
                Continue Shopping
              </button>
            </div>
          )}

          {step === 1 && activeItems.length > 0 && (
            <form onSubmit={handleContinueToPayment} className="ecom-checkout-grid">
              <div className="ecom-checkout-form-col">
                <div className="ecom-guest-bar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <User size={15} />
                    <span>
                      {customerUser
                        ? <>Signed in as <strong>{customerUser.fullName || customerUser.email}</strong></>
                        : <>Ordering as <strong>Guest</strong> (no signup needed)</>}
                    </span>
                  </div>
                  {!customerUser && (
                    <button
                      type="button"
                      className="inline-link-btn"
                      onClick={() => {
                        handleClose();
                        setIsCustomerModalOpen(true);
                      }}
                    >
                      Sign In / Save Address
                    </button>
                  )}
                </div>

                <div className="ecom-delivery-mode-cards">
                  <button
                    type="button"
                    className={`ecom-mode-card ${deliveryType === 'courier' ? 'active' : ''}`}
                    onClick={() => setDeliveryType('courier')}
                  >
                    <Truck size={18} />
                    <div>
                      <strong>Home / Courier Delivery</strong>
                      <span>Auto-calculates shipping from address</span>
                    </div>
                  </button>

                  {settings.enablePickup !== false && (
                    <button
                      type="button"
                      className={`ecom-mode-card ${deliveryType === 'pickup' ? 'active' : ''}`}
                      onClick={() => setDeliveryType('pickup')}
                    >
                      <Store size={18} />
                      <div>
                        <strong>Store Pickup (Free)</strong>
                        <span>Avishkar Towers, Borivali West</span>
                      </div>
                    </button>
                  )}
                </div>

                <div className="form-two-col">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Recipient full name"
                      value={customer.fullName}
                      onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mobile / WhatsApp Number *</label>
                    <input
                      type="tel"
                      className="form-control"
                      placeholder="+91 98XXXXXXXX"
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address (Recommended — receives order confirmation mail)</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="you@example.com"
                    value={customer.email}
                    onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  />
                </div>

                {deliveryType === 'courier' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Full Shipping Address *</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="House/Flat No., Building, Street, Landmark"
                        value={customer.address}
                        onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-two-col">
                      <div className="form-group">
                        <label className="form-label">City *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Mumbai"
                          value={customer.city}
                          onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Pincode / ZIP *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. 400092"
                          value={customer.pincode}
                          onChange={(e) => setCustomer({ ...customer, pincode: e.target.value })}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-two-col">
                      <div className="form-group">
                        <label className="form-label">State</label>
                        <input
                          type="text"
                          className="form-control"
                          value={customer.state}
                          onChange={(e) => setCustomer({ ...customer, state: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Country</label>
                        <input
                          type="text"
                          className="form-control"
                          value={customer.country}
                          onChange={(e) => setCustomer({ ...customer, country: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Live Automatic Distance-Based Shipping Banner */}
                    <div className={`ecom-auto-ship-banner ${shippingDetails.ready ? 'ready' : ''}`}>
                      <Truck size={16} />
                      <div>
                        <strong>
                          {shippingDetails.ready
                            ? `${shippingDetails.zone} — ${shippingAmount === 0 ? 'FREE' : `${currency}${shippingAmount.toLocaleString()}`}`
                            : 'Automatic Distance Shipping Calculator'}
                        </strong>
                        <span>
                          {shippingDetails.ready
                            ? (shippingDetails.breakdown || `Shipping charge added automatically: ${currency}${shippingAmount.toLocaleString()}`)
                            : 'Enter your full address & pincode above. Mumbai local delivery charges scale strictly by distance from Borivali West (400092) — actual courier cost only.'}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label className="form-label">Custom Size / Packaging Notes (Optional)</label>
                  <textarea
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    placeholder="Any custom cover size, gifting note, or bulk requirement..."
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                  />
                </div>

                <label className="ecom-consent-row">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    required
                  />
                  <span>
                    I accept the{' '}
                    <button
                      type="button"
                      className="inline-link-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        setShowPolicySummary((v) => !v);
                      }}
                    >
                      Privacy Policy &amp; Terms
                    </button>
                    , and consent to {(settings.storeName || 'SACHIN NOVELTY').trim()} processing these order details under DPDP Act 2023 (Prepaid only, no COD • 7-day damaged-item replacement, no monetary refunds).
                  </span>
                </label>

                {showPolicySummary && (
                  <div style={{ background: 'rgba(128,44,92,0.06)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.7rem 0.85rem', fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.75rem' }}>
                    <strong>Key Privacy &amp; Order Terms Summary:</strong>
                    <ul style={{ margin: '0.35rem 0 0 1.1rem', padding: 0 }}>
                      <li><strong>Data Use (DPDP Act 2023):</strong> Contact &amp; address details are used strictly to verify prepaid payment, compute shipping, and fulfill your order. We never sell data or run ad pixels.</li>
                      <li><strong>Payment:</strong> Prepaid orders only (UPI, Bank Transfer, or verified Payment Link). No Cash on Delivery (COD).</li>
                      <li><strong>No Monetary Refunds:</strong> Confirmed orders are final; damaged/wrong items reported within 7 days with an unboxing photo/video are eligible for replacement assistance.</li>
                      <li><strong>Rights:</strong> Request access, correction, or deletion anytime via {settings.businessEmail || 'bagscovers1978@gmail.com'}.</li>
                    </ul>
                  </div>
                )}

                <label className="ecom-consent-row">
                  <input
                    type="checkbox"
                    checked={promoOptIn}
                    onChange={(e) => setPromoOptIn(e.target.checked)}
                  />
                  <span>
                    Optional: Send me new product launches, festive offers &amp; restock updates on WhatsApp or Email.
                  </span>
                </label>

                <button type="submit" className="btn ecom-btn-buy" style={{ width: '100%', padding: '0.9rem' }}>
                  Continue to Payment ({currency}{grandTotal.toLocaleString()})
                </button>
              </div>

              <div className="ecom-checkout-summary-col">
                <h4>Order Summary ({activeItems.length})</h4>
                <div className="ecom-checkout-mini-list">
                  {activeItems.map(({ product, quantity }) => (
                    <div key={product.id} className="ecom-checkout-mini-item">
                      <span>{product.name} × {quantity}</span>
                      <strong>{currency}{((Number(product.price) || 0) * quantity).toLocaleString()}</strong>
                    </div>
                  ))}
                </div>
                <div className="ecom-summary-row">
                  <span>Items Subtotal</span>
                  <strong>{currency}{subtotal.toLocaleString()}</strong>
                </div>
                <div className="ecom-summary-row muted">
                  <span>Shipping ({shippingDetails.ready ? shippingDetails.zone : 'Pending'})</span>
                  <strong>
                    {deliveryType === 'pickup'
                      ? 'Free'
                      : shippingDetails.ready
                        ? (shippingAmount === 0 ? 'Free' : `+${currency}${shippingAmount.toLocaleString()}`)
                        : 'Enter address'}
                  </strong>
                </div>
                <div className="ecom-summary-total">
                  <span>Total Payable</span>
                  <strong>{currency}{grandTotal.toLocaleString()}</strong>
                </div>
                <p className="ecom-policy-small">
                  Prepaid orders only (UPI, Bank Transfer, or Online Payment Link). Cash on Delivery is not available.
                </p>
              </div>
            </form>
          )}

          {step === 2 && activeItems.length > 0 && (
            <div className="ecom-checkout-grid">
              <div className="ecom-checkout-form-col">
                <button type="button" className="ecom-back-link" onClick={() => setStep(1)}>
                  <ArrowLeft size={15} />
                  <span>Edit Delivery Details</span>
                </button>

                <div className="ecom-review-address-box">
                  <strong>
                    {deliveryType === 'pickup' ? 'Pickup Customer:' : 'Delivering to:'} {customer.fullName} ({customer.phone})
                  </strong>
                  <p>
                    {deliveryType === 'pickup'
                      ? `Self Pickup at ${settings.businessAddress || 'Avishkar Towers, Borivali West, Mumbai'}`
                      : `${customer.address}, ${customer.city}, ${customer.state} - ${customer.pincode}, ${customer.country}`}
                  </p>
                </div>

                <h4 className="ecom-subhead">Select Prepaid Payment Method (No COD)</h4>
                <div className="ecom-payment-options">
                  <label className={`ecom-pay-option ${paymentMethod === 'UPI / GPay / Bank Transfer' ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="payMethod"
                      checked={paymentMethod === 'UPI / GPay / Bank Transfer'}
                      onChange={() => setPaymentMethod('UPI / GPay / Bank Transfer')}
                    />
                    <CreditCard size={18} />
                    <div>
                      <strong>UPI / GPay / PhonePe / Bank Transfer</strong>
                      <span>
                        {settings.upiId
                          ? `Shop UPI: ${settings.upiId} — pay exact total (${currency}${grandTotal.toLocaleString()}) after placing order.`
                          : 'Receive official UPI QR / bank details immediately to complete prepaid payment.'}
                      </span>
                    </div>
                  </label>

                  {settings.paymentLinkUrl && (
                    <label className={`ecom-pay-option ${paymentMethod === 'Online Payment Gateway Link' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="payMethod"
                        checked={paymentMethod === 'Online Payment Gateway Link'}
                        onChange={() => setPaymentMethod('Online Payment Gateway Link')}
                      />
                      <ShieldCheck size={18} />
                      <div>
                        <strong>Online Card / NetBanking / UPI Link</strong>
                        <span>Direct verified payment link provided on next screen.</span>
                      </div>
                    </label>
                  )}
                </div>

                <p className="ecom-policy-small" style={{ marginTop: '0.75rem' }}>
                  Cash on Delivery (COD) is not offered. Orders are dispatched once prepaid payment is confirmed.
                </p>

                <button
                  type="button"
                  className="btn ecom-btn-buy"
                  style={{ width: '100%', padding: '0.95rem', marginTop: '1rem' }}
                  disabled={isPlacingOrder}
                  onClick={handleConfirmOrder}
                >
                  <CheckCircle2 size={18} />
                  <span>{isPlacingOrder ? 'Placing Order...' : `Place Prepaid Order (${currency}${grandTotal.toLocaleString()})`}</span>
                </button>
              </div>

              <div className="ecom-checkout-summary-col">
                <h4>Review Order</h4>
                <div className="ecom-checkout-mini-list">
                  {activeItems.map(({ product, quantity }) => (
                    <div key={product.id} className="ecom-checkout-mini-item">
                      <span>{product.name} × {quantity}</span>
                      <strong>{currency}{((Number(product.price) || 0) * quantity).toLocaleString()}</strong>
                    </div>
                  ))}
                </div>
                <div className="ecom-summary-row">
                  <span>Subtotal</span>
                  <strong>{currency}{subtotal.toLocaleString()}</strong>
                </div>
                <div className="ecom-summary-row muted">
                  <span>Shipping ({shippingDetails.zone})</span>
                  <strong>{shippingAmount === 0 ? 'Free' : `+${currency}${shippingAmount.toLocaleString()}`}</strong>
                </div>
                <div className="ecom-summary-total">
                  <span>Grand Total</span>
                  <strong>{currency}{grandTotal.toLocaleString()}</strong>
                </div>
              </div>
            </div>
          )}

          {step === 3 && confirmedOrder && (
            <div className="ecom-order-success animate-fade">
              <div className="ecom-success-icon">
                <CheckCircle2 size={44} />
              </div>
              <h3>Order Placed Successfully!</h3>
              <p className="ecom-order-id-pill">Order ID: <strong>{confirmedOrder.orderId}</strong></p>

              {confirmedOrder.autoEmailStatus === 'sent' && confirmedOrder.customer?.email && (
                <div className="ecom-upi-card" style={{ justifyContent: 'center' }}>
                  <span>✓ Automated order email sent to <strong>{confirmedOrder.customer.email}</strong></span>
                </div>
              )}

              <p className="ecom-success-sub">
                Your order is queued in our Admin Orders Desk and saved in <strong>My Orders</strong>. Tap below to send this order on WhatsApp for fastest confirmation &amp; dispatch.
              </p>

              <div className="ecom-receipt-box">
                {confirmedOrder.items.map((item, idx) => (
                  <div key={idx} className="ecom-checkout-mini-item">
                    <span>{item.name} × {item.quantity}</span>
                    <strong>{confirmedOrder.currency}{item.lineTotal.toLocaleString()}</strong>
                  </div>
                ))}
                <div className="ecom-checkout-mini-item" style={{ color: 'var(--text-secondary)' }}>
                  <span>Shipping ({confirmedOrder.shippingZone || 'Standard'})</span>
                  <strong>
                    {confirmedOrder.shippingAmount === 0
                      ? 'Free'
                      : `${confirmedOrder.currency}${Number(confirmedOrder.shippingAmount).toLocaleString()}`}
                  </strong>
                </div>
                <div className="ecom-summary-total" style={{ marginTop: '0.5rem' }}>
                  <span>Grand Total ({confirmedOrder.paymentMethod})</span>
                  <strong>{confirmedOrder.currency}{confirmedOrder.total.toLocaleString()}</strong>
                </div>
              </div>

              {settings.upiId && (
                <div className="ecom-upi-card">
                  <span>Direct Shop UPI ID: <strong>{settings.upiId}</strong></span>
                  <button type="button" className="btn btn-secondary" onClick={handleCopyUpi}>
                    <Copy size={14} />
                    <span>Copy UPI ID</span>
                  </button>
                </div>
              )}

              {getSafeHttpUrl(settings.paymentLinkUrl) && (
                <a
                  href={getSafeHttpUrl(settings.paymentLinkUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ width: '100%', marginBottom: '0.75rem' }}
                >
                  <ExternalLink size={16} />
                  <span>Open Online Payment Link</span>
                </a>
              )}

              <div className="ecom-success-actions">
                <button
                  type="button"
                  className="btn btn-whatsapp"
                  onClick={() => sendOrderViaWhatsapp(confirmedOrder)}
                >
                  <MessageSquare size={17} />
                  <span>Send Order on WhatsApp</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => sendOrderViaEmail(confirmedOrder)}
                >
                  <Mail size={16} />
                  <span>Send via Email</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCopySummary}
                >
                  <Copy size={16} />
                  <span>Copy Summary</span>
                </button>
              </div>

              <button type="button" className="ecom-continue-link" onClick={handleClose}>
                Continue Shopping
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
