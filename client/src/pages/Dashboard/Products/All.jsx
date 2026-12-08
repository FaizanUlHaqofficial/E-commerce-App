import { useEffect, useRef, useState } from "react"
import { Table, Modal, Form, Input, Select, message, Image, Tag } from "antd"
import { PictureOutlined, PlusOutlined } from "@ant-design/icons"
import { Link } from "react-router-dom"
import dayjs from "dayjs"
import axios from "axios"
import { API_URL } from "@/config/api"
import Aos from "aos"
import AdminRowActions from "../AdminRowActions"
import { productError } from "@/utils/validation"

const { Option } = Select
const { TextArea } = Input

const initialState = { name: "", price: "", stock: "", category: "", description: "", status: "" }

const All = () => {
    const [documents, setDocuments] = useState([])
    const [state, setState] = useState(initialState)
    const [isProcessing, setIsProcessing] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const editRequest = useRef(null)

    const handleChange = e => setState(s => ({ ...s, [e.target.name]: e.target.value }))

    useEffect(() => {
        Aos.init({ duration: 700, once: true })
    }, [])

    // Get All Products
    useEffect(() => {
        const request = new AbortController()
        const token = localStorage.getItem("token")

        axios.get(`${API_URL}/products/all`, { headers: { Authorization: `Bearer ${token}` }, signal: request.signal })
            .then((res) => {
                const { status, data } = res
                if (!request.signal.aborted && status === 200) {
                    setDocuments(data.products)
                }
            })
            .catch((error) => {
                if (request.signal.aborted) return
                message.error(error.response?.data?.message || "Something went wrong while fetching products")
            })
            .finally(() => {
                if (!request.signal.aborted) setIsProcessing(false)
            })

        return () => {
            request.abort()
            editRequest.current?.abort()
        }
    }, [])

    // Show Modal or Open Modal Button
    const showModal = (id) => {
        editRequest.current?.abort()
        const request = new AbortController()
        editRequest.current = request
        setState(initialState)
        setIsModalOpen(true)
        setIsProcessing(true)

        const token = localStorage.getItem("token")

        axios.get(`${API_URL}/products/single/${id}`, { headers: { Authorization: `Bearer ${token}` }, signal: request.signal })
            .then((res) => {
                const { status, data } = res
                if (status === 200 && !request.signal.aborted) {
                    message.success(data.message)
                    setState({ ...data.product, expectedStock: data.product.stock })
                }
            })
            .catch((error) => {
                if (!request.signal.aborted) message.error(error.response?.data?.message || "Something went wrong while fetching product")
            })
            .finally(() => {
                if (!request.signal.aborted) setIsProcessing(false)
            })
    }

    // Handle Ok Button
    const handleOk = () => {
        if (isProcessing || !state.id) return
        const { id, name, price, stock, category, description, status, expectedStock } = state
        const problem = productError(state)
        if (problem) return message.error(problem)
        if (!["active", "inactive"].includes(status)) return message.error("Select a valid status")

        const formData = { name: name.trim(), price: Number(price), stock: Number(stock), expectedStock, category, description: description.trim(), status }

        setIsProcessing(true)
        const token = localStorage.getItem("token")

        axios.patch(`${API_URL}/products/update/${id}`, formData, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                const { status, data } = res
                if (status === 200) {
                    message.success(data.message)
                    setDocuments(previous => previous.map(document => document.id === id ? data.updatedProduct : document))
                    setIsModalOpen(false)
                }
            })
            .catch((error) => {
                message.error(error.response?.data?.message || "Something went wrong while updating a product")
            })
            .finally(() => {
                setIsProcessing(false)
            })
    }

    // Handle Cancel Button
    const handleCancel = () => {
        if (isProcessing && state.id) return
        editRequest.current?.abort()
        setIsProcessing(false)
        setIsModalOpen(false)
    }

    // Delete Product Button
    const deleteProduct = (id) => {
        setIsProcessing(true)
        const token = localStorage.getItem("token")

        axios.delete(`${API_URL}/products/delete/${id}`, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                const { status, data } = res
                if (status === 200) {
                    setDocuments(previous => previous.filter(document => document.id !== id))
                    message.success(data.message)
                }
            })
            .catch((error) => {
                message.error(error.response?.data?.message || "Something went wrong while deleting a product")
            })
            .finally(() => {
                setIsProcessing(false)
            })
    }

    const columns = [
        {
            title: 'Product',
            dataIndex: 'imageURL',
            render: (text, record) => (
                <div className="d-flex align-items-center gap-3">
                    <span className="admin-product-thumbnail">
                        {text ? <Image src={text} alt={record.name} width="100%" height="100%" /> : <PictureOutlined aria-hidden="true" />}
                    </span>
                    <div>
                        <div className="fw-bold text-dark text-capitalize" style={{ fontSize: "0.95rem" }}>{record.name}</div>
                        <div className="text-muted small">ID: <span className="font-monospace">{record.id?.slice(0, 8)}...</span></div>
                    </div>
                </div>
            )
        },
        {
            title: 'Category',
            dataIndex: 'category',
            render: text => (
                <Tag color="geekblue" className="text-capitalize px-2 py-0 fw-semibold" style={{ borderRadius: 6 }}>
                    {text}
                </Tag>
            )
        },
        {
            title: 'Price',
            dataIndex: 'price',
            render: text => <span className="fw-bold text-dark">Rs. {Number(text).toLocaleString()}</span>
        },
        {
            title: 'Stock',
            dataIndex: 'stock',
            render: text => {
                const stockVal = Number(text)
                const color = stockVal > 10 ? "green" : stockVal > 0 ? "orange" : "red"
                return (
                    <Tag color={color} className="fw-semibold px-2 py-0" style={{ borderRadius: 6 }}>
                        {stockVal} units
                    </Tag>
                )
            }
        },
        {
            title: "Status",
            dataIndex: "status",
            render: text => (
                <Tag color={text === "active" ? "success" : "default"} className="text-uppercase fw-semibold" style={{ borderRadius: 6 }}>
                    {text}
                </Tag>
            )
        },
        {
            title: 'Description',
            dataIndex: 'description',
            render: text => (
                <div className="text-muted text-truncate" style={{ maxWidth: 200 }} title={text}>
                    {text}
                </div>
            )
        },
        {
            title: 'Created Time',
            dataIndex: 'createdAt',
            render: text => <span className="text-muted small">{dayjs(text).format("DD-MMM-YYYY, hh:mm A")}</span>
        },
        {
            title: 'Action',
            render: (_, record) => (
                <AdminRowActions
                    editLabel="Edit product details"
                    onEdit={() => showModal(record.id)}
                    deleteLabel="Delete product"
                    deleteTitle="Delete Product"
                    deleteDescription="Are you sure you want to permanently delete this product?"
                    onDelete={() => deleteProduct(record.id)}
                />
            )
        }
    ]

    return (
        <section className="admin-page" aria-labelledby="admin-products-heading">
            <header className="admin-page__heading">
                <div>
                    <h1 id="admin-products-heading">Product Inventory</h1>
                    <p>{documents.length} {documents.length === 1 ? "product" : "products"} in your catalog</p>
                </div>
                <Link to="/dashboard/products/add" className="admin-primary">
                    <PlusOutlined /> Add New Product
                </Link>
            </header>

            <Table
                className="admin-table"
                scroll={{ x: 'max-content' }}
                columns={columns}
                dataSource={documents}
                rowKey="id"
                loading={isProcessing}
                pagination={{ pageSize: 8, showSizeChanger: true }}
            />

            <Modal
                rootClassName="admin-modal"
                title="Edit Product Details"
                confirmLoading={isProcessing}
                centered={true}
                open={isModalOpen}
                onOk={handleOk}
                onCancel={handleCancel}
                okText="Save Changes"
                okButtonProps={{ className: "admin-modal__submit", disabled: !state.id }}
                width={620}
            >
                <Form layout="vertical" className="storefront-form admin-form admin-form--grid">
                    <Form.Item label="Product Name" htmlFor="admin-edit-name" required className="storefront-form__field admin-form__full">
                        <Input id="admin-edit-name" size="large" value={state.name} placeholder="Enter product name" name="name" onChange={handleChange} />
                    </Form.Item>
                    <Form.Item label="Price (Rs.)" htmlFor="admin-edit-price" required className="storefront-form__field">
                        <Input id="admin-edit-price" type="number" size="large" value={state.price} placeholder="Enter price" name="price" onChange={handleChange} />
                    </Form.Item>
                    <Form.Item label="Stock Units" htmlFor="admin-edit-stock" required className="storefront-form__field">
                        <Input id="admin-edit-stock" type="number" size="large" value={state.stock} placeholder="Available units" name="stock" onChange={handleChange} />
                    </Form.Item>
                    <Form.Item label="Category" htmlFor="admin-edit-category" required className="storefront-form__field">
                        <Select id="admin-edit-category" size="large" value={state.category} placeholder="Select a category" onChange={(value) => { setState({ ...state, category: value }) }}>
                            <Option value="electronics">Electronics</Option>
                            <Option value="glasses">Glasses</Option>
                            <Option value="furnitures">Furnitures</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item label="Publication Status" htmlFor="admin-edit-status" required className="storefront-form__field">
                        <Select id="admin-edit-status" size="large" value={state.status} placeholder="Select status" onChange={(value) => { setState({ ...state, status: value }) }}>
                            <Option value="active">Active (Visible)</Option>
                            <Option value="inactive">Inactive (Hidden)</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item label="Product Description" htmlFor="admin-edit-description" required className="storefront-form__field admin-form__full">
                        <TextArea id="admin-edit-description" rows={4} placeholder="Describe features, material, and warranty..." value={state.description} name="description" onChange={handleChange} />
                    </Form.Item>
                </Form>
            </Modal>
        </section>
    )
}

export default All
