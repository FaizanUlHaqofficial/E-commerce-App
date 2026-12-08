import { FaArrowRight, FaCrown } from 'react-icons/fa6'
import { Link } from 'react-router-dom'
import './DealsBanner.scss'

const DealsBanner = () => (
    <section className="deals-banner" aria-labelledby="deals-banner-heading">
        <div className="storefront-container deals-banner__content">
            <p className="deals-banner__badge">
                <FaCrown aria-hidden="true" />
                Limited Time Promotions
            </p>
            <h2 id="deals-banner-heading">Exclusive Deals Await You</h2>
            <p className="deals-banner__subtitle">
                Save on premium products with seasonal discounts, flash deals, and fast shipping.
            </p>
            <Link to="/products" className="deals-banner__button">
                Browse All Deals <FaArrowRight aria-hidden="true" />
            </Link>
        </div>
    </section>
)

export default DealsBanner
