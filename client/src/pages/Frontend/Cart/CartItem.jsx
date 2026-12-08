import { Image } from 'antd'
import { FaImage, FaMinus, FaPlus, FaTrashCan } from 'react-icons/fa6'
import { lineTotal } from '@/utils/validation'
import './CartItem.scss'

const CartItem = ({ item, onDecrement, onIncrement, onCheckout, onRemove }) => (
    <article className="cart-item">
        <div className="cart-item__image">
            {item.imageURL ? (
                <Image src={item.imageURL} alt={item.name} width="100%" height="100%" />
            ) : (
                <FaImage aria-hidden="true" />
            )}
        </div>

        <div className="cart-item__details">
            <h2>{item.name}</h2>
            <div className="cart-item__meta">
                {item.category && <span className="cart-item__category">{item.category}</span>}
                <span>Stock: {item.stock}</span>
            </div>
            <p><strong>Rs. {item.price?.toLocaleString()}</strong> each</p>
        </div>

        <div className="cart-item__actions">
            <div className="cart-item__controls">
                <div className="cart-item__quantity" role="group" aria-label={`Quantity for ${item.name}`}>
                    <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.name}`}
                        onClick={() => onDecrement(item)}
                        disabled={item.quantity <= 1}
                    >
                        <FaMinus aria-hidden="true" />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                        type="button"
                        aria-label={`Increase quantity for ${item.name}`}
                        onClick={() => onIncrement(item)}
                        disabled={item.quantity >= item.stock}
                    >
                        <FaPlus aria-hidden="true" />
                    </button>
                </div>
                <button
                    type="button"
                    className="cart-item__remove"
                    aria-label={`Remove ${item.name} from cart`}
                    title="Remove from cart"
                    onClick={() => onRemove(item.id)}
                >
                    <FaTrashCan aria-hidden="true" />
                </button>
            </div>

            <div className="cart-item__line-total">
                <strong>Rs. {lineTotal(item.price, item.quantity).toLocaleString()}</strong>
                <button type="button" className="cart-item__checkout" aria-label={`Checkout ${item.name}`} disabled={item.stock < 1} onClick={() => onCheckout(item)}>
                    Checkout
                </button>
            </div>
        </div>
    </article>
)

export default CartItem
