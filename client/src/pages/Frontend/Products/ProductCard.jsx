import { FaBolt, FaCartShopping, FaImage, FaRegStar, FaStar, FaStarHalfStroke } from 'react-icons/fa6'
import './ProductCard.scss'

const starPositions = [1, 2, 3, 4, 5]

const ProductCard = ({ product, onOrderNow, onAddToCart }) => {
    const isOutOfStock = product.stock <= 0
    const rating = Number.isFinite(product.rating) && product.rating >= 0 && product.rating <= 5
        ? product.rating
        : null
    const ratingLabel = rating === null ? 'Rating unavailable' : `${rating.toFixed(1)} out of 5 stars`
    const starRating = Math.round((rating ?? 0) * 2) / 2

    return (
        <article className="product-card">
            <div className="product-card__media">
                {product.imageURL ? (
                    <img src={product.imageURL} alt={product.name} loading="lazy" decoding="async" />
                ) : (
                    <FaImage className="product-card__placeholder" aria-hidden="true" />
                )}
                <span className={`product-card__stock-status${isOutOfStock ? ' product-card__stock-status--sold-out' : ''}`}>
                    {isOutOfStock ? 'Sold Out' : 'In Stock'}
                </span>
            </div>

            <div className="product-card__body">
                {product.category && <span className="product-card__category" title={product.category}>{product.category}</span>}
                <h2 className="product-card__name" title={product.name}>{product.name}</h2>

                <div className="product-card__rating" role="img" aria-label={ratingLabel}>
                    <span className="product-card__stars" aria-hidden="true">
                        {starPositions.map((position) => {
                            const Star = starRating >= position
                                ? FaStar
                                : starRating >= position - 0.5 ? FaStarHalfStroke : FaRegStar
                            return <Star key={position} className={Star === FaRegStar ? undefined : 'product-card__star--filled'} />
                        })}
                    </span>
                    <span>{rating === null ? ratingLabel : rating.toFixed(1)}</span>
                </div>

                <div className="product-card__details">
                    <span className="product-card__price">Rs. {product.price?.toLocaleString()}</span>
                    <span className={`product-card__quantity${product.stock < 5 ? ' product-card__quantity--low' : ''}`}>
                        {product.stock} units
                    </span>
                </div>

                <div className="product-card__actions">
                    <button type="button" className="product-card__order" onClick={() => onOrderNow(product)} disabled={isOutOfStock}>
                        <FaBolt aria-hidden="true" /> Order Now
                    </button>
                    <button type="button" className="product-card__cart" onClick={() => onAddToCart(product)} disabled={isOutOfStock}>
                        <FaCartShopping aria-hidden="true" /> Add to Cart
                    </button>
                </div>
            </div>
        </article>
    )
}

export default ProductCard
