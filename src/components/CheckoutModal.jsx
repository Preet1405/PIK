import { useContext, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { getSafeHttpUrl } from '../config/cloudConfig';
import {
  X,
  CheckCircle2,
  Truck,
  MessageSquare,
  Mail,
  Copy,
  ArrowLeft,
  ShieldCheck,
  ExternalLink,
  User,
  Clock
} from 'lucide-react';

// Load official Razorpay Standard Checkout SDK lazily on demand
function loadRazorpaySdk() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutModal() {
  const { isCheckoutOpen, razorpayCallbackOrder } = useContext(StoreContext);
  if (!isCheckoutOpen) return null;
  return <CheckoutModalInner key={razorpayCallbackOrder?.orderId || 'new'} />;
}

function CheckoutModalInner() {
  const {
    closeCheckout,
    checkoutItems,
    razorpayCallbackOrder,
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

  const [step, setStep] = useState(() => (razorpayCallbackOrder ? 3 : 1)); // 1 = Address & Auto-Shipping, 2 = Pay via Razorpay, 3 = Receipt
  const deliveryType = 'courier';
  const paymentMethod = 'Razorpay Online Payment';
  const [razorpayOpened, setRazorpayOpened] = useState(false);
  const [orderNote, setOrderNote] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [promoOptIn, setPromoOptIn] = useState(false);
  const [showPolicySummary, setShowPolicySummary] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(() => razorpayCallbackOrder || null);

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
  const razorpayKeyId = (settings.razorpayKeyId || '').trim();
  const hasRazorpaySdk = razorpayKeyId.startsWith('rzp_');
  const razorpayUrl = getSafeHttpUrl(settings.paymentLinkUrl);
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
    setRazorpayOpened(false);
    setPaymentError('');
    closeCheckout();
  };

  const getCleanCustomer = () => ({
    ...customer,
    fullName: customer.fullName.trim(),
    phone: customer.phone.trim(),
    email: customer.email.trim(),
    address: customer.address.trim(),
    city: customer.city.trim(),
    state: customer.state.trim(),
    pincode: customer.pincode.trim(),
    country: customer.country.trim() || 'India'
  });

  // Launch Razorpay Standard Checkout popup (auto-confirms immediately on Razorpay success)
  const handleRazorpayPopupPay = async () => {
    setPaymentError('');
    setIsPlacingOrder(true);
    try {
      const loaded = await loadRazorpaySdk();
      if (!loaded || !window.Razorpay) {
        setPaymentError('Could not load Razorpay Checkout. Check your internet connection and try again.');
        setIsPlacingOrder(false);
        return;
      }

      const cleanCustomer = getCleanCustomer();
      const options = {
        key: razorpayKeyId,
        amount: Math.max(100, Math.round(grandTotal * 100)), // Razorpay expects paise
        currency: 'INR',
        name: (settings.storeName || 'SACHIN NOVELTY').trim(),
        description: `${activeItems.length} item(s) — ${cleanCustomer.fullName}`,
        prefill: {
          name: cleanCustomer.fullName,
          email: cleanCustomer.email || undefined,
          contact: cleanCustomer.phone
        },
        notes: {
          pincode: cleanCustomer.pincode,
          city: cleanCustomer.city
        },
        theme: {
          color: '#802c5c'
        },
        handler: async (response) => {
          const rzpId = (response?.razorpay_payment_id || '').trim();
          const created = await placeOrder({
            items: activeItems,
            customer: cleanCustomer,
            deliveryType,
            paymentMethod,
            paymentStatus: rzpId ? 'Paid' : 'Pending',
            paymentRef: rzpId,
            autoConfirm: Boolean(rzpId),
            orderNote,
            promoOptIn,
            usedCart
          });
          setConfirmedOrder(created);
          setStep(3);
          setIsPlacingOrder(false);
        },
        modal: {
          ondismiss: () => {
            setIsPlacingOrder(false);
            setPaymentError('Payment window was closed before completing payment. Order was NOT confirmed.');
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setIsPlacingOrder(false);
        setPaymentError(resp?.error?.description || 'Razorpay payment failed. Please try again.');
      });
      rzp.open();
    } catch {
      setIsPlacingOrder(false);
      setPaymentError('Could not start Razorpay checkout. Please try again.');
    }
  };

  // Open external Razorpay Payment Link & reveal clean single Proceed button (no Step B clutter)
  const handleOpenPaymentLink = () => {
    if (!razorpayUrl) {
      showToast('Razorpay payment link is not configured yet.');
      return;
    }
    setPaymentError('');
    try {
      sessionStorage.setItem(
        'pik_pending_rzp_checkout',
        JSON.stringify({
          items: activeItems,
          customer: getCleanCustomer(),
          deliveryType,
          paymentMethod,
          orderNote,
          promoOptIn,
          usedCart
        })
      );
    } catch {
      // Ignore storage quota errors
    }
    window.open(razorpayUrl, '_blank', 'noopener,noreferrer');
    setRazorpayOpened(true);
  };

  const handleProceedAfterPaymentLink = async () => {
    setIsPlacingOrder(true);
    try {
      sessionStorage.removeItem('pik_pending_rzp_checkout');
      const created = await placeOrder({
        items: activeItems,
        customer: getCleanCustomer(),
        deliveryType,
        paymentMethod,
        paymentStatus: 'Pending',
        autoConfirm: false,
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

  const handleContinueToPayment = (e) => {
    e.preventDefault();
    if (!customer.fullName.trim() || !customer.phone.trim()) {
      showToast('Please enter your name and mobile/WhatsApp number.');
      return;
    }
    if (!customer.address.trim() || !customer.city.trim() || !customer.pincode.trim()) {
      showToast('Please complete your shipping address and pincode.');
      return;
    }
    if (!consentChecked) {
      showToast('Please accept the privacy & order terms to proceed.');
      return;
    }
    setStep(2);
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

  const handleCopyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(grandTotal));
      showToast(`✓ Copied exact amount: ${currency}${grandTotal}`);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="ecom-modal-backdrop" onClick={handleClose}>
      <div className="ecom-checkout-modal animate-scale" onClick={(e) => e.stopPropagation()}>
        <div className="ecom-checkout-header">
          <div>
            <h2>
              {step === 3
                ? confirmedOrder?.paymentStatus === 'Paid'
                  ? 'Order Confirmed — Payment Done'
                  : 'Order Submitted (Verification Pending)'
                : 'Razorpay Prepaid Checkout'}
            </h2>
            <div className="ecom-checkout-steps">
              <span className={step >= 1 ? 'active' : ''}>1. Address &amp; Shipping</span>
              <span>›</span>
              <span className={step >= 2 ? 'active' : ''}>2. Pay via Razorpay</span>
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
                  {activeItems.map(({ product, quantity }) => {
                    const thumb =
                      product.imageUrl ||
                      (Array.isArray(product.imageUrls) && product.imageUrls[0]) ||
                      '';
                    return (
                      <div key={product.id} className="ecom-checkout-mini-item">
                        <div className="ecom-order-item-left">
                          {thumb && <img src={thumb} alt={product.name} className="ecom-checkout-mini-thumb" />}
                          <span>{product.name} × {quantity}</span>
                        </div>
                        <strong>{currency}{((Number(product.price) || 0) * quantity).toLocaleString()}</strong>
                      </div>
                    );
                  })}
                </div>
                <div className="ecom-summary-row">
                  <span>Items Subtotal</span>
                  <strong>{currency}{subtotal.toLocaleString()}</strong>
                </div>
                <div className="ecom-summary-row muted">
                  <span>Shipping ({shippingDetails.ready ? shippingDetails.zone : 'Pending'})</span>
                  <strong>
                    {shippingDetails.ready
                      ? (shippingAmount === 0 ? 'Free' : `+${currency}${shippingAmount.toLocaleString()}`)
                      : 'Enter address'}
                  </strong>
                </div>
                <div className="ecom-summary-total">
                  <span>Total Payable</span>
                  <strong>{currency}{grandTotal.toLocaleString()}</strong>
                </div>
                <p className="ecom-policy-small">
                  Prepaid orders only via Razorpay (UPI, Cards, NetBanking &amp; Wallets). Cash on Delivery is not available.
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
                    Delivering to: {customer.fullName} ({customer.phone})
                  </strong>
                  <p>
                    {customer.address}, {customer.city}, {customer.state} - {customer.pincode}, {customer.country}
                  </p>
                </div>

                <h4 className="ecom-subhead">Pay with Razorpay (Only Payment Option • No COD)</h4>
                <div className="ecom-razorpay-box">
                  <div className="ecom-pay-option active" style={{ cursor: 'default' }}>
                    <ShieldCheck size={20} style={{ color: 'var(--accent-gold)', flexShrink: 0, marginTop: '2px' }} />
                    <div style={{ flex: 1 }}>
                      <strong>Razorpay Secure Online Payment</strong>
                      <span>
                        Supports UPI (GPay, PhonePe, Paytm), Debit/Credit Cards, NetBanking &amp; Wallets.
                      </span>
                    </div>
                  </div>

                  <div className="ecom-razorpay-amount-row">
                    <div>
                      <small>Exact Amount to Pay</small>
                      <strong>{currency}{grandTotal.toLocaleString()}</strong>
                    </div>
                    {!hasRazorpaySdk && (
                      <button type="button" className="btn btn-secondary" style={{ fontSize: '0.78rem', padding: '0.45rem 0.75rem' }} onClick={handleCopyAmount}>
                        <Copy size={13} />
                        <span>Copy Amount</span>
                      </button>
                    )}
                  </div>

                  {paymentError && (
                    <div className="alert-error" style={{ marginBottom: '0.25rem' }}>{paymentError}</div>
                  )}

                  {hasRazorpaySdk ? (
                    <button
                      type="button"
                      className="btn ecom-btn-buy"
                      style={{ width: '100%', padding: '0.95rem' }}
                      disabled={isPlacingOrder}
                      onClick={handleRazorpayPopupPay}
                    >
                      <ShieldCheck size={18} />
                      <span>
                        {isPlacingOrder
                          ? 'Processing Razorpay Payment...'
                          : `Pay ${currency}${grandTotal.toLocaleString()} & Confirm Order`}
                      </span>
                    </button>
                  ) : razorpayUrl ? (
                    !razorpayOpened ? (
                      <button
                        type="button"
                        className="btn ecom-btn-buy"
                        style={{ width: '100%', padding: '0.95rem' }}
                        onClick={handleOpenPaymentLink}
                      >
                        <ExternalLink size={17} />
                        <span>Pay {currency}{grandTotal.toLocaleString()} on Razorpay</span>
                      </button>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        <div className="ecom-payment-status pending" style={{ marginBottom: 0 }}>
                          <strong>Razorpay page opened for {currency}{grandTotal.toLocaleString()}.</strong>
                          <span>Once your payment is complete on Razorpay, click Proceed below.</span>
                        </div>
                        <button
                          type="button"
                          className="btn ecom-btn-buy"
                          style={{ width: '100%', padding: '0.95rem' }}
                          disabled={isPlacingOrder}
                          onClick={handleProceedAfterPaymentLink}
                        >
                          <CheckCircle2 size={18} />
                          <span>
                            {isPlacingOrder
                              ? 'Submitting...'
                              : `Proceed — Payment Done (${currency}${grandTotal.toLocaleString()})`}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="ecom-continue-link"
                          onClick={handleOpenPaymentLink}
                          style={{ fontSize: '0.8rem' }}
                        >
                          Open Razorpay Page Again
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="alert-error" style={{ marginTop: '0.5rem' }}>
                      Razorpay is not configured yet in Admin Settings. Please ask the store owner to add their Razorpay Key ID or Payment Link URL.
                    </div>
                  )}
                </div>

                <p className="ecom-policy-small" style={{ marginTop: '0.75rem' }}>
                  Orders are confirmed only after Razorpay payment completion. Cash on Delivery (COD) is not available.
                </p>
              </div>

              <div className="ecom-checkout-summary-col">
                <h4>Review Order</h4>
                <div className="ecom-checkout-mini-list">
                  {activeItems.map(({ product, quantity }) => {
                    const thumb =
                      product.imageUrl ||
                      (Array.isArray(product.imageUrls) && product.imageUrls[0]) ||
                      '';
                    return (
                      <div key={product.id} className="ecom-checkout-mini-item">
                        <div className="ecom-order-item-left">
                          {thumb && <img src={thumb} alt={product.name} className="ecom-checkout-mini-thumb" />}
                          <span>{product.name} × {quantity}</span>
                        </div>
                        <strong>{currency}{((Number(product.price) || 0) * quantity).toLocaleString()}</strong>
                      </div>
                    );
                  })}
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
              {confirmedOrder.paymentStatus === 'Paid' ? (
                <>
                  <div className="ecom-success-icon" style={{ color: '#22c55e' }}>
                    <CheckCircle2 size={44} />
                  </div>
                  <h3>Order Confirmed — Payment Done!</h3>
                  <p className="ecom-order-id-pill">Order ID: <strong>{confirmedOrder.orderId}</strong></p>

                  <div className="ecom-payment-status paid" style={{ marginBottom: '0.85rem', textAlign: 'left' }}>
                    <strong>
                      ✓ Payment Done — {confirmedOrder.currency}{Number(confirmedOrder.paidAmount || confirmedOrder.total).toLocaleString()} ({confirmedOrder.paymentMethod})
                    </strong>
                    {confirmedOrder.paymentRef && <span>Razorpay Payment ID: {confirmedOrder.paymentRef}</span>}
                  </div>
                </>
              ) : (
                <>
                  <div className="ecom-success-icon" style={{ color: '#fbbf24' }}>
                    <Clock size={44} />
                  </div>
                  <h3>Order Submitted — Payment Verification Pending</h3>
                  <p className="ecom-order-id-pill">Order ID: <strong>{confirmedOrder.orderId}</strong></p>

                  <div className="ecom-payment-status pending" style={{ marginBottom: '0.85rem', textAlign: 'left' }}>
                    <strong>
                      ⏳ Payment Verification Pending — {confirmedOrder.currency}{Number(confirmedOrder.total).toLocaleString()} ({confirmedOrder.paymentMethod})
                    </strong>
                    <span>
                      Your order stays Pending until {settings.storeName || 'SACHIN NOVELTY'} verifies your Razorpay payment.
                    </span>
                  </div>
                </>
              )}

              {confirmedOrder.autoEmailStatus === 'sent' && confirmedOrder.customer?.email && (
                <div className="ecom-upi-card" style={{ justifyContent: 'center' }}>
                  <span>✓ Order receipt email sent to <strong>{confirmedOrder.customer.email}</strong></span>
                </div>
              )}

              <p className="ecom-success-sub">
                Saved in <strong>My Orders</strong>. Share your Razorpay payment screenshot on WhatsApp for fastest verification &amp; confirmation.
              </p>

              <div className="ecom-receipt-box">
                {confirmedOrder.items.map((item, idx) => (
                  <div key={idx} className="ecom-checkout-mini-item">
                    <div className="ecom-order-item-left">
                      {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="ecom-checkout-mini-thumb" />}
                      <span>{item.name} × {item.quantity}</span>
                    </div>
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
                  <span>Order Total ({confirmedOrder.paymentMethod})</span>
                  <strong>{confirmedOrder.currency}{confirmedOrder.total.toLocaleString()}</strong>
                </div>
              </div>

              <div className="ecom-success-actions">
                <button
                  type="button"
                  className="btn btn-whatsapp"
                  onClick={() => sendOrderViaWhatsapp(confirmedOrder)}
                >
                  <MessageSquare size={17} />
                  <span>Send Payment Proof on WhatsApp</span>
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
