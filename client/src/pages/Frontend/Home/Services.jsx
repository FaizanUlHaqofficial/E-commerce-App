import { FaArrowRotateLeft, FaShieldHalved, FaTruckFast } from 'react-icons/fa6'
import './Services.scss'

const benefits = [
    {
        tone: 'purple',
        icon: FaTruckFast,
        label: 'Fast & Reliable',
        title: 'Free Shipping',
        description: 'Get free express delivery nationwide on orders over Rs. 2,000, with live tracking.',
    },
    {
        tone: 'green',
        icon: FaShieldHalved,
        label: '100% Protected',
        title: 'Secure Payments',
        description: 'Pay by debit or credit card with 256-bit SSL encryption, or choose cash on delivery.',
    },
    {
        tone: 'orange',
        icon: FaArrowRotateLeft,
        label: 'Hassle-Free',
        title: '7-Day Easy Returns',
        description: 'Changed your mind? Return your purchase within 7 days for a refund.',
    },
]

const Services = () => (
    <section className="customer-promise" aria-labelledby="customer-promise-heading">
        <div className="storefront-container">
            <header className="customer-promise__intro">
                <p className="customer-promise__badge">Our Customer Promise</p>
                <h1 id="customer-promise-heading">Why Shop With ApexStore</h1>
                <p className="customer-promise__subtitle">
                    From checkout to your doorstep, we make shopping simple, secure, and worry-free.
                </p>
            </header>

            <ul className="customer-promise__grid" role="list">
                {benefits.map(({ tone, icon: Icon, label, title, description }) => (
                    <li key={tone} className={`customer-promise__card customer-promise__card--${tone}`}>
                        <span className="customer-promise__icon">
                            <Icon aria-hidden="true" />
                        </span>
                        <p className="customer-promise__label">{label}</p>
                        <h2>{title}</h2>
                        <p className="customer-promise__description">{description}</p>
                    </li>
                ))}
            </ul>
        </div>
    </section>
)

export default Services
