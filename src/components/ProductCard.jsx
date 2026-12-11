import { useContext, useState } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { MessageSquare, Images } from 'lucide-react';

export default function ProductCard({ product, onViewDetails, priority = false }) {
  const { settings, orderProductViaWhatsapp } = useContext(StoreContext);
  const [isHovered, setIsHovered] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleOrder = (e) => {
    e.stopPropagation();
    orderProductViaWhatsapp(product);
  };

  const allImages = Array.isArray(product.imageUrls) && product.imageUrls.length > 0
    ? product.imageUrls.filter(Boolean)
    : (product.imageUrl ? [product.imageUrl] : []);

  const primaryImage = allImages[0] || '';
  const secondaryImage = allImages.length > 1 ? allImages[1] : '';
  const displayImage = isHovered && secondaryImage ? secondaryImage : primaryImage;

  return (
    <div
      className="product-card animate-fade"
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

        <span className={`product-card-badge ${!product.inStock ? 'out-of-stock' : ''}`}>
          {product.inStock ? product.category : 'Out of Stock'}
        </span>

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

        <div className="product-card-footer">
          <span className="product-card-price">
            {settings.currency}{(Number(product.price) || 0).toLocaleString()}
          </span>
          <button
            onClick={handleOrder}
            className="btn btn-whatsapp"
            style={{ width: 'auto', padding: '0.5rem 1rem', opacity: product.inStock ? 1 : 0.65 }}
            disabled={!product.inStock}
          >
            <MessageSquare size={16} />
            <span className="product-card-btn-text">
              {product.inStock ? 'Order' : 'Out of Stock'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
