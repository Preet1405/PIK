import { useContext, useEffect, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { X, Package, MessageSquare, ShoppingCart, MapPin, RefreshCw, Search, User, CheckCircle2, Clock } from 'lucide-react';

export default function OrdersDrawer() {
  const {
    isOrdersOpen,
    setIsOrdersOpen,
    orders,
    products,
    customerUser,
    setIsCustomerModalOpen,
    addToCart,
    sendOrderViaWhatsapp,
    refreshCustomerOrdersStatus,
    lookupOrderByIdAndPhone,
    showToast
  } = useContext(StoreContext);

  const [lookupId, setLookupId] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);

  useEffect(() => {
    if (isOrdersOpen) {
      refreshCustomerOrdersStatus();
    }
  }, [isOrdersOpen, refreshCustomerOrdersStatus]);

  if (!isOrdersOpen) return null;

  const handleLookupSubmit = async (e) => {
    e.preventDefault();
    setIsLookingUp(true);
    setLookupError('');
    try {
      const res = await lookupOrderByIdAndPhone(lookupId, lookupPhone);
      if (res.ok) {
        setLookupId('');
        setLookupPhone('');
        showToast(`✓ Loaded order ${res.order.orderId}`);
      } else {
        setLookupError(res.error || 'Order not found.');
      }
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleReorder = (order) => {
    let added = 0;
    order.items.forEach((item) => {
      const liveProd = products.find((p) => p.id === item.productId);
      if (liveProd && liveProd.inStock !== false) {
        addToCart(liveProd, item.quantity, false);
        added += 1;
      }
    });
    if (added > 0) {
      setIsOrdersOpen(false);
    }
  };

  return (
    <div className="ecom-drawer-backdrop" onClick={() => setIsOrdersOpen(false)}>
      <aside className="ecom-drawer animate-fade" onClick={(e) => e.stopPropagation()} aria-label="My Orders">
        <div className="ecom-drawer-header">
          <div className="ecom-drawer-title">
            <Package size={20} />
            <h3>My Orders ({orders.length})</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            {orders.length > 0 && (
              <button
                type="button"
                className="ecom-drawer-close"
                onClick={() => refreshCustomerOrdersStatus()}
                title="Refresh order status"
                aria-label="Refresh order status"
              >
                <RefreshCw size={15} />
              </button>
            )}
            <button
              type="button"
              className="ecom-drawer-close"
              onClick={() => setIsOrdersOpen(false)}
              aria-label="Close orders"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="ecom-drawer-body">
          {/* Track Any Order by Order ID + Phone (Works Across Devices & Guest Orders) */}
          <form onSubmit={handleLookupSubmit} className="ecom-lookup-box">
            <div className="ecom-lookup-head">
              <Search size={14} />
              <span>Track Order by ID &amp; Mobile</span>
            </div>
            <div className="ecom-lookup-inputs">
              <input
                type="text"
                className="form-control"
                placeholder="Order ID (e.g. PIK-20261214-A1B2C3D4)"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
              />
              <input
                type="tel"
                className="form-control"
                placeholder="Mobile Number"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
              />
            </div>
            {lookupError && <p className="ecom-lookup-error">{lookupError}</p>}
            <button type="submit" className="btn btn-secondary" style={{ width: '100%', padding: '0.45rem 0.75rem', fontSize: '0.8rem' }} disabled={isLookingUp}>
              {isLookingUp ? 'Checking...' : 'Find & Track Order'}
            </button>
          </form>

          {!customerUser && (
            <div className="ecom-account-nudge">
              <span>Want your orders synced automatically across devices?</span>
              <button
                type="button"
                className="inline-link-btn"
                onClick={() => {
                  setIsOrdersOpen(false);
                  setIsCustomerModalOpen(true);
                }}
              >
                <User size={13} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                Sign In / Create Account
              </button>
            </div>
          )}

          {orders.length === 0 ? (
            <div className="ecom-drawer-empty">
              <Package size={44} />
              <h4>No orders on this device yet</h4>
              <p>Place an order or use &quot;Track Order by ID &amp; Mobile&quot; above to view live order updates.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsOrdersOpen(false)}
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <div className="ecom-orders-list">
              {orders.map((order) => {
                const isCancelled = order.status === 'Cancelled';
                const isPaid =
                  !isCancelled &&
                  (order.paymentStatus === 'Paid' ||
                    ['Confirmed', 'Packed', 'Shipped', 'Delivered'].includes(order.status));
                const curr = order.currency || '₹';
                const orderAmount = Number(isPaid && order.paidAmount ? order.paidAmount : order.total) || 0;

                return (
                <div key={order.orderId} className="ecom-order-card">
                  <div className="ecom-order-card-head">
                    <div>
                      <strong>{order.orderId}</strong>
                      <span>
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                    <span className={`ecom-order-status-pill status-${String(order.status || 'pending').toLowerCase().replace(/[^a-z]/g, '')}`}>
                      {order.status}
                    </span>
                  </div>

                  {/* Prominent Payment Done / Pending Verification Pill with Amount */}
                  <div className={`ecom-payment-status ${isPaid ? 'paid' : isCancelled ? 'cancelled' : 'pending'}`}>
                    {isPaid ? (
                      <>
                        <strong>
                          <CheckCircle2 size={14} style={{ verticalAlign: 'text-bottom', marginRight: '5px' }} />
                          Payment Done — {curr}{orderAmount.toLocaleString()} ({order.paymentMethod || 'Razorpay'})
                        </strong>
                        {order.paymentRef && <span>Razorpay Ref: {order.paymentRef}</span>}
                      </>
                    ) : isCancelled ? (
                      <strong>Order Cancelled • {curr}{orderAmount.toLocaleString()}</strong>
                    ) : (
                      <>
                        <strong>
                          <Clock size={14} style={{ verticalAlign: 'text-bottom', marginRight: '5px' }} />
                          Payment Verification Pending — {curr}{orderAmount.toLocaleString()} (Razorpay)
                        </strong>
                        <span>
                          Order will be Confirmed once Razorpay payment is verified.
                          {order.paymentRef ? ` Submitted Ref: ${order.paymentRef}` : ''}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="ecom-order-items-mini">
                    {order.items.map((item, idx) => {
                      const matched = products.find((p) => p.id === item.productId);
                      const thumbUrl =
                        item.imageUrl ||
                        matched?.imageUrl ||
                        (Array.isArray(matched?.imageUrls) && matched.imageUrls[0]) ||
                        '';
                      return (
                        <div key={idx} className="ecom-order-item-row">
                          <div className="ecom-order-item-left">
                            {thumbUrl ? (
                              <img src={thumbUrl} alt={item.name} className="ecom-order-thumb" loading="lazy" />
                            ) : (
                              <div className="ecom-order-thumb ecom-order-thumb-placeholder">
                                <Package size={15} />
                              </div>
                            )}
                            <span>{item.name} × {item.quantity}</span>
                          </div>
                          <strong>{curr}{(Number(item.lineTotal) || 0).toLocaleString()}</strong>
                        </div>
                      );
                    })}
                  </div>

                  {order.trackingNumber && (
                    <div className="ecom-order-tracking-note">
                      Tracking: <strong>{order.courierName ? `${order.courierName} — ` : ''}{order.trackingNumber}</strong>
                    </div>
                  )}

                  <div className="ecom-order-meta">
                    <span>
                      <MapPin size={12} />{' '}
                      {order.deliveryType === 'pickup'
                        ? 'Store Pickup — Borivali West'
                        : `${order.customer?.city || ''}, ${order.customer?.pincode || ''}`}
                    </span>
                    <strong>
                      Total: {curr}{(Number(order.total) || 0).toLocaleString()}
                    </strong>
                  </div>

                  <div className="ecom-order-actions">
                    <button
                      type="button"
                      className="btn btn-whatsapp"
                      style={{ flex: 1, padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}
                      onClick={() => sendOrderViaWhatsapp(order)}
                    >
                      <MessageSquare size={13} />
                      <span>{isPaid ? 'Order Support' : 'Send Payment Proof'}</span>
                    </button>
                    {order.items?.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}
                        onClick={() => handleReorder(order)}
                      >
                        <ShoppingCart size={13} />
                        <span>Buy Again</span>
                      </button>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
