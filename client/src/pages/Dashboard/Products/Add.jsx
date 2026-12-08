import { useEffect, useState } from "react"
import { Form, Input, Select, Button, message } from "antd"
import { Link, useNavigate } from "react-router-dom"
import Aos from "aos"
import axios from "axios"
import { API_URL } from "@/config/api"
import { ArrowLeftOutlined, CloudUploadOutlined, CheckCircleOutlined } from "@ant-design/icons"
import { productError } from "@/utils/validation"

const { Option } = Select
const { TextArea } = Input

const initialState = { name: "", price: "", stock: "", category: "", description: "" }

const Add = () => {
    useEffect(() => {
        Aos.init({
            duration: 700,
            once: true
        })
    }, [])

    const [state, setState] = useState(initialState)
    const [image, setImage] = useState(null)
    const [isProcessing, setIsProcessing] = useState(false)
    const navigate = useNavigate()

    const handleChange = e => setState(s => ({ ...s, [e.target.name]: e.target.value }))

    const handleSubmit = () => {
        if (isProcessing) return
        const { name, price, stock, category, description } = state
        const problem = productError(state)
        if (problem) return message.error(problem)
        if (!image) { return message.error("Please select an image") }
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 5 * 1024 * 1024) {
            return message.error("Choose a JPG, PNG, or WEBP image up to 5 MB")
        }

        const product = { name: name.trim(), price: Number(price), stock: Number(stock), category, description: description.trim() }

        const formData = new FormData()
        for (const key in product) { formData.append(key, product[key]) }
        formData.append("image", image)

        setIsProcessing(true)
        const token = localStorage.getItem("token")

        axios.post(`${API_URL}/products/create`, formData, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                const { status, data } = res
                if (status === 201) {
                    message.success(data.message)
                    setState(initialState)
                    setImage(null)
                    navigate("/dashboard/products")
                }
            })
            .catch((error) => {
                message.error(error.response?.data?.message || "Something went wrong while creating a product")
            })
            .finally(() => {
                setIsProcessing(false)
            })
    }

    return (
        <section className="admin-page admin-page--form" aria-labelledby="admin-add-heading">
            <header className="admin-page__heading">
                <div>
                    <Link to="/dashboard/products" className="admin-secondary">
                        <ArrowLeftOutlined /> Back to Inventory
                    </Link>
                    <h1 id="admin-add-heading">Create New Product</h1>
                </div>
            </header>

            <div className="admin-form-card">
                <Form layout="vertical" className="storefront-form admin-form admin-form--grid">
                    <Form.Item label="Product Title" htmlFor="admin-add-name" required className="storefront-form__field admin-form__full">
                        <Input id="admin-add-name" size="large" placeholder="e.g. Minimalist Velvet Lounge Chair" name="name" value={state.name} onChange={handleChange} />
                    </Form.Item>
                    <Form.Item label="Price (Rs.)" htmlFor="admin-add-price" required className="storefront-form__field">
                        <Input id="admin-add-price" type="number" size="large" placeholder="e.g. 18500" name="price" value={state.price} onChange={handleChange} />
                    </Form.Item>
                    <Form.Item label="Available Stock" htmlFor="admin-add-stock" required className="storefront-form__field">
                        <Input id="admin-add-stock" type="number" size="large" placeholder="e.g. 45" name="stock" value={state.stock} onChange={handleChange} />
                    </Form.Item>
                    <Form.Item label="Marketplace Category" htmlFor="admin-add-category" required className="storefront-form__field admin-form__full">
                        <Select
                            id="admin-add-category"
                            size="large"
                            placeholder="Select a category"
                            value={state.category || undefined}
                            onChange={(value) => { setState({ ...state, category: value }) }}
                        >
                            <Option value="electronics">Electronics & Gadgets</Option>
                            <Option value="glasses">Eyewear & Accessories</Option>
                            <Option value="furnitures">Furniture & Living</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item label="Product Description" htmlFor="admin-add-description" required className="storefront-form__field admin-form__full">
                        <TextArea id="admin-add-description" rows={5} placeholder="Describe the materials, features, and warranty" name="description" value={state.description} onChange={handleChange} />
                    </Form.Item>
                    <Form.Item label="Product Image" htmlFor="admin-add-image" required className="storefront-form__field admin-form__full">
                        <div className={image ? "admin-upload admin-upload--selected" : "admin-upload"}>
                            {image ? <CheckCircleOutlined /> : <CloudUploadOutlined />}
                            <strong>{image ? image.name : "Choose a product image"}</strong>
                            <span>{image ? (image.size / 1024).toFixed(1) + " KB" : "JPG, PNG, or WEBP up to 5 MB"}</span>
                            <input
                                id="admin-add-image"
                                type="file"
                                name="image"
                                accept="image/*"
                                className="form-control"
                                onChange={(e) => { setImage(e.target.files[0]) }}
                            />
                        </div>
                    </Form.Item>
                    <Button
                        type="primary"
                        htmlType="button"
                        size="large"
                        block
                        loading={isProcessing}
                        onClick={handleSubmit}
                        className="storefront-form__submit admin-form__full"
                    >
                        Publish Product to Catalog
                    </Button>
                </Form>
            </div>
        </section>
    )
}

export default Add
