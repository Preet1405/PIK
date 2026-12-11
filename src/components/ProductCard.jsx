import { useContext, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import {
  Images,
  Heart,
  ShoppingCart,
  Zap,
  Plus,
  Minus,
  CheckCircle2
} from 'lucide-react';

export default function ProductCard({ product, onViewDetails, priority = false }) {
  const {
    settings,
    addToCart,
    updateCartQuantity,
    getCartQty,
    buyNowProduct,
    toggleWishlist,
    isInWishlist
  } = useContext(StoreContext);

  const [isHovered, setIsHovered] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const allImages = Array.isArray(product.imageUrls) && product.imageUrls.length > 0
    ? product.imageUrls.filter(Boolean)
    : (product.imageUrl ? [product.imageUrl] : []);

  const primaryImage = allImages[0] || '';
  const secondaryImage = allImages.length > 1 ? allImages[1] : '';
  const displayImage = isHovered && secondaryImage ? secondaryImage : primaryImage;

  const cartQty = getCartQty(product.id);
  const saved = isInWishlist(product.id);
  const isAvailable = product.inStock !== false;

  const handleAdd = (e) => {
    e.stopPropagation();
    addToCart(product, 1, false);
  };

  const handleBuyNow = (e) => {
    e.stopPropagation();
    buyNowProduct(product, 1);
  };

  const handleWishlist = (e) => {
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  return (
    <div
      className="product-card ecom-product-card animate-fade"
      onClick={() => onViewDetails(product)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="product-card-image-wrap amazon-card-stage">
        {displayImage && !imgFailed ? (
          <img
            src={displayImage}
            alt={product.name}
            className="product-card-img"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-tertiary)', color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
            No image attached
          </div>
        )}

        <button
          type="button"
          className={`product-wishlist-btn ${saved ? 'active' : ''}`}
          onClick={handleWishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          title={saved ? 'Saved in Wishlist' : 'Save to Wishlist'}
        >
          <Heart size={15} fill={saved ? 'currentColor' : 'none'} />
        </button>

        {!isAvailable && (
          <span className="product-card-badge out-of-stock">Out of Stock</span>
        )}

        {allImages.length > 1 && (
          <span className="product-card-photo-count" title={`${allImages.length} photos`}>
            <Images size={12} />
            <span>{allImages.length}</span>
          </span>
        )}
      </div>

      <div className="product-card-info">
        <span className="product-card-category">{product.category}</span>
        <h3 className="product-card-title">{product.name}</h3>
        <p className="product-card-desc">{product.description}</p>

        <div className="ecom-card-price-row">
          <span className="product-card-price">
            {settings.currency || '₹'}{(Number(product.price) || 0).toLocaleString()}
          </span>
          {isAvailable ? (
            <span className="ecom-card-stock-tag">
              <CheckCircle2 size={12} />
              <span>In Stock</span>
            </span>
          ) : (
            <span className="ecom-card-stock-tag out">Unavailable</span>
          )}
        </div>

        <div className="ecom-card-actions">
          {cartQty > 0 ? (
            <div className="ecom-qty-stepper" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => updateCartQuantity(product.id, cartQty - 1)}
              >
                <Minus size={14} />
              </button>
              <span>{cartQty} in Cart</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => updateCartQuantity(product.id, cartQty + 1)}
              >
                <Plus size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              className="btn ecom-btn-cart"
              disabled={!isAvailable}
            >
              <ShoppingCart size={15} />
              <span>Add to Cart</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleBuyNow}
            className="btn ecom-btn-buy"
            disabled={!isAvailable}
          >
            <Zap size={14} />
            <span>Buy Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
