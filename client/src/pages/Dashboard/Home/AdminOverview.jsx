import { Skeleton } from 'antd'
import { FaArrowRight, FaBoxesStacked, FaChartLine, FaClipboardList, FaPlus, FaUsers } from 'react-icons/fa6'
import { Link } from 'react-router-dom'

const shortcuts = [
    { label: 'Manage Products', to: '/dashboard/products', icon: FaBoxesStacked },
    { label: 'Manage Orders', to: '/dashboard/orders', icon: FaClipboardList },
    { label: 'Manage Users', to: '/dashboard/users', icon: FaUsers },
]

const AdminOverview = ({ user, stats }) => (
    <section className="admin-page" aria-labelledby="admin-overview-heading">
        <header className="admin-page__heading">
            <div>
                <h1 id="admin-overview-heading">Dashboard Overview</h1>
                <p>Welcome back, {user?.fullName || 'Administrator'}.</p>
            </div>
            <Link className="admin-primary" to="/dashboard/products/add"><FaPlus aria-hidden="true" /> Add Product</Link>
        </header>

        <div className="admin-metrics" aria-label="Store metrics">
            <article className="admin-metric admin-metric--purple">
                <span className="admin-metric__icon"><FaChartLine aria-hidden="true" /></span>
                <div>
                    <h2>Total Sales</h2>
                    <p className="admin-metric__unavailable">Unavailable</p>
                </div>
            </article>
            {[
                { label: 'Total Orders', value: stats.ordersCount, tone: 'orange', icon: FaClipboardList },
                { label: 'Total Users', value: stats.usersCount, tone: 'green', icon: FaUsers },
                { label: 'Total Products', value: stats.productsCount, tone: 'blue', icon: FaBoxesStacked },
            ].map(({ label, value, tone, icon: Icon }) => (
                <article className={`admin-metric admin-metric--${tone}`} key={label}>
                    <span className="admin-metric__icon"><Icon aria-hidden="true" /></span>
                    <div>
                        <h2>{label}</h2>
                        {stats.loading ? <Skeleton.Input active size="small" /> : <p>{value?.toLocaleString() ?? '—'}</p>}
                    </div>
                </article>
            ))}
        </div>

        <section className="admin-shortcuts" aria-labelledby="admin-shortcuts-heading">
            <h2 id="admin-shortcuts-heading">Manage Store</h2>
            <div className="admin-shortcuts__links">
                {shortcuts.map(({ label, to, icon: Icon }) => (
                    <Link key={to} to={to}>
                        <Icon aria-hidden="true" /> <span>{label}</span> <FaArrowRight aria-hidden="true" />
                    </Link>
                ))}
            </div>
        </section>
    </section>
)

export default AdminOverview
