import { FaArrowRightFromBracket, FaBagShopping, FaHouse, FaReceipt, FaStore, FaUser } from 'react-icons/fa6'
import { Link, NavLink } from 'react-router-dom'
import './CustomerDashboard.scss'

const CustomerDashboard = ({ user, onLogout, year, children }) => (
    <div className="customer-dashboard">
        <header className="customer-dashboard__header">
            <div className="storefront-container">
                <Link to="/" className="customer-dashboard__brand">
                    <span className="customer-dashboard__brand-icon"><FaBagShopping aria-hidden="true" /></span>
                    ApexStore
                </Link>
            </div>
        </header>

        <div className="storefront-container customer-dashboard__layout">
            <aside className="customer-dashboard__sidebar">
                <div className="customer-dashboard__profile">
                    <span className="customer-dashboard__avatar" aria-hidden="true">
                        {user?.fullName ? user.fullName[0].toUpperCase() : <FaUser />}
                    </span>
                    <div>
                        <p className="customer-dashboard__name">{user?.fullName || 'My Account'}</p>
                        {user?.email && <p className="customer-dashboard__email">{user.email}</p>}
                    </div>
                </div>

                <nav className="customer-dashboard__nav" aria-label="My account">
                    <NavLink to="/dashboard" end>
                        <FaHouse aria-hidden="true" /> Account Overview
                    </NavLink>
                    <NavLink to="/dashboard/orders">
                        <FaReceipt aria-hidden="true" /> My Orders
                    </NavLink>
                    <Link to="/">
                        <FaStore aria-hidden="true" /> Storefront
                    </Link>
                    <button type="button" className="customer-dashboard__logout" onClick={onLogout}>
                        <FaArrowRightFromBracket aria-hidden="true" /> Logout
                    </button>
                </nav>
            </aside>

            <main className="customer-dashboard__main">{children}</main>
        </div>

        <footer className="storefront-container customer-dashboard__footer">&copy; {year} ApexStore Marketplace Ltd.</footer>
    </div>
)

export default CustomerDashboard
