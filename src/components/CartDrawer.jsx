import { useContext } from 'react';
import { StoreContext } from '../context/storeContextValue';
import {
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Heart,
  ArrowRight,
  Truck
} from 'lucide-react';

export default function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cartItems,
    cartCount,
    cartSubtotal,
    settings,
    deliveryPincode,
    updateCartQuantity,
    removeFromCart,
    toggleWishlist,
    isInWishlist,
    openCheckout,
    calculateShippingDetails
  } = useContext(StoreContext);

  if (!isCartOpen) return null;

  const currency = settings.currency || '₹';
  const estShipping = calculateShippingDetails(
    cartSubtotal,
    'courier',
    deliveryPincode ? { pincode: deliveryPincode, country: deliveryPincode.toLowerCase() === 'intl' ? 'International' : 'India' } : null
  );
  const freeAbove = Number(settings.freeShippingAbove) || 0;
  const remainingForFree = freeAbove > 0 && cartSubtotal < freeAbove ? freeAbove - cartSubtotal : 0;

  return (
    <div className="ecom-drawer-backdrop" onClick={() => setIsCartOpen(false)}>
      <aside className="ecom-drawer animate-fade" onClick={(e) => e.stopPropagation()} aria-label="Shopping Cart">
        <div className="ecom-drawer-header">
          <div className="ecom-drawer-title">
            <ShoppingCart size={20} />
            <h3>Shopping Cart ({cartCount})</h3>
          </div>
          <button
            type="button"
            className="ecom-drawer-close"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close cart"
          >
            <X size={20} />
          </button>
        </div>

        {freeAbove > 0 && cartItems.length > 0 && (
          <div className="ecom-shipping-banner">
            <Truck size={15} />
            {remainingForFree > 0 ? (
              <span>
                Add <strong>{currency}{remainingForFree.toLocaleString()}</strong> more for Free Courier Delivery!
              </span>
            ) : (
              <span>You qualify for <strong>Free Courier Delivery</strong>!</span>
            )}
          </div>
        )}

        <div className="ecom-drawer-body">
          {cartItems.length === 0 ? (
            <div className="ecom-drawer-empty">
              <ShoppingCart size={44} />
              <h4>Your cart is empty</h4>
              <p>Browse our saree covers, jewelry pouches &amp; puja bags to add items here.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsCartOpen(false)}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="ecom-cart-list">
              {cartItems.map(({ product, quantity }) => {
                const img = product.imageUrl || (product.imageUrls && product.imageUrls[0]) || '';
                const unitPrice = Number(product.price) || 0;
                const lineTotal = unitPrice * quantity;
                const saved = isInWishlist(product.id);

                return (
                  <div key={product.id} className="ecom-cart-item">
                    <div className="ecom-cart-thumb">
                      {img ? (
                        <img src={img} alt={product.name} />
                      ) : (
                        <span>No img</span>
                      )}
                    </div>

                    <div className="ecom-cart-info">
                      <span className="ecom-cart-cat">{product.category}</span>
                      <h4>{product.name}</h4>
                      <div className="ecom-cart-price-line">
                        <span>{currency}{unitPrice.toLocaleString()} × {quantity}</span>
                        <strong>{currency}{lineTotal.toLocaleString()}</strong>
                      </div>

                      <div className="ecom-cart-controls">
                        <div className="ecom-mini-stepper">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, quantity - 1)}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span>{quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, quantity + 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <div className="ecom-cart-item-links">
                          <button
                            type="button"
                            onClick={() => {
                              if (!saved) toggleWishlist(product.id);
                              removeFromCart(product.id);
                            }}
                            title="Save for later"
                          >
                            <Heart size={13} />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            className="danger"
                            onClick={() => removeFromCart(product.id)}
                            title="Remove from cart"
                          >
                            <Trash2 size={13} />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="ecom-drawer-footer">
            <div className="ecom-summary-row">
              <span>Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})</span>
              <strong>{currency}{cartSubtotal.toLocaleString()}</strong>
            </div>
            <div className="ecom-summary-row muted">
              <span>Shipping</span>
              <span>{estShipping.ready ? estShipping.label : 'Added automatically at checkout'}</span>
            </div>

            <button
              type="button"
              className="btn ecom-btn-buy ecom-checkout-cta"
              onClick={() => openCheckout(null)}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
