import { useEffect, useRef, useState } from "react"
import { Table, Modal, Form, Input, Select, message, Tag, Avatar } from "antd"
import { UserOutlined } from "@ant-design/icons"
import dayjs from "dayjs"
import axios from "axios"
import { API_URL } from "@/config/api"
import Aos from "aos"
import AdminRowActions from "../AdminRowActions"

const { Option } = Select

const initialState = { fullName: "", role: "", status: "" }

const Users = () => {
  const [documents, setDocuments] = useState([])
  const [state, setState] = useState(initialState)
  const [isProcessing, setIsProcessing] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const editRequest = useRef(null)

  const handleChange = e => setState(s => ({ ...s, [e.target.name]: e.target.value }))

  useEffect(() => {
    Aos.init({ duration: 700, once: true })
  }, [])

  // Get All Users
  useEffect(() => {
    const request = new AbortController()
    const jwt = localStorage.getItem("token")

    axios.get(`${API_URL}/auth/users`, { headers: { Authorization: `Bearer ${jwt}` }, signal: request.signal })
      .then((res) => {
        const { status, data } = res
        if (!request.signal.aborted && status === 200) {
          setDocuments(data.users)
        }
      })
      .catch((err) => {
        if (request.signal.aborted) return
        message.error(err.response?.data?.message || "Something went wrong while fetching users")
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
  const showModal = (_id) => {
    editRequest.current?.abort()
    const request = new AbortController()
    editRequest.current = request
    setState(initialState)
    setIsProcessing(true)
    setIsModalOpen(true)
    const jwt = localStorage.getItem("token")

    axios.get(`${API_URL}/auth/single/user/${_id}`, { headers: { Authorization: `Bearer ${jwt}` }, signal: request.signal })
      .then((res) => {
        const { status, data } = res
        if (status === 200 && !request.signal.aborted) {
          message.success(data.message)
          setState(data.singleUser)
        }
      })
      .catch((err) => {
        if (!request.signal.aborted) message.error(err.response?.data?.message || "Something went wrong while fetching the user")
      })
      .finally(() => {
        if (!request.signal.aborted) setIsProcessing(false)
      })
  }

  // Handle Ok Button
  const handleOk = () => {
    if (isProcessing || !state._id) return
    const { fullName, role, status } = state
    if (!fullName?.trim() || !["customer", "superAdmin"].includes(role) || !["active", "inactive"].includes(status)) {
      return message.error("Select a valid role and account status")
    }

    const formData = { fullName, role, status }
    const jwt = localStorage.getItem("token")

    setIsProcessing(true)
    axios.patch(`${API_URL}/auth/update-user-by-admin/${state._id}`, formData, { headers: { Authorization: `Bearer ${jwt}` } })
      .then((res) => {
        const { status, data } = res
        if (status === 200) {
          message.success(data.message)
          setDocuments(prevUser => prevUser.map(user => user.uid === state.uid ? data.updatedUser : user))
          setIsModalOpen(false)
        }
      })
      .catch((err) => {
        message.error(err.response?.data?.message || "Something went wrong while updating a user")
      })
      .finally(() => setIsProcessing(false))
  }

  // Handle Cancel Button
  const handleCancel = () => {
    if (isProcessing && state._id) return
    editRequest.current?.abort()
    setIsProcessing(false)
    setIsModalOpen(false)
  }

  // Delete User Button
  const deleteUser = (_id) => {
    const jwt = localStorage.getItem("token")

    axios.delete(`${API_URL}/auth/delete-user-by-admin/${_id}`, { headers: { Authorization: `Bearer ${jwt}` } })
      .then((res) => {
        const { status, data } = res
        if (status === 200) {
          message.success(data.message)
          setDocuments(previous => previous.filter(item => item._id !== _id))
        }
      })
      .catch((err) => {
        message.error(err.response?.data?.message || "Something went wrong while deleting a user")
      })
  }

  const columns = [
    {
      title: 'Member',
      dataIndex: 'fullName',
      render: (text, record) => (
        <div className="d-flex align-items-center gap-3">
          <Avatar
            size={40}
            style={{
              background: record.role === 'superAdmin' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'linear-gradient(135deg, #4f46e5, #06b6d4)',
              fontWeight: 700,
              color: '#ffffff'
            }}
          >
            {text ? text[0].toUpperCase() : <UserOutlined />}
          </Avatar>
          <div>
            <div className="fw-bold text-dark text-capitalize" style={{ fontSize: "0.95rem" }}>{text || "Unnamed Member"}</div>
            <div className="text-muted small">{record.email}</div>
          </div>
        </div>
      )
    },
    {
      title: 'Account Role',
      dataIndex: 'role',
      render: text => (
        <Tag color={text === 'superAdmin' ? 'gold' : 'blue'} className="text-uppercase fw-semibold px-2 py-0" style={{ borderRadius: 6 }}>
          {text === 'superAdmin' ? 'Super Admin' : 'Customer'}
        </Tag>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: text => (
        <Tag color={text === 'active' ? 'success' : 'default'} className="text-uppercase fw-semibold px-2 py-0" style={{ borderRadius: 6 }}>
          {text || 'Active'}
        </Tag>
      )
    },
    {
      title: 'Registered On',
      dataIndex: 'createdAt',
      render: text => <span className="text-muted small">{dayjs(text).format("DD-MMM-YYYY, hh:mm A")}</span>
    },
    {
      title: 'Last Modified',
      dataIndex: 'updatedAt',
      render: text => <span className="text-muted small">{dayjs(text).format("DD-MMM-YYYY, hh:mm A")}</span>
    },
    {
      title: 'Action',
      render: (_, record) => (
        <AdminRowActions
          editLabel="Edit role and status"
          onEdit={() => showModal(record._id)}
          deleteLabel="Delete account"
          deleteTitle="Delete User"
          deleteDescription="Are you sure you want to permanently delete this user account?"
          onDelete={() => deleteUser(record._id)}
        />
      )
    }
  ]

  return (
    <section className="admin-page" aria-labelledby="admin-users-heading">
      <header className="admin-page__heading">
        <div>
          <h1 id="admin-users-heading">User Directory</h1>
          <p>{documents.length} marketplace {documents.length === 1 ? "account" : "accounts"}</p>
        </div>
      </header>

      <Table
        className="admin-table"
        scroll={{ x: 'max-content' }}
        columns={columns}
        dataSource={documents}
        rowKey={(record) => record.uid || record._id}
        loading={isProcessing}
        pagination={{ pageSize: 8, showSizeChanger: true }}
      />

      <Modal
        rootClassName="admin-modal"
        title="Edit User Role & Permissions"
        confirmLoading={isProcessing}
        centered={true}
        open={isModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
        okText="Save Changes"
        okButtonProps={{ className: "admin-modal__submit", disabled: !state._id }}
        width={500}
      >
        <Form layout="vertical" className="storefront-form admin-form">
          <Form.Item label="Full Name" htmlFor="admin-user-name" required className="storefront-form__field">
            <Input id="admin-user-name" size="large" value={state.fullName} name="fullName" onChange={handleChange} disabled />
          </Form.Item>
          <Form.Item label="Assigned Role" htmlFor="admin-user-role" required className="storefront-form__field">
            <Select id="admin-user-role" size="large" value={state.role} onChange={(value) => { setState({ ...state, role: value }) }}>
              <Option value="customer">Customer (Standard User)</Option>
              <Option value="superAdmin">Super Admin (Full Access)</Option>
            </Select>
          </Form.Item>
          <Form.Item label="Account Status" htmlFor="admin-user-status" required className="storefront-form__field">
            <Select id="admin-user-status" size="large" value={state.status} onChange={(value) => { setState({ ...state, status: value }) }}>
              <Option value="active">Active (Access Granted)</Option>
              <Option value="inactive">Inactive (Suspended)</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </section>
  )
}

export default Users
