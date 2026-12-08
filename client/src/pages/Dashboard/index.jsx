import { useState } from 'react'
import { Avatar, Dropdown, Layout, Menu, Tag, Button } from 'antd'
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  ShopOutlined,
  UserOutlined,
  AppstoreOutlined
} from '@ant-design/icons'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import Routes from "./Routes"
import sidebarItems from "./SidebarItems"
import CustomerDashboard from './CustomerDashboard'
import { useAuth } from '@/context/AuthContext'
import '@/scss/storefront-forms.scss'
import './AdminPanel.scss'
import './AdminManagement.scss'

const { Header, Content, Footer, Sider } = Layout

const Dashboard = () => {
  const { user, handleLogout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarPath, setSidebarPath] = useState(location.pathname)
  const currentYear = new Date().getFullYear()

  if (sidebarPath !== location.pathname) {
    setSidebarPath(location.pathname)
    if (isMobile) setCollapsed(true)
  }

  const getSelectedKey = () => {
    if (location.pathname.includes("/dashboard/products")) return "2"
    if (location.pathname.includes("/dashboard/orders")) return "3"
    if (location.pathname.includes("/dashboard/users")) return "4"
    return "1"
  }

  const getPageTitle = () => {
    if (location.pathname.includes("/dashboard/products/add")) return "Add New Product"
    if (location.pathname.includes("/dashboard/products")) return "Product Inventory"
    if (location.pathname.includes("/dashboard/orders")) return "Orders Management"
    if (location.pathname.includes("/dashboard/users")) return "User Management"
    return "Dashboard Overview"
  }

  const items = [
    {
      key: 'profile-info',
      label: (
        <div className="py-1 px-1">
          <div className="fw-bold text-dark">{user?.fullName || "User Account"}</div>
          <div className="text-muted small">{user?.email}</div>
          <div className="mt-1">
            <Tag color={user?.role === "superAdmin" ? "gold" : "blue"} className="text-uppercase m-0">
              {user?.role === "superAdmin" ? "Super Admin" : "Customer"}
            </Tag>
          </div>
        </div>
      ),
      disabled: true
    },
    { type: 'divider' },
    {
      key: 'store-link',
      label: 'Storefront',
      icon: <ShopOutlined />,
      onClick: () => navigate("/")
    },
    { type: 'divider' },
    {
      key: 'logout-action',
      label: 'Sign Out',
      icon: <LogoutOutlined />,
      danger: true,
      onClick: handleLogout
    }
  ]

  if (user?.role === 'customer') {
    return (
      <CustomerDashboard user={user} onLogout={handleLogout} year={currentYear}>
        <Routes />
      </CustomerDashboard>
    )
  }

  return (
    <Layout className={["admin-panel", isMobile && "admin-panel--mobile", collapsed && "admin-panel--collapsed"].filter(Boolean).join(" ")}>
      {isMobile && !collapsed && (
        <button type="button" className="admin-panel__backdrop" aria-label="Close navigation menu" onClick={() => setCollapsed(true)} />
      )}

      <Sider
        className="admin-panel__sidebar"
        id="admin-navigation"
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        breakpoint="lg"
        onBreakpoint={(broken) => {
          setIsMobile(broken)
          if (broken) setCollapsed(true)
        }}
        collapsedWidth={isMobile ? 0 : 80}
        width={250}
        trigger={null}
      >
        <Link to="/" className="admin-panel__brand" aria-label="ApexStore storefront">
          <span className="admin-panel__brand-icon"><AppstoreOutlined /></span>
          {!collapsed && <span>ApexStore</span>}
        </Link>

        {!collapsed && (
          <div className="admin-panel__profile">
            <Avatar size={36} className="admin-panel__avatar">
              {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
            </Avatar>
            <div>
              <strong>{user?.fullName || "Account"}</strong>
              <p>Administrator</p>
            </div>
          </div>
        )}

        <Menu
          className="admin-panel__nav"
          aria-label="Administration"
          theme="dark"
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={sidebarItems.filter(item => !item.allowedroles || item.allowedroles.includes(user.role))}
        />

        <div className="admin-panel__sidebar-footer">
          <Link to="/" className="admin-panel__store-link" aria-label="Visit storefront">
            <ShopOutlined />
            {!collapsed && <span>Storefront</span>}
          </Link>
        </div>
      </Sider>

      <Layout className="admin-panel__workspace">
        <Header className="dashboard-header admin-panel__header" aria-label={getPageTitle()}>
          <div className="admin-panel__toolbar">
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              className="admin-panel__toggle"
              aria-label="Toggle navigation menu"
              aria-controls="admin-navigation"
              aria-expanded={!collapsed}
            />
            <span>Admin Panel</span>
          </div>

          <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight">
            <button type="button" className="admin-panel__account" aria-label="Account menu">
              <Avatar size={32} className="admin-panel__avatar">
                {user?.fullName ? user.fullName[0].toUpperCase() : <UserOutlined />}
              </Avatar>
              <span>{user?.fullName || "My Account"}</span>
            </button>
          </Dropdown>
        </Header>

        <Content className="admin-panel__content">
          <Routes />
        </Content>

        <Footer className="admin-panel__footer">&copy; {currentYear} ApexStore Marketplace Ltd.</Footer>
      </Layout>
    </Layout>
  )
}

export default Dashboard
