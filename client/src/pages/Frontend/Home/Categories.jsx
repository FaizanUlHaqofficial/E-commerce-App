import { FaArrowRight, FaBasketball, FaCouch, FaDesktop, FaShirt } from 'react-icons/fa6'
import { Link } from 'react-router-dom'
import './Categories.scss'

const categories = [
    {
        id: 'electronics',
        title: 'Electronics',
        subtitle: 'Laptops, Phones & Tech',
        icon: FaDesktop,
    },
    {
        id: 'fashion',
        title: 'Fashion & Apparel',
        subtitle: 'Trending Styles & Fits',
        icon: FaShirt,
    },
    {
        id: 'home',
        title: 'Home & Living',
        subtitle: 'Decor, Furniture & Kitchen',
        icon: FaCouch,
    },
    {
        id: 'sports',
        title: 'Sports & Outdoors',
        subtitle: 'Fitness & Adventure Gear',
        icon: FaBasketball,
    },
]

const Categories = () => (
    <section className="categories" aria-labelledby="categories-heading">
        <div className="storefront-container">
            <header className="categories__intro">
                <p className="categories__badge">Curated Selections</p>
                <h2 id="categories-heading">Shop by Category</h2>
                <p className="categories__subtitle">
                    Explore handpicked collections crafted to fit your everyday lifestyle.
                </p>
            </header>

            <ul className="categories__grid" role="list">
                {categories.map(({ id, title, subtitle, icon: Icon }) => (
                    <li key={id}>
                        <Link to="/products" className={`categories__card categories__card--${id}`} aria-label={`Browse Catalog for ${title}`}>
                            <span className="categories__icon">
                                <Icon aria-hidden="true" />
                            </span>
                            <h3>{title}</h3>
                            <p className="categories__description">{subtitle}</p>
                            <span className="categories__cta">
                                Browse Catalog <FaArrowRight aria-hidden="true" />
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    </section>
)

export default Categories
