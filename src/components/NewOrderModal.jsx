import { useState } from 'react';
import api from '../api/client';

const ALPHA_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

const NUMERIC_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

export default function NewOrderModal({ onClose, onCreated }) {
  const [orderType, setOrderType] = useState('pickup');
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [activeField, setActiveField] = useState('name');
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  async function checkHistory(phone) {
    if (!phone) {
      setHistory([]);
      return;
    }
    setHistoryLoading(true);
    try {
      const response = await api.get(`/orders/by-phone/${phone}`);
      setHistory(response.data.orders);
    } catch (err) {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  function handleKeyPress(key) {
    if (activeField === 'name') {
      setCustomerName((prev) => prev + key);
    } else {
      const next = customerPhone + key;
      setCustomerPhone(next);
      if (next.length === 10) checkHistory(next);
    }
  }

  function handleSpace() {
    if (activeField === 'name') setCustomerName((prev) => prev + ' ');
  }

  function handleBackspace() {
    if (activeField === 'name') {
      setCustomerName((prev) => prev.slice(0, -1));
    } else {
      setCustomerPhone((prev) => {
        const next = prev.slice(0, -1);
        if (next.length !== 10) setHistory([]);
        return next;
      });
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
    <div className="modal-overlay">
      <div className="modal-card" style={{ width: 640, maxWidth: '95vw' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16 }}>×</button>

        <h2>New Order</h2>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            className={orderType === 'pickup' ? 'primary' : ''}
            onClick={() => setOrderType('pickup')}
            style={{ flex: 1 }}
          >
            Pickup
          </button>
          <button
            className={orderType === 'delivery' ? 'primary' : ''}
            onClick={() => setOrderType('delivery')}
            style={{ flex: 1 }}
          >
            Delivery
          </button>
        </div>

        <div className="field-group">
          <label>Customer name</label>
          <input
            type="text"
            value={customerName}
            onFocus={() => setActiveField('name')}
            onChange={(e) => setCustomerName(e.target.value)}
            style={{ borderColor: activeField === 'name' ? 'var(--color-primary)' : undefined }}
          />
        </div>

        <div className="field-group">
          <label>Phone</label>
          <input
            type="text"
            value={customerPhone}
            onFocus={() => setActiveField('phone')}
            onChange={(e) => {
              setCustomerPhone(e.target.value);
              if (e.target.value.length === 10) checkHistory(e.target.value);
            }}
            style={{ borderColor: activeField === 'phone' ? 'var(--color-primary)' : undefined }}
          />
        </div>

        {historyLoading && <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Checking order history...</p>}

        {!historyLoading && history.length > 0 && (
          <div className="card" style={{ padding: 10, marginBottom: 12, fontSize: 12 }}>
            <strong>Order history ({history.length}):</strong>
            <ul style={{ margin: '4px 0 0', paddingLeft: 16 }}>
              {history.slice(0, 5).map((o) => (
                <li key={o.id}>
                  #{o.orderNumber} — {o.orderType} — {o.status} — ${Number(o.total).toFixed(2)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* On-screen keypad */}
        <div style={{ marginTop: 8 }}>
          {activeField === 'name' ? (
            <div>
              {ALPHA_ROWS.map((row, i) => (
                <div key={i} style={{ display: 'flex', gap: 4, marginBottom: 4, justifyContent: 'center' }}>
                  {row.map((key) => (
                    <button key={key} onClick={() => handleKeyPress(key)} style={{ flex: 1, padding: '10px 0', fontSize: 13 }}>
                      {key}
                    </button>
                  ))}
                </div>
              ))}
              <div style={{ display: 'flex', gap: 4 }}>
                <button onClick={handleSpace} style={{ flex: 3, padding: '10px 0' }}>Space</button>
                <button onClick={handleBackspace} style={{ flex: 1, padding: '10px 0' }}>⌫</button>
              </div>
            </div>
          ) : (
            <div>
              <div className="keypad-grid">
                {NUMERIC_KEYS.map((key) => (
                  <button key={key} onClick={() => handleKeyPress(key)} style={{ fontSize: 18, padding: '14px 0' }}>
                    {key}
                  </button>
                ))}
                <button onClick={handleBackspace} style={{ fontSize: 18, padding: '14px 0' }}>⌫</button>
              </div>
            </div>
          )}
        </div>

        {error && <div className="banner error" style={{ marginTop: 12 }}>{error}</div>}

        <button className="primary" onClick={handleCreate} style={{ marginTop: 16, width: '100%', padding: 12, fontSize: 16 }}>
          Create Order
        </button>
      </div>
    </div>
  );
}