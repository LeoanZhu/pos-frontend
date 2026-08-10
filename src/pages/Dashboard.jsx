import { useState, useEffect } from 'react';
import api from '../api/client';

const OPEN_STATUSES = ['open', 'sentToKitchen', 'localPending', 'paymentFailed'];
const PAID_STATUSES = ['paid', 'closed', 'refunded'];

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrders() {
      try {
        const response = await api.get('/orders');
        setOrders(response.data.orders);
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, []);

  const openOrders = orders.filter((o) => OPEN_STATUSES.includes(o.status));
  const paidOrders = orders.filter((o) => PAID_STATUSES.includes(o.status));
  const todaysSales = paidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const avgOrderValue = paidOrders.length ? todaysSales / paidOrders.length : 0;

  if (loading) return <p style={{ padding: 24 }}>Loading...</p>;

  return (
    <div className="page">
      <h1>Dashboard</h1>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Sales (paid orders)</span>
          <span className="stat-value">${todaysSales.toFixed(2)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Open Orders</span>
          <span className="stat-value">{openOrders.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Avg Order Value</span>
          <span className="stat-value">${avgOrderValue.toFixed(2)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Orders</span>
          <span className="stat-value">{orders.length}</span>
        </div>
      </div>

      <h2 style={{ marginTop: 32 }}>Open Orders</h2>
      {openOrders.length === 0 && <p style={{ color: 'var(--color-text-muted)' }}>No open orders.</p>}
      <div className="order-card-grid">
        {openOrders.map((order) => (
          <div key={order.id} className="order-card">
            <strong>Order #{order.orderNumber}</strong>
            <span className={`badge status-open`}>{order.status}</span>
            <span>${Number(order.total).toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}