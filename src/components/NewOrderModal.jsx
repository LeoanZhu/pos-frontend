import { useState } from 'react';
import api from '../api/client';

export default function NewOrderModal({ onClose, onCreated }) {
  const [orderType, setOrderType] = useState('pickup');
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  async function handlePhoneBlur() {
    if (!customerPhone) {
      setHistory([]);
      return;
    }
    setHistoryLoading(true);
    try {
      const response = await api.get(`/orders/by-phone/${customerPhone}`);
      setHistory(response.data.orders);
    } catch (err) {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleCreate() {
    setError('');
    try {
      const response = await api.post('/orders', {
        orderType,
        tableNumber: orderType === 'dineIn' ? Number(tableNumber) : undefined,
        customerName: orderType === 'pickup' || orderType === 'delivery' ? customerName : undefined,
        customerPhone: orderType === 'pickup' || orderType === 'delivery' ? customerPhone : undefined,
      });
      onCreated(response.data.order);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create order');
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div style={{ background: 'white', padding: 24, width: 320, borderRadius: 8, position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 12, right: 12 }}>×</button>

        <h2>New Order</h2>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            onClick={() => setOrderType('pickup')}
            style={{ fontWeight: orderType === 'pickup' ? 'bold' : 'normal' }}
          >
            Pickup
          </button>
          <button
            onClick={() => setOrderType('delivery')}
            style={{ fontWeight: orderType === 'delivery' ? 'bold' : 'normal' }}
          >
            Delivery
          </button>
        </div>

        <div>
          <label>Customer name</label><br />
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <label style={{ marginTop: 8, display: 'block' }}>Phone</label>
          <input
            type="text"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            onBlur={handlePhoneBlur}
          />
        </div>

        {historyLoading && <p style={{ fontSize: 12 }}>Checking order history...</p>}

        {!historyLoading && history.length > 0 && (
          <div style={{ marginTop: 12, fontSize: 12, background: '#f4f4f4', padding: 8, borderRadius: 4 }}>
            <strong>Order history ({history.length}):</strong>
            <ul style={{ margin: '4px 0 0', paddingLeft: 16 }}>
              {history.slice(0, 5).map((o) => (
                <li key={o.id}>
                  #{o.orderNumber} — {o.orderType} — {o.status} — ${o.total}
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && <p style={{ color: 'red' }}>{error}</p>}

        <button onClick={handleCreate} style={{ marginTop: 16 }}>Create Order</button>
      </div>
    </div>
  );
}