import { FaBagShopping } from 'react-icons/fa6'
import { Link } from 'react-router-dom'
import './AuthCard.scss'

const AuthCard = ({ title, subtitle, children, footer }) => (
    <main className="auth-page">
        <section className="auth-page__card" aria-labelledby="auth-heading" data-aos="zoom-in">
            <header className="auth-page__intro">
                <Link to="/" className="auth-page__brand">
                    <span className="auth-page__brand-icon"><FaBagShopping aria-hidden="true" /></span>
                    ApexStore
                </Link>
                <h1 id="auth-heading">{title}</h1>
                <p>{subtitle}</p>
            </header>
            {children}
            <p className="auth-page__footer">{footer}</p>
        </section>
    </main>
)

export default AuthCard
