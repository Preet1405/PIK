import { useContext, useEffect, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { buildFirebaseRulesJson } from '../config/cloudConfig';
import {
  ClipboardList,
  RefreshCw,
  Search,
  CheckCircle2,
  Truck,
  MessageSquare,
  Mail,
  Plus,
  X,
  Copy,
  AlertTriangle,
  MapPin,
  Phone,
  Download
} from 'lucide-react';

// Safely escape CSV cells and neutralize Excel formula prefixes (=, +, -, @)
function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled'
];

export default function AdminOrdersTab() {
  const {
    adminOrders,
    ordersSyncStatus,
    isLoadingOrders,
    fetchAdminOrders,
    updateOrderStatus,
    addManualOrder,
    openCustomerWhatsapp,
    openCustomerEmail,
    getCustomerWhatsappUrl,
    buildOrderSummaryText,
    settings,
    showToast
  } = useContext(StoreContext);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [trackingDrafts, setTrackingDrafts] = useState({});
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    pincode: '',
    itemsText: '',
    subtotal: '',
    shippingAmount: '60',
    paymentMethod: 'UPI / GPay / Bank Transfer',
    status: 'Confirmed',
    orderNote: ''
  });

  useEffect(() => {
    fetchAdminOrders();
  }, [fetchAdminOrders]);

  const currency = settings.currency || '₹';

  const getDraft = (order) => {
    return (
      trackingDrafts[order.orderId] || {
        status: order.status || 'Pending',
        courierName: order.courierName || '',
        trackingNumber: order.trackingNumber || '',
        adminNote: order.adminNote || ''
      }
    );
  };

  const setDraftField = (order, field, value) => {
    const current = getDraft(order);
    setTrackingDrafts((prev) => ({
      ...prev,
      [order.orderId]: {
        ...current,
        [field]: value
      }
    }));
  };

  const handleConfirmAndNotify = async (order) => {
    const draft = getDraft(order);
    const nextOrderPreview = {
      ...order,
      status: 'Confirmed',
      courierName: draft.courierName,
      trackingNumber: draft.trackingNumber,
      adminNote: draft.adminNote
    };
    const waUrl = getCustomerWhatsappUrl(nextOrderPreview);
    if (waUrl) {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }

    setDraftField(order, 'status', 'Confirmed');
    const res = await updateOrderStatus(
      order.orderId,
      {
        status: 'Confirmed',
        courierName: draft.courierName,
        trackingNumber: draft.trackingNumber,
        adminNote: draft.adminNote
      },
      true
    );

    if (res.emailRes?.ok) {
      showToast(`✓ Order ${order.orderId} confirmed! Auto-email & WhatsApp message triggered.`);
    } else if (res.emailRes?.reason === 'not_configured') {
      showToast(`✓ Order ${order.orderId} confirmed & WhatsApp opened! (Add EmailJS keys in Settings for silent auto-email.)`);
    } else if (res.emailRes?.reason === 'no_customer_email') {
      showToast(`✓ Order ${order.orderId} confirmed & WhatsApp opened! (Customer left email blank.)`);
    } else {
      showToast(`✓ Order ${order.orderId} confirmed!`);
    }
  };

  const handleSaveOrderChanges = async (order, sendNotify = false) => {
    const draft = getDraft(order);
    if (sendNotify) {
      const waUrl = getCustomerWhatsappUrl({ ...order, ...draft });
      if (waUrl) window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
    const res = await updateOrderStatus(order.orderId, draft, sendNotify);
    if (res.emailRes?.ok) {
      showToast(`✓ Updated ${order.orderId} & sent notification email!`);
    } else {
      showToast(`✓ Saved updates for ${order.orderId}`);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualForm.fullName.trim() || !manualForm.phone.trim()) {
      showToast('Enter customer name and phone.');
      return;
    }
    await addManualOrder({
      customer: {
        fullName: manualForm.fullName.trim(),
        phone: manualForm.phone.trim(),
        email: manualForm.email.trim(),
        address: manualForm.address.trim(),
        city: manualForm.city.trim(),
        state: '',
        pincode: manualForm.pincode.trim(),
        country: 'India'
      },
      itemsText: manualForm.itemsText.trim(),
      subtotal: Number(manualForm.subtotal) || 0,
      shippingAmount: Number(manualForm.shippingAmount) || 0,
      paymentMethod: manualForm.paymentMethod,
      status: manualForm.status,
      orderNote: manualForm.orderNote.trim()
    });
    setShowManualModal(false);
    setManualForm({
      fullName: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      pincode: '',
      itemsText: '',
      subtotal: '',
      shippingAmount: '60',
      paymentMethod: 'UPI / GPay / Bank Transfer',
      status: 'Confirmed',
      orderNote: ''
    });
  };

  const filteredOrders = adminOrders.filter((ord) => {
    const matchesStatus = statusFilter === 'All' || ord.status === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (ord.orderId || '').toLowerCase().includes(q) ||
      (ord.customer?.fullName || '').toLowerCase().includes(q) ||
      (ord.customer?.phone || '').toLowerCase().includes(q) ||
      (ord.customer?.city || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const totalCount = adminOrders.length;
  const pendingCount = adminOrders.filter((o) => o.status === 'Pending' || String(o.status).includes('Pending')).length;
  const activeCount = adminOrders.filter((o) => ['Confirmed', 'Packed', 'Shipped'].includes(o.status)).length;
  const totalRevenue = adminOrders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  const emailAutoConfigured = Boolean(
    settings.emailjsServiceId && settings.emailjsTemplateId && settings.emailjsPublicKey
  );

  const handleExportOrdersCsv = () => {
    if (filteredOrders.length === 0) {
      showToast('No orders to export.');
      return;
    }

    const headers = [
      'Order ID',
      'Date',
      'Status',
      'Customer Type',
      'Promo Opt-In',
      'Customer Name',
      'Phone / WhatsApp',
      'Email',
      'Delivery Mode',
      'Address',
      'City',
      'State',
      'Pincode',
      'Country',
      'Items',
      'Subtotal',
      'Shipping Zone',
      'Shipping Charge',
      'Grand Total',
      'Payment Method',
      'Courier',
      'Tracking Number',
      'Order Notes'
    ];

    const rows = filteredOrders.map((o) => {
      const itemsSummary = (o.items || [])
        .map((it) => `${it.name} x ${it.quantity} (${o.currency || currency}${it.lineTotal})`)
        .join(' | ');
      return [
        o.orderId,
        new Date(o.createdAt).toLocaleString('en-IN'),
        o.status || 'Pending',
        o.customerType || o.source || 'Guest',
        o.promoOptIn ? 'Yes' : 'No',
        o.customer?.fullName || '',
        o.customer?.phone || '',
        o.customer?.email || '',
        o.deliveryType === 'pickup' ? 'Store Pickup' : 'Courier Delivery',
        o.customer?.address || '',
        o.customer?.city || '',
        o.customer?.state || '',
        o.customer?.pincode || '',
        o.customer?.country || 'India',
        itemsSummary,
        o.subtotal ?? 0,
        o.shippingZone || '',
        o.shippingAmount ?? 0,
        o.total ?? 0,
        o.paymentMethod || '',
        o.courierName || '',
        o.trackingNumber || '',
        o.orderNote || ''
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pik-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`✓ Exported ${filteredOrders.length} orders to CSV!`);
  };

  return (
    <div className="admin-orders-wrap">
      <div className="admin-tab-title">
        <span>Orders Tracking Dashboard</span>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportOrdersCsv}
            disabled={filteredOrders.length === 0}
          >
            <Download size={15} />
            <span>Export Orders CSV</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchAdminOrders()}
            disabled={isLoadingOrders}
          >
            <RefreshCw size={15} className={isLoadingOrders ? 'animate-spin' : ''} />
            <span>{isLoadingOrders ? 'Refreshing...' : 'Refresh Orders'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowManualModal(true)}
          >
            <Plus size={16} />
            <span>Log Order</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="admin-orders-kpis">
        <div className="admin-kpi-card">
          <span>Total Orders</span>
          <strong>{totalCount}</strong>
        </div>
        <div className="admin-kpi-card warn">
          <span>Pending Action</span>
          <strong>{pendingCount}</strong>
        </div>
        <div className="admin-kpi-card info">
          <span>Confirmed / In Transit</span>
          <strong>{activeCount}</strong>
        </div>
        <div className="admin-kpi-card success">
          <span>Order Value</span>
          <strong>{currency}{totalRevenue.toLocaleString()}</strong>
        </div>
      </div>

      {/* Firebase /orders Rules Setup Helper Banner */}
      {ordersSyncStatus === 'rules_needed' && (
        <div className="admin-orders-setup-banner">
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
            <AlertTriangle size={20} style={{ color: '#b45309', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Enable Cross-Device Order Sync in Firebase Rules (1-Time Step)</strong>
              <p style={{ fontSize: '0.82rem', marginTop: '0.25rem', color: 'var(--text-secondary)' }}>
                Currently only local device orders appear here because Firebase Rules don&apos;t match your Admin UID or don&apos;t include the <code>&quot;orders&quot;</code> node yet. Copy these exact rules into Firebase Console → Realtime Database → Rules:
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ marginTop: '0.5rem', marginBottom: '0.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                onClick={async () => {
                  const rulesText = buildFirebaseRulesJson(sessionStorage.getItem('pik_fb_uid') || '');
                  try {
                    await navigator.clipboard.writeText(rulesText);
                    showToast('Exact Firebase Rules copied! Paste in Firebase Console -> Rules -> Publish.');
                  } catch {
                    showToast('Select the rules box below and copy manually.');
                  }
                }}
              >
                <Copy size={14} /> Copy Exact Firebase Rules
              </button>
              <pre className="admin-rules-code">{buildFirebaseRulesJson(sessionStorage.getItem('pik_fb_uid') || '')}</pre>
            </div>
          </div>
        </div>
      )}

      {/* Automation Status Indicator */}
      <div className="admin-auto-status-bar">
        <span>
          <strong>Automated Emails (EmailJS):</strong>{' '}
          {emailAutoConfigured
            ? '✓ Active — Confirmation emails send automatically when orders are placed/confirmed.'
            : 'Not configured yet (using 1-click Email Customer button; add EmailJS IDs in Settings for silent auto-emails).'}
        </span>
      </div>

      {/* Search & Status Filters */}
      <div className="admin-orders-toolbar">
        <div className="search-input-wrap" style={{ flex: 1, minWidth: '220px' }}>
          <Search className="search-icon" size={16} />
          <input
            type="text"
            className="search-input"
            placeholder="Search by Order ID, customer name, phone, city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="admin-status-pills">
          {['All', ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              className={`category-pill ${statusFilter === st ? 'active' : ''}`}
              style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem' }}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="empty-state">
          <ClipboardList size={42} className="empty-state-icon text-muted" style={{ margin: '0 auto 0.9rem auto' }} />
          <p className="empty-state-text">No orders found matching your filter.</p>
        </div>
      ) : (
        <div className="admin-orders-list">
          {filteredOrders.map((order) => {
            const draft = getDraft(order);
            const isPending = draft.status === 'Pending' || String(order.status).includes('Pending');

            return (
              <div key={order.orderId} className="admin-order-card">
                <div className="admin-order-head">
                  <div>
                    <div className="admin-order-id-line">
                      <strong>{order.orderId}</strong>
                      <span className={`ecom-order-status-pill status-${String(order.status || 'pending').toLowerCase().replace(/[^a-z]/g, '')}`}>
                        {order.status}
                      </span>
                      <span className="admin-order-source">{order.customerType || order.source || 'Guest'}</span>
                      {order.promoOptIn && (
                        <span className="admin-order-source" style={{ background: 'rgba(34, 197, 94, 0.18)', color: '#86efac' }}>
                          Promo Opt-In
                        </span>
                      )}
                    </div>
                    <small className="admin-order-date">
                      Placed: {new Date(order.createdAt).toLocaleString('en-IN')} • Payment: {order.paymentMethod}
                    </small>
                  </div>

                  <div className="admin-order-total-box">
                    <span>Grand Total</span>
                    <strong>{order.currency || currency}{(Number(order.total) || 0).toLocaleString()}</strong>
                  </div>
                </div>

                <div className="admin-order-body-grid">
                  {/* Customer & Shipping Info */}
                  <div className="admin-order-col">
                    <h5>Customer &amp; Delivery</h5>
                    <p><strong>{order.customer?.fullName}</strong></p>
                    <p><Phone size={13} /> {order.customer?.phone}</p>
                    {order.customer?.email && <p><Mail size={13} /> {order.customer.email}</p>}
                    <p>
                      <MapPin size={13} />{' '}
                      {order.deliveryType === 'pickup'
                        ? 'Self Pickup — Borivali West Store'
                        : `${order.customer?.address || ''}, ${order.customer?.city || ''}, ${order.customer?.state || ''} - ${order.customer?.pincode || ''}, ${order.customer?.country || 'India'}`}
                    </p>
                    {order.orderNote && (
                      <p className="admin-order-note"><strong>Customer Note:</strong> {order.orderNote}</p>
                    )}
                  </div>

                  {/* Items & Breakdown */}
                  <div className="admin-order-col">
                    <h5>Ordered Items ({(order.items || []).length})</h5>
                    <div className="admin-order-items-box">
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} className="admin-order-item-line">
                          <span>{item.name} × {item.quantity}</span>
                          <strong>{order.currency || currency}{(Number(item.lineTotal) || 0).toLocaleString()}</strong>
                        </div>
                      ))}
                      <div className="admin-order-item-line muted">
                        <span>Shipping ({order.shippingZone || 'Standard'})</span>
                        <span>
                          {Number(order.shippingAmount) === 0
                            ? 'Free'
                            : `${order.currency || currency}${Number(order.shippingAmount || 0).toLocaleString()}`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status, Tracking & Automated Notification Actions */}
                <div className="admin-order-controls">
                  <div className="admin-order-inputs">
                    <select
                      className="form-control"
                      value={draft.status}
                      onChange={(e) => setDraftField(order, 'status', e.target.value)}
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Courier (e.g. Delhivery / DTDC)"
                      value={draft.courierName}
                      onChange={(e) => setDraftField(order, 'courierName', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Tracking / AWB Number"
                      value={draft.trackingNumber}
                      onChange={(e) => setDraftField(order, 'trackingNumber', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Shop note to customer (optional)"
                      value={draft.adminNote}
                      onChange={(e) => setDraftField(order, 'adminNote', e.target.value)}
                    />
                  </div>

                  <div className="admin-order-btns">
                    {isPending && (
                      <button
                        type="button"
                        className="btn btn-whatsapp"
                        onClick={() => handleConfirmAndNotify(order)}
                      >
                        <CheckCircle2 size={15} />
                        <span>Confirm &amp; Send WhatsApp + Email</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handleSaveOrderChanges(order, false)}
                    >
                      <Truck size={15} />
                      <span>Save Status</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => openCustomerWhatsapp({ ...order, ...draft })}
                    >
                      <MessageSquare size={15} />
                      <span>WhatsApp Customer</span>
                    </button>

                    {order.customer?.email && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => openCustomerEmail({ ...order, ...draft })}
                      >
                        <Mail size={15} />
                        <span>Email Customer</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(buildOrderSummaryText({ ...order, ...draft }).replace(/\*/g, ''));
                          showToast('✓ Order details copied');
                        } catch {
                          // Ignore
                        }
                      }}
                    >
                      <Copy size={14} />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Order Modal */}
      {showManualModal && (
        <div className="ecom-modal-backdrop" onClick={() => setShowManualModal(false)}>
          <div className="ecom-checkout-modal animate-scale" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ecom-checkout-header">
              <h2>Log Order to Tracking Dashboard</h2>
              <button type="button" className="ecom-drawer-close" onClick={() => setShowManualModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleManualSubmit} className="ecom-checkout-body">
              <div className="form-two-col">
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={manualForm.fullName}
                    onChange={(e) => setManualForm({ ...manualForm, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">WhatsApp / Phone *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={manualForm.phone}
                    onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-two-col">
                <div className="form-group">
                  <label className="form-label">Email (Optional)</label>
                  <input
                    type="email"
                    className="form-control"
                    value={manualForm.email}
                    onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode / City</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Mumbai 400092"
                    value={manualForm.city}
                    onChange={(e) => setManualForm({ ...manualForm, city: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Full Address</label>
                <input
                  type="text"
                  className="form-control"
                  value={manualForm.address}
                  onChange={(e) => setManualForm({ ...manualForm, address: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ordered Items Summary *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. 5 × Silk Saree Cover"
                  value={manualForm.itemsText}
                  onChange={(e) => setManualForm({ ...manualForm, itemsText: e.target.value })}
                  required
                />
              </div>
              <div className="form-two-col">
                <div className="form-group">
                  <label className="form-label">Items Subtotal ({currency}) *</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={manualForm.subtotal}
                    onChange={(e) => setManualForm({ ...manualForm, subtotal: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Shipping Charge ({currency})</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={manualForm.shippingAmount}
                    onChange={(e) => setManualForm({ ...manualForm, shippingAmount: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Save Order to Dashboard
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
