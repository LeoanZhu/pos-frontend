import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import api from '../api/client';
import OrderPanel from '../components/OrderPanel';
import NewOrderModal from '../components/NewOrderModal';
import { useConnectionStore } from '../store/connectionStore';
import ConflictBanner from '../components/ConflictBanner';
import { socket } from '../socket.js';

const OPEN_STATUSES = ['open', 'sentToKitchen', 'localPending', 'paymentFailed'];
const PAID_STATUSES = ['paid', 'closed', 'refunded'];

export default function Register() {
  const restaurant = useAuthStore((state) => state.restaurant);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('open');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showNewOrder, setShowNewOrder] = useState(false);
  const isOnline = useConnectionStore((state) => state.isOnline);

  function handleOrderPaid(updatedOrder) {
    setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
    setSelectedOrder(updatedOrder);
  }

  function handleOrderCreated(newOrder) {
    setOrders((prev) => [newOrder, ...prev]);
    setSelectedOrder(newOrder);
    setShowNewOrder(false);
    setActiveTab('open');
  }

useEffect(() => {
  async function fetchOrders() {
    try {
      const response = await api.get('/orders');
      setOrders(response.data.orders);
    } catch (err) {
      setError('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }

  fetchOrders();

  window.addEventListener('offline-sync-complete', fetchOrders);
  return () => window.removeEventListener('offline-sync-complete', fetchOrders);
}, []);

  useEffect(() => {
    if (!restaurant?.id) return;
    socket.emit('join-restaurant', restaurant.id);

    function handleOrderUpdate(updatedOrder) {
    if (updatedOrder._emittedAt) {
        const latency = Date.now() - updatedOrder._emittedAt;
        console.log(`Real-time sync latency: ${latency}ms`);
    }
    const { _emittedAt, ...cleanOrder } = updatedOrder;
    setOrders((prev) => {
        const exists = prev.some((o) => o.id === cleanOrder.id);
        if (exists) {
        return prev.map((o) => (o.id === cleanOrder.id ? cleanOrder : o));
        }
        return [cleanOrder, ...prev];
    });
    }

    socket.on('order:updated', handleOrderUpdate);
    return () => socket.off('order:updated', handleOrderUpdate);
  }, [restaurant?.id]);

  const openOrders = orders.filter((o) => OPEN_STATUSES.includes(o.status));
  const voidOrders = orders.filter((o) => o.status === 'voided');
  const paidOrders = orders.filter((o) => PAID_STATUSES.includes(o.status));

  const tabs = { open: openOrders, void: voidOrders, paid: paidOrders };
  const visibleOrders = tabs[activeTab];
  const activeOrder = orders.find((o) => o.id === selectedOrder?.id) || null;

  return (
    <div className="page">
      <h1>Orders</h1>

      <div className={`banner ${isOnline ? 'online' : 'offline'}`}>
        {isOnline ? '● Online' : '● Offline — changes will sync when reconnected'}
      </div>

      <ConflictBanner />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="tab-bar">
          <button className={activeTab === 'open' ? 'active' : ''} onClick={() => setActiveTab('open')}>
            Open ({openOrders.length})
          </button>
          <button className={activeTab === 'void' ? 'active' : ''} onClick={() => setActiveTab('void')}>
            Void ({voidOrders.length})
          </button>
          <button className={activeTab === 'paid' ? 'active' : ''} onClick={() => setActiveTab('paid')}>
            Paid ({paidOrders.length})
          </button>
        </div>
        <button className="primary" onClick={() => setShowNewOrder(true)}>+ New Order</button>
      </div>

      {loading && <p>Loading...</p>}
      {error && <div className="banner error">{error}</div>}
      {!loading && !error && visibleOrders.length === 0 && (
        <p style={{ color: 'var(--color-text-muted)' }}>No orders here.</p>
      )}

      <div className="order-card-grid">
        {visibleOrders.map((order) => (
          <div
            key={order.id}
            className={`order-card${selectedOrder?.id === order.id ? ' selected' : ''}`}
            onClick={() => setSelectedOrder(order)}
          >
            <strong>
              Order #{order.orderNumber}
              {order.origin === 'online' && <span className="badge online" style={{ marginLeft: 8 }}>Online</span>}
            </strong>
            <span className={`badge status-${order.status === 'voided' ? 'voided' : order.status === 'paid' ? 'paid' : 'open'}`}>
              {order.status}
            </span>
            <span>${Number(order.total).toFixed(2)}</span>
          </div>
        ))}
      </div>

        {activeOrder && (
                <OrderPanel
                order={activeOrder}
                onPaid={handleOrderPaid}
                onClose={() => setSelectedOrder(null)}
                />
            )}

      {showNewOrder && (
        <NewOrderModal
          onClose={() => setShowNewOrder(false)}
          onCreated={handleOrderCreated}
        />
      )}
    </div>
  );
}