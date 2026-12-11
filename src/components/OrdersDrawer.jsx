import { useContext, useEffect } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { X, Package, MessageSquare, ShoppingCart, MapPin, RefreshCw } from 'lucide-react';

export default function OrdersDrawer() {
  const {
    isOrdersOpen,
    setIsOrdersOpen,
    orders,
    products,
    addToCart,
    sendOrderViaWhatsapp,
    refreshCustomerOrdersStatus
  } = useContext(StoreContext);

  useEffect(() => {
    if (isOrdersOpen) {
      refreshCustomerOrdersStatus();
    }
  }, [isOrdersOpen, refreshCustomerOrdersStatus]);

  if (!isOrdersOpen) return null;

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
          {orders.length === 0 ? (
            <div className="ecom-drawer-empty">
              <Package size={44} />
              <h4>No orders placed yet</h4>
              <p>Orders placed on this device appear here with their live Order ID &amp; status.</p>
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
              {orders.map((order) => (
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

                  <div className="ecom-order-items-mini">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="ecom-order-item-row">
                        <span>{item.name} × {item.quantity}</span>
                        <strong>{order.currency || '₹'}{(Number(item.lineTotal) || 0).toLocaleString()}</strong>
                      </div>
                    ))}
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
                      Total: {order.currency || '₹'}{(Number(order.total) || 0).toLocaleString()}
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
                      <span>Send to WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}
                      onClick={() => handleReorder(order)}
                    >
                      <ShoppingCart size={13} />
                      <span>Buy Again</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
