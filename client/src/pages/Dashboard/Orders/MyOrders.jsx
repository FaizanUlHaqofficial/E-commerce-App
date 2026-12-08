import { Spin, Table } from 'antd'
import dayjs from 'dayjs'
import { FaArrowRight, FaBoxOpen } from 'react-icons/fa6'
import { Link } from 'react-router-dom'
import './MyOrders.scss'

const MyOrders = ({ orders, isLoading, onViewDetails }) => (
    <section className="my-orders" aria-labelledby="my-orders-heading">
        <header className="my-orders__intro">
            <h1 id="my-orders-heading">Order History</h1>
            <p>Track deliveries and review your past purchases.</p>
        </header>

        {isLoading && orders.length === 0 ? (
            <div className="my-orders__state" role="status">
                <Spin />
                <span>Loading orders…</span>
            </div>
        ) : orders.length === 0 ? (
            <div className="my-orders__state">
                <span className="my-orders__empty-icon"><FaBoxOpen aria-hidden="true" /></span>
                <h2>No orders found</h2>
                <Link to="/products" className="my-orders__shop">
                    Start Shopping <FaArrowRight aria-hidden="true" />
                </Link>
            </div>
        ) : (
            <Table
                className="my-orders__history"
                aria-label="Order history"
                dataSource={orders}
                rowKey="id"
                showHeader={false}
                rowHoverable={false}
                tableLayout="fixed"
                loading={isLoading}
                pagination={{ pageSize: 8, showSizeChanger: true }}
                columns={[
                    {
                        key: 'order-card',
                        render: (_, order) => (
                            <article className="my-orders__card">
                                <div>
                                    <h2 title={order.id}>Order #{order.id?.slice(-8) || order.id}</h2>
                                    <span className="my-orders__status" data-status={order.status?.toLowerCase()}>
                                        {order.status || 'Unknown'}
                                    </span>
                                </div>

                                <dl className="my-orders__fact">
                                    <dt>Placed on</dt>
                                    <dd>
                                        <time dateTime={order.createdAt}>
                                            {dayjs(order.createdAt).format('DD MMM YYYY')}
                                            <small>{dayjs(order.createdAt).format('hh:mm A')}</small>
                                        </time>
                                    </dd>
                                </dl>

                                <dl className="my-orders__fact">
                                    <dt>Total</dt>
                                    <dd>Rs. {Number(order.totalAmount || 0).toLocaleString()}</dd>
                                </dl>

                                <button
                                    type="button"
                                    className="my-orders__details"
                                    aria-label={`View Details for order ${order.id}`}
                                    onClick={() => onViewDetails(order)}
                                >
                                    View Details
                                </button>
                            </article>
                        ),
                    },
                ]}
            />
        )}
    </section>
)

export default MyOrders
