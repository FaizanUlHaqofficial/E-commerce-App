import { useRef, useState } from 'react'
import { FaBagShopping, FaBars, FaCartShopping, FaXmark } from 'react-icons/fa6'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import './Navbar.scss'

const storefrontLinks = [
    { to: '/', label: 'Home' },
    { to: '/products', label: 'Products' },
    { to: '/about', label: 'About' },
    { to: '/services', label: 'Services' },
    { to: '/contact', label: 'Contact' },
]

const Navbar = () => {
    const { isAuth, user, handleLogout, cart } = useAuth()
    const { key: locationKey } = useLocation()
    const [menuLocation, setMenuLocation] = useState(null)
    const menuToggle = useRef(null)
    const menuOpen = menuLocation === locationKey

    if (menuLocation !== null && !menuOpen) {
        setMenuLocation(null)
    }

    const closeMenu = () => setMenuLocation(null)
    const handleEscape = (event) => {
        if (menuOpen && event.key === 'Escape') {
            closeMenu()
            menuToggle.current?.focus()
        }
    }

    const isCustomer = isAuth && user?.role === 'customer'
    const cartQuantity = cart?.reduce((total, item) => total + item.quantity, 0) ?? 0
    const cartLink = isCustomer && (
        <Link
            to="/cart"
            className="storefront-nav__cart"
            aria-label={`Cart (${cartQuantity})`}
            onClick={closeMenu}
        >
            <FaCartShopping aria-hidden="true" />
            <span className="storefront-nav__cart-count">{cartQuantity}</span>
        </Link>
    )

    return (
        <header className="storefront-header sticky-top">
            <nav className="storefront-container storefront-nav" aria-label="Main navigation" onKeyDown={handleEscape}>
                <Link to="/" className="storefront-nav__brand" onClick={closeMenu}>
                    <span className="storefront-nav__brand-icon">
                        <FaBagShopping aria-hidden="true" />
                    </span>
                    ApexStore
                </Link>

                <div className="storefront-nav__mobile-tools">
                    {cartLink}
                    <button
                        ref={menuToggle}
                        type="button"
                        className="storefront-nav__toggle"
                        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={menuOpen}
                        aria-controls="storefront-menu"
                        onClick={() => setMenuLocation(menuOpen ? null : locationKey)}
                    >
                        {menuOpen ? <FaXmark aria-hidden="true" /> : <FaBars aria-hidden="true" />}
                    </button>
                </div>

                <div className={`storefront-nav__menu${menuOpen ? ' is-open' : ''}`} id="storefront-menu">
                    <ul className="storefront-nav__links">
                        {storefrontLinks.map(({ to, label }) => (
                            <li key={to}>
                                <NavLink to={to} end={to === '/'} className="storefront-nav__link" onClick={closeMenu}>
                                    {label}
                                </NavLink>
                            </li>
                        ))}
                    </ul>

                    <div className="storefront-nav__actions">
                        {cartLink}
                        {isAuth ? (
                            <>
                                <Link to="/dashboard" className="storefront-nav__button storefront-nav__button--primary" onClick={closeMenu}>
                                    Dashboard
                                </Link>
                                <button
                                    type="button"
                                    className="storefront-nav__button"
                                    onClick={() => {
                                        closeMenu()
                                        handleLogout()
                                    }}
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/auth/login" className="storefront-nav__button" onClick={closeMenu}>
                                    Login
                                </Link>
                                <Link to="/auth/register" className="storefront-nav__button storefront-nav__button--primary" onClick={closeMenu}>
                                    Register
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </nav>
        </header>
    )
}

export default Navbar
