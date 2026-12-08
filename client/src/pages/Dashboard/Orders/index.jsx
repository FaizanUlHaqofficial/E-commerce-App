import { useEffect, useRef, useState } from "react"
import { Col, Row, Typography, Table, Button, Modal, Form, Input, Select, message, Tag } from "antd"
import { EyeOutlined, ShoppingOutlined, FileTextOutlined } from "@ant-design/icons"
import { useAuth } from "@/context/AuthContext"
import dayjs from "dayjs"
import axios from "axios"
import { API_URL } from "@/config/api"
import Aos from "aos"
import MyOrders from "./MyOrders"
import AdminRowActions from "../AdminRowActions"

const { Title } = Typography
const { Option } = Select

const initialState = { id: "", status: "" }

const Orders = () => {
  const [documents, setDocuments] = useState([])
  const [state, setState] = useState(initialState)
  const [isProcessing, setIsProcessing] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const editRequest = useRef(null)

  const { user } = useAuth()

  useEffect(() => {
    Aos.init({ duration: 700, once: true })
  }, [])

  const handleViewProducts = (order) => {
    setSelectedOrder(order)
    setIsViewModalOpen(true)
  }

  const handleChange = e => setState(s => ({ ...s, [e.target.name]: e.target.value }))

  // Get All Orders
  useEffect(() => {
    const request = new AbortController()
    const jwt = localStorage.getItem("token")

    axios.get(`${API_URL}/orders/all`, { headers: { Authorization: `Bearer ${jwt}` }, signal: request.signal })
      .then((res) => {
        const { status, data } = res
        if (!request.signal.aborted && status === 200) {
          setDocuments(data.orders)
        }
      })
      .catch((err) => {
        if (request.signal.aborted) return
        message.error(err.response?.data?.message || "Something went wrong while fetching orders")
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
    setIsProcessing(true)
    setIsModalOpen(true)
    const jwt = localStorage.getItem("token")

    axios.get(`${API_URL}/orders/single/${id}`, { headers: { Authorization: `Bearer ${jwt}` }, signal: request.signal })
      .then((res) => {
        const { status, data } = res
        if (status === 200 && !request.signal.aborted) {
          message.success(data.message)
          setState(data.order)
        }
      })
      .catch((error) => {
        if (!request.signal.aborted) message.error(error.response?.data?.message || "Something went wrong while fetching the order")
      })
      .finally(() => {
        if (!request.signal.aborted) setIsProcessing(false)
      })
  }

  // Handle Ok Button
  const handleOk = () => {
    if (isProcessing) return
    const { id, status } = state
    if (!id || !["pending", "processing", "shipped", "delivered", "cancelled"].includes(status)) return message.error("Select a valid order status")

    const formData = { id, status }
    const jwt = localStorage.getItem("token")

    setIsProcessing(true)
    axios.patch(`${API_URL}/orders/update/${id}`, formData, { headers: { Authorization: `Bearer ${jwt}` } })
      .then((res) => {
        const { status, data } = res
        if (status === 200) {
          message.success(data.message)
          setDocuments(prevOrder => prevOrder.map(order => order.id === state.id ? data.updatedOrder : order))
          setIsModalOpen(false)
        }
      })
      .catch((error) => {
        message.error(error.response?.data?.message || "Something went wrong while updating an order")
      })
      .finally(() => setIsProcessing(false))
  }

  // Handle Cancel Button
  const handleCancel = () => {
    if (isProcessing && state.id) return
    editRequest.current?.abort()
    setIsProcessing(false)
    setIsModalOpen(false)
  }

  // Delete Order Button
  const deleteOrder = (id) => {
    const jwt = localStorage.getItem("token")

    axios.delete(`${API_URL}/orders/delete/${id}`, { headers: { Authorization: `Bearer ${jwt}` } })
      .then((res) => {
        const { status, data } = res
        if (status === 200) {
          message.success(data.message)
          setDocuments(previous => previous.filter(item => item.id !== id))
        }
      })
      .catch((error) => {
        message.error(error.response?.data?.message || "Something went wrong while deleting an order")
      })
  }

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "pending": return "warning"
      case "processing": return "processing"
      case "shipped": return "cyan"
      case "delivered": return "success"
      case "cancelled": return "error"
      default: return "default"
    }
  }

  const getPaymentColor = (status) => {
    switch (status?.toLowerCase()) {
      case "paid": return "success"
      case "failed": return "error"
      default: return "warning"
    }
  }

  const columns = [
    {
      title: 'Order ID',
      dataIndex: 'id',
      render: text => (
        <span className="font-monospace text-primary fw-semibold" style={{ fontSize: "0.88rem" }}>
          #{text?.slice(-8) || text}
        </span>
      )
    },
    {
      title: 'Total Amount',
      dataIndex: 'totalAmount',
      render: text => <span className="fw-bold text-dark">Rs. {Number(text || 0).toLocaleString()}</span>
    },
    {
      title: 'Shipping Address',
      dataIndex: 'shippingAddress',
      render: text => (
        <div className="text-truncate" style={{ maxWidth: 220 }} title={text}>
          {text || "Standard Delivery"}
        </div>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: text => (
        <Tag color={getStatusColor(text)} className="text-uppercase fw-semibold px-2 py-0" style={{ borderRadius: 6 }}>
          {text}
        </Tag>
      )
    },
    {
      title: 'Payment',
      dataIndex: 'paymentStatus',
      render: text => (
        <Tag color={getPaymentColor(text)} className="text-uppercase fw-semibold px-2 py-0" style={{ borderRadius: 6 }}>
          {text || "Pending"}
        </Tag>
      )
    },
    {
      title: 'Placed At',
      dataIndex: 'createdAt',
      render: text => <span className="text-muted small">{dayjs(text).format("DD-MMM-YYYY, hh:mm A")}</span>
    },
    {
      title: 'Action',
      render: (_, record) => (
        <div className="admin-row-actions">
          <Button
            type="text"
            className="admin-row-action"
            icon={<EyeOutlined />}
            onClick={() => handleViewProducts(record)}
            aria-label="View order items"
            title="View Order Items"
          />
          {user?.role === "superAdmin" && (
            <AdminRowActions
              editLabel="Update order status"
              onEdit={() => showModal(record.id)}
              deleteLabel="Delete order"
              deleteTitle="Delete Order"
              deleteDescription="Are you sure you want to delete this order record?"
              onDelete={() => deleteOrder(record.id)}
            />
          )}
        </div>
      )
    }
  ]

  const isCustomer = user?.role === "customer"

  return (
    <div className={isCustomer ? undefined : "admin-page"}>
      {isCustomer ? (
        <MyOrders orders={documents} isLoading={isProcessing} onViewDetails={handleViewProducts} />
      ) : (
        <>
          <header className="admin-page__heading">
            <div>
              <h1>Orders Management</h1>
              <p>{documents.length} marketplace {documents.length === 1 ? "order" : "orders"}</p>
            </div>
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
        </>
      )}

      {/* Update Order Status Modal */}
      <Modal
        rootClassName="admin-modal"
        title="Update Order Fulfillment Status"
        confirmLoading={isProcessing}
        centered={true}
        open={isModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
        okText="Update Status"
        okButtonProps={{ className: "admin-modal__submit", disabled: !state.id }}
        width={500}
      >
        <Form layout="vertical" className="storefront-form admin-form">
          <Form.Item label="Order ID" htmlFor="admin-order-id" className="storefront-form__field">
            <Input id="admin-order-id" size="large" value={state.id} name="id" onChange={handleChange} disabled />
          </Form.Item>
          <Form.Item label="Fulfillment Status" htmlFor="admin-order-status" required className="storefront-form__field">
            <Select id="admin-order-status" size="large" value={state.status} onChange={(value) => { setState({ ...state, status: value }) }}>
              <Option value="pending">Pending</Option>
              <Option value="processing">Processing</Option>
              <Option value="shipped">Shipped</Option>
              <Option value="delivered">Delivered</Option>
              <Option value="cancelled">Cancelled</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* View Order Products Modal (Receipt/Invoice View) */}
      <Modal
        rootClassName={isCustomer ? "my-orders-receipt" : "admin-modal"}
        title={
          <div className="d-flex align-items-center gap-2">
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "rgba(79, 70, 229, 0.1)",
                color: "#4f46e5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <FileTextOutlined />
            </div>
            <span className="fw-bold font-heading fs-5">
              Order Receipt #{selectedOrder?.id?.slice(-8) || selectedOrder?.id}
            </span>
          </div>
        }
        open={isViewModalOpen}
        onCancel={() => setIsViewModalOpen(false)}
        footer={[
          <Button
            key="close"
            type="primary"
            onClick={() => setIsViewModalOpen(false)}
            className={isCustomer ? undefined : "admin-modal__submit"}
            style={isCustomer ? { borderRadius: 8 } : undefined}
          >
            Close Details
          </Button>
        ]}
        width={720}
        centered
      >
        {selectedOrder && (
          <div className="pt-2">
            {/* Summary Highlights */}
            <div className="p-3 rounded-3 mb-4" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <Row gutter={[16, 16]}>
                <Col xs={12} sm={6}>
                  <div className="text-muted small">Status</div>
                  <div className="mt-1">
                    <Tag color={getStatusColor(selectedOrder.status)} className="text-uppercase fw-semibold m-0">
                      {selectedOrder.status}
                    </Tag>
                  </div>
                </Col>
                <Col xs={12} sm={6}>
                  <div className="text-muted small">Payment</div>
                  <div className="mt-1">
                    <Tag color={getPaymentColor(selectedOrder.paymentStatus)} className="text-uppercase fw-semibold m-0">
                      {selectedOrder.paymentStatus || "Pending"}
                    </Tag>
                  </div>
                </Col>
                <Col xs={24} sm={12}>
                  <div className="text-muted small">Total Paid Amount</div>
                  <div className="fw-bold text-success fs-5">
                    Rs. {Number(selectedOrder.totalAmount || 0).toLocaleString()}
                  </div>
                </Col>
                <Col xs={24}>
                  <div className="text-muted small">Shipping Destination</div>
                  <div className="fw-semibold text-dark">
                    {selectedOrder.shippingAddress || "Not specified"}
                  </div>
                </Col>
              </Row>
            </div>

            {/* Products Table */}
            <Title level={5} className="mb-3 font-heading fw-bold d-flex align-items-center gap-2">
              <ShoppingOutlined className="text-primary" /> Purchased Items ({selectedOrder.products?.length || 0})
            </Title>
            <Table
              dataSource={selectedOrder.products}
              scroll={{ x: 'max-content' }}
              columns={[
                {
                  title: 'Item Name',
                  dataIndex: 'name',
                  render: text => <span className="fw-semibold text-dark text-capitalize">{text}</span>
                },
                {
                  title: 'Unit Price',
                  dataIndex: 'price',
                  render: text => <span>Rs. {Number(text || 0).toLocaleString()}</span>
                },
                {
                  title: 'Qty',
                  dataIndex: 'quantity',
                  render: text => <Tag color="blue">{text}</Tag>
                },
                {
                  title: 'Subtotal',
                  render: (_, item) => (
                    <span className="fw-bold text-dark">
                      Rs. {(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString()}
                    </span>
                  )
                }
              ]}
              pagination={false}
              rowKey="productId"
              size="small"
              bordered
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Orders
