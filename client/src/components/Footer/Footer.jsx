import {
    FaBagShopping,
    FaEnvelope,
    FaFacebookF,
    FaInstagram,
    FaLinkedinIn,
    FaLocationDot,
    FaPhone,
    FaShieldHalved,
    FaYoutube,
} from 'react-icons/fa6'
import { Link } from 'react-router-dom'
import './Footer.scss'

const socialLinks = [
    { label: 'Facebook', href: 'https://www.facebook.com/', icon: FaFacebookF },
    { label: 'Instagram', href: 'https://www.instagram.com/', icon: FaInstagram },
    { label: 'YouTube', href: 'https://www.youtube.com/', icon: FaYoutube },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/', icon: FaLinkedinIn },
]

const navigationLinks = [
    { label: 'Home', to: '/' },
    { label: 'Browse Products', to: '/products' },
    { label: 'About Our Story', to: '/about' },
    { label: 'Services & Guarantee', to: '/services' },
    { label: 'Customer Support', to: '/contact' },
]

const featuredCategories = [
    'Consumer Electronics',
    'Designer Fashion & Apparel',
    'Home & Living Decor',
    'Sports & Active Outdoors',
    'Watches & Eyewear',
]

const supportEmail = 'support@apexstore.pk'
const policyRequests = ['Privacy Policy', 'Terms of Service']

const Footer = () => (
    <footer className="storefront-footer">
        <div className="storefront-container storefront-footer__grid">
            <div>
                <Link to="/" className="storefront-footer__brand">
                    <span className="storefront-footer__brand-icon">
                        <FaBagShopping aria-hidden="true" />
                    </span>
                    ApexStore
                </Link>
                <p className="storefront-footer__description">
                    Shop curated electronics, fashion, and home essentials, delivered right to your doorstep.
                </p>
                <ul className="storefront-footer__socials" role="list" aria-label="Social media">
                    {socialLinks.map(({ label, href, icon: Icon }) => (
                        <li key={label}>
                            <a href={href} aria-label={label}>
                                <Icon aria-hidden="true" />
                            </a>
                        </li>
                    ))}
                </ul>
            </div>

            <nav aria-labelledby="footer-navigation-heading">
                <h2 id="footer-navigation-heading">Navigation</h2>
                <ul className="storefront-footer__list" role="list">
                    {navigationLinks.map(({ label, to }) => (
                        <li key={to}><Link to={to}>{label}</Link></li>
                    ))}
                </ul>
            </nav>

            <nav aria-labelledby="footer-categories-heading">
                <h2 id="footer-categories-heading">Featured Categories</h2>
                <ul className="storefront-footer__list" role="list">
                    {featuredCategories.map((category) => (
                        <li key={category}><Link to="/products">{category}</Link></li>
                    ))}
                </ul>
            </nav>

            <div>
                <h2>Get In Touch</h2>
                <address>
                    <ul className="storefront-footer__list storefront-footer__contact" role="list">
                        <li>
                            <FaLocationDot aria-hidden="true" />
                            <span>Plot 14, DHA Phase 6, Lahore, Pakistan</span>
                        </li>
                        <li>
                            <FaPhone aria-hidden="true" />
                            <a href="tel:+923000000000">+92 300 000 0000</a>
                        </li>
                        <li>
                            <FaEnvelope aria-hidden="true" />
                            <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
                        </li>
                    </ul>
                </address>
                <p className="storefront-footer__protection">
                    <FaShieldHalved aria-hidden="true" />
                    100% Buyer Protection Guaranteed
                </p>
            </div>
        </div>

        <div className="storefront-footer__bottom">
            <div className="storefront-container storefront-footer__bottom-row">
                <p>&copy; {new Date().getFullYear()} ApexStore Marketplace Ltd.</p>
                <nav aria-label="Legal information" className="storefront-footer__policies">
                    {policyRequests.map((policy) => (
                        <a
                            key={policy}
                            href={`mailto:${supportEmail}?subject=${encodeURIComponent(`${policy} request`)}`}
                            aria-label={`Request the ${policy} by email`}
                        >
                            {policy}
                        </a>
                    ))}
                </nav>
            </div>
        </div>
    </footer>
)

export default Footer
