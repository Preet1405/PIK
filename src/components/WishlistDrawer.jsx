import { useContext } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { X, Heart, ShoppingCart, Trash2 } from 'lucide-react';

export default function WishlistDrawer() {
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    wishlistProducts,
    settings,
    addToCart,
    toggleWishlist
  } = useContext(StoreContext);

  if (!isWishlistOpen) return null;

  const currency = settings.currency || '₹';

  return (
    <div className="ecom-drawer-backdrop" onClick={() => setIsWishlistOpen(false)}>
      <aside className="ecom-drawer animate-fade" onClick={(e) => e.stopPropagation()} aria-label="Wishlist">
        <div className="ecom-drawer-header">
          <div className="ecom-drawer-title">
            <Heart size={20} />
            <h3>Saved Wishlist ({wishlistProducts.length})</h3>
          </div>
          <button
            type="button"
            className="ecom-drawer-close"
            onClick={() => setIsWishlistOpen(false)}
            aria-label="Close wishlist"
          >
            <X size={20} />
          </button>
        </div>

        <div className="ecom-drawer-body">
          {wishlistProducts.length === 0 ? (
            <div className="ecom-drawer-empty">
              <Heart size={44} />
              <h4>No saved items yet</h4>
              <p>Tap the heart icon on any cover or pouch to save it for later.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsWishlistOpen(false)}
              >
                Explore Products
              </button>
            </div>
          ) : (
            <div className="ecom-cart-list">
              {wishlistProducts.map((product) => {
                const img = product.imageUrl || (product.imageUrls && product.imageUrls[0]) || '';
                const available = product.inStock !== false;

                return (
                  <div key={product.id} className="ecom-cart-item">
                    <div className="ecom-cart-thumb">
                      {img ? <img src={img} alt={product.name} /> : <span>No img</span>}
                    </div>
                    <div className="ecom-cart-info">
                      <span className="ecom-cart-cat">{product.category}</span>
                      <h4>{product.name}</h4>
                      <div className="ecom-cart-price-line">
                        <strong>{currency}{(Number(product.price) || 0).toLocaleString()}</strong>
                        <span className={available ? 'in-stock-txt' : 'out-stock-txt'}>
                          {available ? 'In Stock' : 'Out of Stock'}
                        </span>
                      </div>
                      <div className="ecom-cart-controls">
                        <button
                          type="button"
                          className="btn ecom-btn-cart"
                          style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
                          disabled={!available}
                          onClick={() => {
                            addToCart(product, 1, false);
                            toggleWishlist(product.id);
                          }}
                        >
                          <ShoppingCart size={13} />
                          <span>Move to Cart</span>
                        </button>
                        <button
                          type="button"
                          className="ecom-remove-icon-btn"
                          onClick={() => toggleWishlist(product.id)}
                          aria-label="Remove from wishlist"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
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
