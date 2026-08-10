import { useState, useEffect } from 'react';
import api from '../api/client';
import { v4 as uuidv4 } from 'uuid';
import { useAuthStore } from '../store/authStore';
import PrintPortal from './PrintPortal';
import KitchenTicket from './KitchenTicket';
import CustomerReceipt from './CustomerReceipt';

export default function OrderDetailModal({ order, onClose, onPaid }) {
  const [payingCash, setPayingCash] = useState(false);
  const [amountReceived, setAmountReceived] = useState('');
  const [payError, setPayError] = useState('');
  const [payingCard, setPayingCard] = useState(false);
  const [cardKey, setCardKey] = useState(null);
  const [printMode, setPrintMode] = useState(null);
  const restaurant = useAuthStore((state) => state.restaurant);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedMenuItemId, setSelectedMenuItemId] = useState('');
  const [addQuantity, setAddQuantity] = useState(1);
  const [addError, setAddError] = useState('');
  const [applyingDiscount, setApplyingDiscount] = useState(false);
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [applyingTip, setApplyingTip] = useState(false);
  const [tipValue, setTipValue] = useState('');
  const [internalNotes, setInternalNotes] = useState(order?.internalNotes || '');
  const [notesSaved, setNotesSaved] = useState(false);

  useEffect(() => {
    if (printMode) {
      window.print();
      setPrintMode(null);
    }
  }, [printMode]);

  useEffect(() => {
    async function fetchMenuItems() {
      try {
        const response = await api.get('/menu-items');
        setMenuItems(response.data.menuItems);
      } catch (err) {
        console.error('Failed to load menu items', err);
      }
    }
    fetchMenuItems();
  }, []);

  useEffect(() => {
    setInternalNotes(order?.internalNotes || '');
  }, [order?.id]);

  async function handleSendToKitchen() {
    try {
      const response = await api.patch(`/orders/${order.id}/status`, {
        status: 'sentToKitchen',
      });
      onPaid(response.data.order);
    } catch (err) {
      setPayError(err.response?.data?.error || 'Failed to send order to kitchen');
    }
  }

  async function handleSaveNotes() {
    try {
      const response = await api.patch(`/orders/${order.id}/internal-notes`, { internalNotes });
      onPaid(response.data.order);
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 1500);
    } catch (err) {
      console.error('Failed to save notes', err);
    }
  }

  async function handleAddItem() {
    setAddError('');
    if (!selectedMenuItemId) {
      setAddError('Please select an item');
      return;
    }

    try {
      const response = await api.post(`/orders/${order.id}/items`, {
        menuItemId: selectedMenuItemId,
        quantity: Number(addQuantity),
      });

      if (response.data.queued) {
        setAddError('Offline — item will be added once connection returns');
        return;
      }

      onPaid(response.data.order);
    } catch (err) {
      setAddError(err.response?.data?.error || 'Failed to add item');
    }
  }

  async function handleRemoveItem(itemId) {
    try {
      const response = await api.delete(`/orders/${order.id}/items/${itemId}`);
      onPaid(response.data.order);
    } catch (err) {
      setAddError(err.response?.data?.error || 'Failed to remove item');
    }
  }

  async function handleCancelOrder() {
    try {
      const response = await api.patch(`/orders/${order.id}/cancel`);
      onPaid(response.data.order);
      onClose();
    } catch (err) {
      setPayError(err.response?.data?.error || 'Failed to cancel order');
    }
  }

  async function handleApplyDiscount() {
    try {
      const response = await api.patch(
        `/orders/${order.id}/discount`,
        { discountType, discountValue: Number(discountValue) },
        { headers: { 'X-Baseline-Updated-At': order.updatedAt } }
      );

      if (response.data.queued) {
        setPayError('Offline — discount will be applied once connection returns');
        return;
      }

      onPaid(response.data.order);
      setApplyingDiscount(false);
    } catch (err) {
      setPayError(err.response?.data?.error || 'Failed to apply discount');
    }
  }

  async function handleApplyTip() {
    try {
      const response = await api.patch(`/orders/${order.id}/tip`, {
        tipAmount: Number(tipValue),
      });
      onPaid(response.data.order);
      setApplyingTip(false);
    } catch (err) {
      setPayError(err.response?.data?.error || 'Failed to apply tip');
    }
  }
  async function handleTileClick(menuItemId) {
  setAddError('');
  try {
    const response = await api.post(`/orders/${order.id}/items`, {
      menuItemId,
      quantity: 1,
    });
    if (response.data.queued) {
      setAddError('Offline — item will be added once connection returns');
      return;
    }
    onPaid(response.data.order);
  } catch (err) {
    setAddError(err.response?.data?.error || 'Failed to add item');
  }
}
  const [activeCategory, setActiveCategory] = useState('All');
  if (!order) return null;

  async function handleCashPay() {
    setPayError('');
    try {
      const response = await api.post(`/payments/${order.id}/cash`, {
        amountReceived: Number(amountReceived),
      });
      onPaid(response.data.order);
    } catch (err) {
      setPayError(err.response?.data?.error || 'Payment failed');
    }
  }

  async function handleCardPay() {
    setPayError('');
    const key = cardKey || uuidv4();
    setCardKey(key);

    try {
      const response = await api.post(`/payments/${order.id}/card`, {
        paymentMethodId: 'pm_card_visa',
        idempotencyKey: key,
      });
      onPaid(response.data.order);
    } catch (err) {
      setPayError(err.response?.data?.error || 'Payment failed');
    }
  }
const categories = ['All', ...new Set(menuItems.map((m) => m.category || 'Other'))];
const filteredMenuItems = activeCategory === 'All'
  ? menuItems
  : menuItems.filter((m) => (m.category || 'Other') === activeCategory);

return (
  <div className="modal-overlay">
    <div className="modal-card">
      <button
        onClick={onClose}
        style={{ position: 'absolute', top: 16, right: 16, padding: '4px 10px' }}
      >
        ×
      </button>

      <h2>Order #{order.orderNumber}</h2>
      <p style={{ color: 'var(--color-text-muted)', marginTop: -4 }}>
        {order.orderType === 'dineIn'
          ? `Table ${order.tableNumber}`
          : `${order.orderType === 'delivery' ? 'Delivery' : 'Pickup'}: ${order.customerName || '(no name)'}`}
        {' · '}
        <span className={`badge status-${order.status === 'voided' ? 'voided' : order.status === 'paid' ? 'paid' : 'open'}`}>
          {order.status}
        </span>
      </p>

      <div style={{ marginTop: 16 }}>
        {order.items.map((item) => (
          <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--color-border)' }}>
            <span>{item.quantity}× {item.nameSnapshot}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>${item.priceSnapshot}</span>
              <button onClick={() => handleRemoveItem(item.id)} style={{ padding: '4px 8px', fontSize: 12 }}>Remove</button>
            </div>
          </div>
        ))}
      </div>

      <div className="menu-tabs">
        {categories.map((cat) => (
          <button
            key={cat}
            className={activeCategory === cat ? 'active' : ''}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="menu-grid">
        {filteredMenuItems.map((item) => (
          <div key={item.id} className="menu-tile" onClick={() => handleTileClick(item.id)}>
            <span>{item.name}</span>
            <span className="tile-price">${item.price}</span>
          </div>
        ))}
      </div>

      {addError && <p style={{ color: 'var(--color-danger)', fontSize: 13, marginTop: 6 }}>{addError}</p>}

      <div className="card" style={{ marginTop: 16, padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Subtotal</span><span>${order.subtotal}</span>
        </div>
        {Number(order.discountAmount) > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-danger)' }}>
            <span>Discount</span><span>-${order.discountAmount}</span>
          </div>
        )}
        {!applyingDiscount ? (
          <button onClick={() => setApplyingDiscount(true)} style={{ fontSize: 12, padding: '4px 8px', marginTop: 4 }}>Edit discount</button>
        ) : (
          <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
              <option value="percent">%</option>
              <option value="amount">$</option>
            </select>
            <input type="number" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} style={{ width: 70 }} />
            <button onClick={handleApplyDiscount}>Apply</button>
          </div>
        )}

        {Number(order.tipAmount) > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            <span>Tip</span><span>${order.tipAmount}</span>
          </div>
        )}
        {!applyingTip ? (
          <button onClick={() => setApplyingTip(true)} style={{ fontSize: 12, padding: '4px 8px', marginTop: 4 }}>Add tip</button>
        ) : (
          <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
            <input type="number" value={tipValue} onChange={(e) => setTipValue(e.target.value)} style={{ width: 70 }} placeholder="0.00" />
            <button onClick={handleApplyTip}>Apply</button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
          <span>Tax</span><span>${order.taxAmount}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 17, marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--color-border)' }}>
          <span>Total</span><span>${order.total}</span>
        </div>
      </div>

      {payError && <div className="banner error" style={{ marginTop: 12 }}>{payError}</div>}

      <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        {order.status === 'open' && (
          <button className="primary" onClick={handleSendToKitchen}>Send to Kitchen</button>
        )}
        {(order.status === 'open' || order.status === 'sentToKitchen') && (
          <button className="danger" onClick={handleCancelOrder}>Cancel Order</button>
        )}
      </div>

      {order.status === 'sentToKitchen' && (
        <div style={{ marginTop: 12 }}>
          {!payingCash && !payingCard && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="primary" onClick={() => setPayingCash(true)} style={{ flex: 1 }}>Pay Cash</button>
              <button className="primary" onClick={() => setPayingCard(true)} style={{ flex: 1 }}>Pay Card</button>
            </div>
          )}

          {payingCash && (
            <div>
              <div className="field-group">
                <label>Amount received</label>
                <input type="number" value={amountReceived} onChange={(e) => setAmountReceived(e.target.value)} />
              </div>
              <button className="primary" onClick={handleCashPay}>Confirm Payment</button>
            </div>
          )}

          {payingCard && (
            <div>
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Charging test card (pm_card_visa)</p>
              <button className="primary" onClick={handleCardPay}>Confirm Card Payment</button>
            </div>
          )}
        </div>
      )}

      <div className="field-group" style={{ marginTop: 16 }}>
        <label>Internal notes (staff only, never printed)</label>
        <textarea
          value={internalNotes}
          onChange={(e) => setInternalNotes(e.target.value)}
          style={{ width: '100%', height: 50 }}
        />
        <button onClick={handleSaveNotes} style={{ marginTop: 6 }}>Save Notes</button>
        {notesSaved && <span style={{ marginLeft: 8, color: 'var(--color-success)', fontSize: 12 }}>Saved</span>}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={() => setPrintMode('kitchen')} style={{ flex: 1 }}>Print Kitchen Ticket</button>
        <button onClick={() => setPrintMode('receipt')} style={{ flex: 1 }}>Print Receipt</button>
      </div>

      {printMode === 'kitchen' && (
        <PrintPortal>
          <KitchenTicket order={order} restaurantName={restaurant?.name} />
        </PrintPortal>
      )}
      {printMode === 'receipt' && (
        <PrintPortal>
          <CustomerReceipt order={order} restaurantName={restaurant?.name} />
        </PrintPortal>
      )}
    </div>
  </div>
);
}