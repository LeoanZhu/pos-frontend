import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import api from '../api/client';
import OrderDetailModal from '../components/OrderDetailModal';
import NewOrderModal from '../components/NewOrderModal';
import { Link } from 'react-router-dom';

const OPEN_STATUSES = ['open', 'sentToKitchen', 'localPending', 'paymentFailed'];
const PAID_STATUSES = ['paid', 'closed', 'refunded'];

 
export default function Register() {
  const restaurant = useAuthStore((state) => state.restaurant);
  const logout = useAuthStore((state) => state.logout);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('open');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showNewOrder, setShowNewOrder] = useState(false);

  function handleOrderPaid(updatedOrder) {
    setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
    setSelectedOrder(updatedOrder);
  }

  function handleOrderCreated(newOrder) {
    setOrders((prev) => [newOrder, ...prev]);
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
  }, []);

  const openOrders = orders.filter((o) => OPEN_STATUSES.includes(o.status));
  const voidOrders = orders.filter((o) => o.status === 'voided');
  const paidOrders = orders.filter((o) => PAID_STATUSES.includes(o.status));

  const tabs = {
    open: openOrders,
    void: voidOrders,
    paid: paidOrders,
  };

  const visibleOrders = tabs[activeTab];

  return (
    <div style={{ padding: 24 }}>
      <h1>Register</h1>
      <p>Signed in as: {restaurant?.name}</p>
      <button onClick={logout}>Sign Out</button>
      <button onClick={() => setShowNewOrder(true)} style={{ marginLeft: 8 }}>+ New Order</button>

      <div style={{ marginTop: 24, display: 'flex', gap: 8 }}>
        <button
          onClick={() => setActiveTab('open')}
          style={{ fontWeight: activeTab === 'open' ? 'bold' : 'normal' }}
        >
          Open ({openOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('void')}
          style={{ fontWeight: activeTab === 'void' ? 'bold' : 'normal' }}
        >
          Void ({voidOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('paid')}
          style={{ fontWeight: activeTab === 'paid' ? 'bold' : 'normal' }}
        >
          Paid ({paidOrders.length})
        </button>
      </div>

      <Link to="/menu">Menu</Link>
      <Link to="/settings" style={{ marginLeft: 8 }}>Settings</Link>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!loading && !error && visibleOrders.length === 0 && <p>No orders here.</p>}

      <ul>
        {visibleOrders.map((order) => (
          <li key={order.id} onClick={() => setSelectedOrder(order)} style={{ cursor: 'pointer' }}>
            Order #{order.orderNumber} — {order.orderType} — {order.status} — ${order.total}
          </li>
        ))}
      </ul>
      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onPaid={handleOrderPaid}
        />

        {showNewOrder && (
            <NewOrderModal
                onClose={() => setShowNewOrder(false)}
                onCreated={handleOrderCreated}
            />
            )}
    </div>
  );
}