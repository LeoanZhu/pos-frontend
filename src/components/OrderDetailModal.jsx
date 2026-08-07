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
      const response = await api.patch(`/orders/${order.id}/discount`, {
        discountType,
        discountValue: Number(discountValue),
      });
      onPaid(response.data.order);
      setApplyingDiscount(false);
    } catch (err) {
      setPayError(err.response?.data?.error || 'Failed to apply discount');
    }
  }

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
        <button
          onClick={onClose}
          style={{ position: 'absolute', top: 12, right: 12 }}
        >
          ×
        </button>

        <h2>Order #{order.orderNumber}</h2>
        <p>
          {order.orderType === 'dineIn'
            ? `Table ${order.tableNumber}`
            : `Pickup: ${order.customerName || '(no name)'}`}
        </p>
        <p>Status: {order.status}</p>

        <ul style={{ marginTop: 16 }}>
          {order.items.map((item) => (
            <li key={item.id}>
              {item.quantity}× {item.nameSnapshot} — ${item.priceSnapshot}
              <button onClick={() => handleRemoveItem(item.id)} style={{ marginLeft: 8 }}>Remove</button>
            </li>
          ))}
        </ul>

        <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
          <select value={selectedMenuItemId} onChange={(e) => setSelectedMenuItemId(e.target.value)}>
            <option value="">Select item...</option>
            {menuItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — ${item.price}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            value={addQuantity}
            onChange={(e) => setAddQuantity(e.target.value)}
            style={{ width: 50 }}
          />
          <button onClick={handleAddItem}>Add</button>
        </div>
        {addError && <p style={{ color: 'red' }}>{addError}</p>}

        <hr />
        <p>Subtotal: ${order.subtotal}</p>
        {Number(order.discountAmount) > 0 && (
          <p>Discount: -${order.discountAmount}</p>
        )}
        {!applyingDiscount ? (
          <button onClick={() => setApplyingDiscount(true)} style={{ fontSize: 11 }}>Edit discount</button>
        ) : (
          <div style={{ marginTop: 4 }}>
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
              <option value="percent">%</option>
              <option value="amount">$</option>
            </select>
            <input
              type="number"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              style={{ width: 60, marginLeft: 4 }}
            />
            <button onClick={handleApplyDiscount} style={{ marginLeft: 4 }}>Apply</button>
          </div>
        )}
        <p>Tax: ${order.taxAmount}</p>
        <p><strong>Total: ${order.total}</strong></p>

        <hr />
        {order.status === 'open' && (
          <button onClick={handleSendToKitchen}>Send to Kitchen</button>
        )}

        {(order.status === 'open' || order.status === 'sentToKitchen') && (
          <button onClick={handleCancelOrder} style={{ marginLeft: 8 }}>Cancel Order</button>
        )}

        {order.status === 'sentToKitchen' && (
          <>
            {!payingCash && !payingCard && (
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button onClick={() => setPayingCash(true)}>Pay Cash</button>
                <button onClick={() => setPayingCard(true)}>Pay Card</button>
              </div>
            )}

            {payingCash && (
              <div>
                <label>Amount received</label><br />
                <input
                  type="number"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                />
                <button onClick={handleCashPay} style={{ marginTop: 8 }}>Confirm Payment</button>
              </div>
            )}

            {payingCard && (
              <div>
                <p>Charging test card (pm_card_visa)</p>
                <button onClick={handleCardPay}>Confirm Card Payment</button>
              </div>
            )}

            {payError && <p style={{ color: 'red' }}>{payError}</p>}
          </>
        )}

        <div style={{ marginTop: 12 }}>
          <label style={{ fontSize: 12, color: '#888' }}>Internal notes (staff only, never printed)</label>
          <textarea
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            style={{ width: '100%', height: 50, marginTop: 4 }}
          />
          <button onClick={handleSaveNotes} style={{ marginTop: 4 }}>Save Notes</button>
          {notesSaved && <span style={{ marginLeft: 8, color: 'green', fontSize: 12 }}>Saved</span>}
        </div>

        <button onClick={() => setPrintMode('kitchen')} style={{ marginTop: 12 }}>
          Print Kitchen Ticket
        </button>

        {printMode === 'kitchen' && (
          <PrintPortal>
            <KitchenTicket order={order} restaurantName={restaurant?.name} />
          </PrintPortal>
        )}

        <button onClick={() => setPrintMode('receipt')} style={{ marginTop: 12, marginLeft: 8 }}>
          Print Receipt
        </button>

        {printMode === 'receipt' && (
          <PrintPortal>
            <CustomerReceipt order={order} restaurantName={restaurant?.name} />
          </PrintPortal>
        )}
      </div>
    </div>
  );
}