import { useEffect, useRef, useState } from "react"
import { Row, Col, Typography, Modal, Form, Input, message, Image, Spin } from "antd"
import { ThunderboltOutlined } from "@ant-design/icons"
import { FaBoxOpen } from "react-icons/fa6"
import { useAuth } from "@/context/AuthContext"
import axios from "axios"
import { API_URL } from "@/config/api"
import ProductCard from "./ProductCard"
import { checkoutAttempt, isQuantity, lineTotal } from "@/utils/validation"
import "./Products.scss"

const { Text } = Typography
const { TextArea } = Input

const initialState = { quantity: 1, shippingAddress: "", selectedProduct: null }

const Products = () => {

    const [products, setProducts] = useState([])
    const [state, setState] = useState(initialState)
    const [isLoadingCatalog, setIsLoadingCatalog] = useState(true)
    const [catalogError, setCatalogError] = useState("")
    const [isProcessing, setIsProcessing] = useState(false)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState("All")
    const { user, addToCart, reconcileCartProducts } = useAuth()
    const orderInFlight = useRef(false)
    const attempt = useRef(null)

    // Get unique categories from products
    const categories = ["All", ...new Set(products.map(p => p.category).filter(Boolean))]

    // Filter products based on selected category
    const filteredProducts = selectedCategory === "All"
        ? products
        : products.filter(p => p.category === selectedCategory)

    // Handle Input Change
    const handleChange = e => setState(s => ({ ...s, [e.target.name]: e.target.value }))

    // Get All Products
    useEffect(() => {
        const request = new AbortController()

        async function loadProducts() {
            try {
                if (!API_URL) throw new Error("Set VITE_API_URL to the backend URL.")

                const { data } = await axios.get(`${API_URL}/products/public-all`, {
                    signal: request.signal,
                    timeout: 15000,
                })
                if (!Array.isArray(data?.products)) throw new Error("The catalog API returned an unexpected response.")
                if (!request.signal.aborted) setProducts(data.products)
            } catch (error) {
                if (request.signal.aborted) return
                console.error(error.response?.data || error.message)
                setCatalogError(error.response?.data?.message || error.message || "The catalog could not be reached.")
            } finally {
                if (!request.signal.aborted) setIsLoadingCatalog(false)
            }
        }

        loadProducts()

        return () => request.abort()
    }, [])

    // Show Modal or Open Order Modal
    const handleOrderNow = (product) => {
        if (orderInFlight.current || product.stock < 1) return
        attempt.current = null
        setState({ quantity: 1, shippingAddress: "", selectedProduct: product })
        setIsModalOpen(true)
    }

    // Handle Cancel Button
    const handleCancel = () => {
        if (orderInFlight.current) return
        setIsModalOpen(false)
        setState(initialState)
    }

    // Handle Pay / Place Order Button
    const handlePay = () => {
        if (orderInFlight.current) return
        const jwt = localStorage.getItem("token")
        if (!jwt) {
            return message.error("Please login to place an order")
        }

        const { quantity, shippingAddress, selectedProduct } = state
        if (!selectedProduct) return message.error("Select a product first")
        const { id, price, stock } = selectedProduct

        const qty = Number(quantity)
        if (!isQuantity(qty)) {
            return message.error("Enter a positive whole quantity")
        }
        if (qty > stock) {
            return message.error(`Quantity cannot exceed available stock (${stock})`)
        }
        if (!shippingAddress.trim() || shippingAddress.trim().length > 1000) {
            return message.error("Enter a shipping address up to 1000 characters")
        }

        if (user?.role !== 'customer') {
            return message.error("Only customers can place orders")
        }

        const orderData = {
            products: [{ productId: id, quantity: qty }],
            totalAmount: lineTotal(price, qty),
            shippingAddress: shippingAddress.trim()
        }

        attempt.current = checkoutAttempt(attempt.current, orderData)
        orderInFlight.current = true
        setIsProcessing(true)

        axios.post(`${API_URL}/orders/create`, { ...orderData, checkoutId: attempt.current.id }, {
            headers: { Authorization: `Bearer ${jwt}` }, timeout: 20000,
        })
            .then((res) => {
                const { status, data } = res
                if (status === 200 || status === 201) {
                    message.success(data.message)
                    if (Array.isArray(data.updatedProducts)) syncCatalog(data.updatedProducts)
                    setIsModalOpen(false)
                }
            })
            .catch((err) => {
                const catalog = err.response?.data?.updatedProducts
                if (err.response?.status === 409 && Array.isArray(catalog)) {
                    const current = catalog.find(product => product.id === id) || { id, stock: 0 }
                    syncCatalog([current])
                    setState(prev => ({
                        ...prev,
                        selectedProduct: { ...prev.selectedProduct, ...current },
                        quantity: Math.min(qty, Math.max(1, current.stock)),
                    }))
                }
                message.error(err.response?.data?.message || "Something went wrong while placing an order")
            })
            .finally(() => {
                orderInFlight.current = false
                setIsProcessing(false)
            })
    }

    const syncCatalog = (updates) => {
        const byId = new Map(updates.map(product => [product.id, product]))
        setProducts(previous => previous.map(product => byId.has(product.id) ? { ...product, ...byId.get(product.id) } : product))
        reconcileCartProducts(updates)
    }

    const currentQty = Number(state.quantity) || 1
    const { selectedProduct } = state

    return (
        <>
            <main className="products-page">
                <header className="products-page__intro">
                    <div className="storefront-container">
                        <h1>Explore Our Products</h1>
                        <p className="products-page__subtitle">
                            Discover products for every day, with nationwide delivery and secure checkout.
                        </p>
                        <div className="products-page__filters" role="group" aria-label="Filter by category">
                            {categories.map((category) => (
                                <button
                                    key={category}
                                    type="button"
                                    className="products-page__filter"
                                    aria-pressed={selectedCategory === category}
                                    onClick={() => setSelectedCategory(category)}
                                >
                                    {category}
                                </button>
                            ))}
                        </div>
                    </div>
                </header>

                <div className="storefront-container">
                    <p className="products-page__count" role="status">
                        Showing <strong>{filteredProducts.length}</strong> {filteredProducts.length === 1 ? "item" : "items"}
                        {selectedCategory !== "All" && <> in <strong className="products-page__category">{selectedCategory}</strong></>}
                    </p>

                    {isLoadingCatalog ? (
                        <div className="products-page__state" role="status">
                            <Spin size="large" />
                            <p>Loading product catalog...</p>
                        </div>
                    ) : catalogError ? (
                        <div className="products-page__state products-page__state--empty" role="alert">
                            <FaBoxOpen aria-hidden="true" />
                            <h2>Unable to Load Products</h2>
                            <p>{catalogError}</p>
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="products-page__state products-page__state--empty">
                            <FaBoxOpen aria-hidden="true" />
                            <h2>No Products Found</h2>
                            <p>There are no products listed in this category right now.</p>
                            <button type="button" className="products-page__filter" onClick={() => setSelectedCategory("All")}>
                                View All Products
                            </button>
                        </div>
                    ) : (
                        <ul className="products-page__grid" role="list">
                            {filteredProducts.map((product) => (
                                <li key={product.id}>
                                    <ProductCard product={product} onOrderNow={handleOrderNow} onAddToCart={addToCart} />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </main>

            {/* Modal Box for Placing Order */}
            <Modal
                title={
                    <div className="d-flex align-items-center gap-2">
                        <ThunderboltOutlined style={{ color: "#4f46e5" }} />
                        <span className="font-heading" style={{ fontSize: "1.2rem", fontWeight: 700 }}>Quick Checkout</span>
                    </div>
                }
                centered={true}
                open={isModalOpen}
                onOk={handlePay}
                onCancel={handleCancel}
                confirmLoading={isProcessing}
                okText="Confirm & Place Order"
                okButtonProps={{ className: "btn-indigo", disabled: !selectedProduct || selectedProduct.stock < 1, style: { height: 42, paddingLeft: 24, paddingRight: 24 } }}
                cancelButtonProps={{ style: { height: 42 } }}
            >
                {selectedProduct && (
                    <Form layout="vertical" className="pt-2">
                        <Row gutter={[16, 16]}>
                            <Col span={24}>
                                <div className="d-flex justify-content-between align-items-center p-3 rounded-3" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                    <div className="d-flex align-items-center gap-3">
                                        <Image
                                            src={selectedProduct.imageURL}
                                            alt={selectedProduct.name}
                                            width={56}
                                            height={56}
                                            style={{ objectFit: 'cover', borderRadius: 10 }}
                                        />
                                        <div>
                                            <div className="fw-bold text-dark">{selectedProduct.name}</div>
                                            <Text type="secondary" style={{ fontSize: "0.85rem" }}>
                                                Rs. {selectedProduct.price?.toLocaleString()} × {currentQty}
                                            </Text>
                                        </div>
                                    </div>
                                    <div className="text-end">
                                        <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>Subtotal</span>
                                        <span className="fw-bold fs-5" style={{ color: "#4f46e5" }}>
                                            Rs. {lineTotal(selectedProduct.price, currentQty).toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            </Col>

                            <Col span={24}>
                                <Form.Item label="Quantity" required className="mb-2">
                                    <Input
                                        type="number"
                                        size="large"
                                        name="quantity"
                                        min={1}
                                        step={1}
                                        value={state.quantity}
                                        placeholder="Enter quantity"
                                        max={selectedProduct.stock}
                                        onChange={handleChange}
                                    />
                                    <span style={{ fontSize: "0.8rem", color: "#64748b", marginTop: 4, display: "block" }}>
                                        Max available stock: <strong>{selectedProduct.stock}</strong>
                                    </span>
                                </Form.Item>
                            </Col>

                            <Col span={24}>
                                <Form.Item label="Shipping Address" required className="mb-0">
                                    <TextArea
                                        rows={3}
                                        maxLength={1000}
                                        name="shippingAddress"
                                        value={state.shippingAddress}
                                        placeholder="House / Street, Area, City, Postal Code"
                                        onChange={handleChange}
                                        style={{ resize: "none" }}
                                    />
                                </Form.Item>
                            </Col>
                        </Row>
                    </Form>
                )}
            </Modal>
        </>
    )
}

export default Products
