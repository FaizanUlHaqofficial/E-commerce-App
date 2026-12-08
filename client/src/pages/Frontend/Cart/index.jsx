import { useRef, useState } from "react"
import { Button, Modal, Form, Input, message, Image, Progress } from "antd"
import { PlusOutlined, MinusOutlined } from "@ant-design/icons"
import { useAuth } from "@/context/AuthContext"
import { Link } from "react-router-dom"
import axios from "axios"
import { API_URL } from "@/config/api"
import { FaArrowRight, FaCartShopping, FaImage, FaLock } from "react-icons/fa6"
import CartItem from "./CartItem"
import { checkoutAttempt, isQuantity, lineTotal } from "@/utils/validation"
import "@/scss/storefront-forms.scss"
import "./Cart.scss"
import "./CheckoutModal.scss"

const { TextArea } = Input

const Cart = () => {
    const { cart, updateQuantity, removeFromCart, reconcileCartProducts } = useAuth()

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [selectedItem, setSelectedItem] = useState(null)
    const [shippingAddress, setShippingAddress] = useState("")
    const [checkoutQty, setCheckoutQty] = useState(1)
    const [isProcessing, setIsProcessing] = useState(false)
    const orderInFlight = useRef(false)
    const attempt = useRef(null)

    // Handle Open Checkout Modal
    const handleOpenCheckout = (item) => {
        if (orderInFlight.current || !item || item.stock < 1) return
        attempt.current = null
        setSelectedItem(item)
        setCheckoutQty(item.quantity)
        setShippingAddress("")
        setIsModalOpen(true)
    }

    // Handle Cancel Checkout
    const handleCancel = () => {
        if (orderInFlight.current) return
        setIsModalOpen(false)
        setSelectedItem(null)
    }

    // Handle Place Order
    const handlePlaceOrder = () => {
        if (orderInFlight.current) return
        if (!selectedItem || !cart.some(item => item.id === selectedItem.id)) return message.error("Select a cart item first")
        const token = localStorage.getItem("token")
        if (!token) {
            return message.error("Please login to complete your order")
        }

        if (!shippingAddress.trim() || shippingAddress.trim().length > 1000) {
            return message.error("Enter a shipping address up to 1000 characters")
        }

        const qty = Number(checkoutQty)
        if (!isQuantity(qty)) {
            return message.error("Enter a positive whole quantity")
        }

        if (qty > selectedItem.stock) {
            return message.error(`Quantity cannot exceed available stock (${selectedItem.stock})`)
        }

        const orderData = {
            products: [{
                productId: selectedItem.id,
                quantity: qty
            }],
            totalAmount: lineTotal(selectedItem.price, qty),
            shippingAddress: shippingAddress.trim()
        }

        attempt.current = checkoutAttempt(attempt.current, orderData)
        orderInFlight.current = true
        setIsProcessing(true)

        axios.post(`${API_URL}/orders/create`, { ...orderData, checkoutId: attempt.current.id }, {
            headers: { Authorization: `Bearer ${token}` }, timeout: 20000,
        })
            .then((res) => {
                const { status, data } = res
                if (status === 200 || status === 201) {
                    message.success(data.message || "Order placed successfully!")
                    reconcileCartProducts(data.updatedProducts || [], { productId: selectedItem.id, quantity: qty })
                    setIsModalOpen(false)
                }
            })
            .catch((err) => {
                const products = err.response?.data?.updatedProducts
                if (err.response?.status === 409 && Array.isArray(products)) {
                    const current = products.find(product => product.id === selectedItem.id) || { id: selectedItem.id, stock: 0 }
                    reconcileCartProducts([current])
                    setSelectedItem(item => ({ ...item, ...current }))
                    setCheckoutQty(value => Math.min(value, Math.max(1, current.stock)))
                }
                message.error(err.response?.data?.message || "Something went wrong while placing order")
            })
            .finally(() => {
                orderInFlight.current = false
                setIsProcessing(false)
            })
    }

    // Increment qty
    const handleIncrement = (item) => {
        if (item.quantity >= item.stock) {
            return message.warning(`Cannot exceed available stock (${item.stock})`)
        }
        updateQuantity(item.id, item.quantity + 1)
    }

    // Decrement qty
    const handleDecrement = (item) => {
        if (item.quantity <= 1) {
            return
        }
        updateQuantity(item.id, item.quantity - 1)
    }

    const totalCartSum = cart ? cart.reduce((acc, item) => acc + Math.round(item.price * 100) * item.quantity, 0) / 100 : 0
    const totalCartItems = cart ? cart.reduce((acc, item) => acc + item.quantity, 0) : 0
    const freeShippingThreshold = 2000
    const qualifiesForFreeShipping = totalCartSum >= freeShippingThreshold

    return (
        <main className="cart-page">
            <div className="storefront-container">
                <header className="cart-page__header">
                    <div>
                        <h1>Shopping Cart</h1>
                        <p role="status">{totalCartItems} {totalCartItems === 1 ? "item" : "items"} in your cart</p>
                    </div>
                    {cart?.length > 0 && (
                        <Link to="/products" className="cart-page__continue">Continue Shopping</Link>
                    )}
                </header>

                {!cart || cart.length === 0 ? (
                    <section className="cart-page__empty" aria-labelledby="cart-empty-heading">
                        <span className="cart-page__empty-icon"><FaCartShopping aria-hidden="true" /></span>
                        <h2 id="cart-empty-heading">Your cart is empty</h2>
                        <Link to="/products" className="cart-page__cta">
                            Continue Shopping <FaArrowRight aria-hidden="true" />
                        </Link>
                    </section>
                ) : (
                    <div className="cart-page__layout">
                        <ul className="cart-page__items" role="list" aria-label="Cart items">
                            {cart.map((item) => (
                                <li key={item.id}>
                                    <CartItem
                                        item={item}
                                        onDecrement={handleDecrement}
                                        onIncrement={handleIncrement}
                                        onCheckout={handleOpenCheckout}
                                        onRemove={removeFromCart}
                                    />
                                </li>
                            ))}
                        </ul>

                        <aside className="cart-page__summary" aria-labelledby="cart-summary-heading">
                            <h2 id="cart-summary-heading">Order Summary</h2>
                            <dl className="cart-page__totals">
                                <div>
                                    <dt>Subtotal</dt>
                                    <dd>Rs. {totalCartSum.toLocaleString()}</dd>
                                </div>
                                <div>
                                    <dt>Shipping</dt>
                                    <dd className={qualifiesForFreeShipping ? "cart-page__free-shipping" : undefined}>
                                        {qualifiesForFreeShipping ? "Free" : "Calculated at checkout"}
                                    </dd>
                                </div>
                                <div className="cart-page__total">
                                    <dt>
                                        Total
                                        {!qualifiesForFreeShipping && <small>Excludes shipping</small>}
                                    </dt>
                                    <dd>Rs. {totalCartSum.toLocaleString()}</dd>
                                </div>
                            </dl>

                            {!qualifiesForFreeShipping && (
                                <div className="cart-page__shipping-target">
                                    <p><strong>Rs. {(freeShippingThreshold - totalCartSum).toLocaleString()}</strong> away from free shipping</p>
                                    <Progress
                                        percent={Math.min(100, Math.round((totalCartSum / freeShippingThreshold) * 100))}
                                        strokeColor="var(--accent-gold)"
                                        showInfo={false}
                                        size="small"
                                    />
                                </div>
                            )}

                            {cart.length === 1 ? (
                                <button type="button" className="cart-page__cta cart-page__cta--full" disabled={cart[0].stock < 1} onClick={() => handleOpenCheckout(cart[0])}>
                                    Proceed to Checkout <FaArrowRight aria-hidden="true" />
                                </button>
                            ) : (
                                <details className="cart-page__checkout-options">
                                    <summary className="cart-page__cta cart-page__cta--full">
                                        Proceed to Checkout <FaArrowRight aria-hidden="true" />
                                    </summary>
                                    <p>Choose an item to check out.</p>
                                    <ul role="list" aria-label="Items available for checkout">
                                        {cart.map((item) => (
                                            <li key={item.id}>
                                                <button type="button" disabled={item.stock < 1} onClick={() => handleOpenCheckout(item)}>
                                                    {item.name} <FaArrowRight aria-hidden="true" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </details>
                            )}

                            <p className="cart-page__secure"><FaLock aria-hidden="true" /> Secure Checkout</p>
                        </aside>
                    </div>
                )}
            </div>

            <Modal
                rootClassName="checkout-modal"
                title="Complete Your Order"
                centered
                width={500}
                zIndex={1050}
                open={isModalOpen}
                onOk={handlePlaceOrder}
                onCancel={handleCancel}
                confirmLoading={isProcessing}
                okText="Place Order"
                okButtonProps={{ className: "checkout-modal__confirm", disabled: !selectedItem || selectedItem.stock < 1 }}
                cancelButtonProps={{ className: "checkout-modal__cancel" }}
                footer={(_, { OkBtn, CancelBtn }) => (
                    <div className="checkout-modal__actions">
                        <OkBtn />
                        <CancelBtn />
                    </div>
                )}
            >
                {selectedItem && (
                    <Form layout="vertical" className="storefront-form checkout-modal__form">
                        <section className="checkout-modal__summary" aria-label="Order summary">
                            <div className="checkout-modal__product">
                                <div className="checkout-modal__image">
                                    {selectedItem.imageURL ? (
                                        <Image src={selectedItem.imageURL} alt={selectedItem.name} width="100%" height="100%" />
                                    ) : (
                                        <FaImage aria-hidden="true" />
                                    )}
                                </div>
                                <div>
                                    <p className="checkout-modal__name">{selectedItem.name}</p>
                                    <p className="checkout-modal__unit-price">Rs. {selectedItem.price?.toLocaleString()} each · Qty {checkoutQty}</p>
                                </div>
                            </div>
                            <dl className="checkout-modal__total">
                                <dt>Total amount</dt>
                                <dd aria-live="polite">Rs. {lineTotal(selectedItem.price, checkoutQty).toLocaleString()}</dd>
                            </dl>
                        </section>

                        <Form.Item label="Quantity" htmlFor="checkout-quantity" required className="storefront-form__field">
                            <div className="checkout-modal__quantity">
                                <Button
                                    icon={<MinusOutlined />}
                                    aria-label="Decrease quantity"
                                    onClick={() => setCheckoutQty(q => Math.max(1, q - 1))}
                                    disabled={checkoutQty <= 1}
                                />
                                <Input
                                    id="checkout-quantity"
                                    type="number"
                                    min={1}
                                    step={1}
                                    max={selectedItem.stock}
                                    aria-describedby="checkout-stock"
                                    value={checkoutQty}
                                    onChange={(e) => {
                                        const val = Number(e.target.value)
                                        if (isQuantity(val) && val <= selectedItem.stock) {
                                            setCheckoutQty(val)
                                        }
                                    }}
                                />
                                <Button
                                    icon={<PlusOutlined />}
                                    aria-label="Increase quantity"
                                    onClick={() => setCheckoutQty(q => Math.min(selectedItem.stock, q + 1))}
                                    disabled={checkoutQty >= selectedItem.stock}
                                />
                                <span id="checkout-stock" className="checkout-modal__hint">Max stock: {selectedItem.stock}</span>
                            </div>
                        </Form.Item>

                        <Form.Item label="Shipping Address" htmlFor="checkout-address" required className="storefront-form__field">
                            <TextArea
                                id="checkout-address"
                                rows={3}
                                maxLength={1000}
                                autoComplete="shipping street-address"
                                aria-describedby="checkout-delivery-hint"
                                value={shippingAddress}
                                placeholder="Enter your complete delivery address"
                                onChange={(e) => setShippingAddress(e.target.value)}
                            />
                            <p id="checkout-delivery-hint" className="checkout-modal__hint checkout-modal__delivery-hint">
                                Include a phone number for delivery.
                            </p>
                        </Form.Item>
                    </Form>
                )}
            </Modal>
        </main>
    )
}

export default Cart
