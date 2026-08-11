import { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import { v4 as uuidv4 } from 'uuid';
import { useAuthStore } from '../store/authStore';
import PrintPortal from './PrintPortal';
import KitchenTicket from './KitchenTicket';
import CustomerReceipt from './CustomerReceipt';

export default function OrderPanel({ order, onPaid, onClose }) {
  const [payingCash, setPayingCash] = useState(false);
  const [amountReceived, setAmountReceived] = useState('');
  const [payError, setPayError] = useState('');
  const [payingCard, setPayingCard] = useState(false);
  const [cardKey, setCardKey] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [customerData, setCustomerData] = useState(null);
  const [printMode, setPrintMode] = useState(null);
  const restaurant = useAuthStore((state) => state.restaurant);
  const [menuItems, setMenuItems] = useState([]);
  const [addError, setAddError] = useState('');
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [discountModalType, setDiscountModalType] = useState('percent');
  const [discountModalValue, setDiscountModalValue] = useState('');
  const [applyingTip, setApplyingTip] = useState(false);
  const [tipValue, setTipValue] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const itemsBoxRef = useRef(null);
  const [changeResult, setChangeResult] = useState(null);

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
    if (itemsBoxRef.current) {
        itemsBoxRef.current.scrollTop = itemsBoxRef.current.scrollHeight;
    }
    }, [order?.items?.length]);

  useEffect(() => {
    setPayingCash(false);
    setPayingCard(false);
    setShowPaymentModal(false);
    setShowCancelConfirm(false);
    setShowCustomerModal(false);
    setShowDiscountModal(false);
    setApplyingTip(false);
    setPayError('');
    setAddError('');

    if (order?.customerPhone) {
      setCustomerData(null);
      setInternalNotes('');
      api.get(`/customers/by-phone/${encodeURIComponent(order.customerPhone)}`)
        .then((response) => {
          setCustomerData(response.data);
          setInternalNotes(response.data.customer?.notes || '');
        })
        .catch((err) => console.error('Failed to load customer', err));
    } else {
      setCustomerData(null);
      setInternalNotes(order?.internalNotes || '');
    }
  }, [order?.id]);

  if (!order) return null;

    async function handleSendToKitchen() {
    try {
        const response = await api.patch(`/orders/${order.id}/status`, { status: 'sentToKitchen' });
        if (response.data.queued) {
        setPayError('Offline — this will send once connection returns');
        return;
        }
        onPaid(response.data.order);
        onClose();
    } catch (err) {
        setPayError(err.response?.data?.error || 'Failed to send order to kitchen');
    }
    }

    async function saveNotes() {
    if (order.customerPhone) {
        const response = await api.patch(`/customers/by-phone/${encodeURIComponent(order.customerPhone)}/notes`, {
        notes: internalNotes,
        name: order.customerName,
        });
        if (!response.data.queued) {
        setCustomerData((prev) => (prev ? { ...prev, customer: response.data.customer } : prev));
        }
    } else {
        const response = await api.patch(`/orders/${order.id}/internal-notes`, { internalNotes });
        if (!response.data.queued) {
        onPaid(response.data.order);
        }
    }
    }

  async function handleSaveNotes() {
    try {
      await saveNotes();
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 1500);
    } catch (err) {
      console.error('Failed to save notes', err);
    }
  }

  async function handleSaveAndClose() {
    try {
      await saveNotes();
    } catch (err) {
      console.error('Failed to save notes', err);
    }
    onClose();
  }

  async function handleTileClick(menuItemId) {
    setAddError('');
    try {
      const response = await api.post(`/orders/${order.id}/items`, { menuItemId, quantity: 1 });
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
        if (response.data.queued) {
        setAddError('Offline — item will be removed once connection returns');
        return;
        }
        onPaid(response.data.order);
    } catch (err) {
        setAddError(err.response?.data?.error || 'Failed to remove item');
    }
}

    async function handleConfirmCancel() {
    try {
        const response = await api.patch(`/orders/${order.id}/cancel`);
        if (response.data.queued) {
        setPayError('Offline — cancellation will apply once connection returns');
        setShowCancelConfirm(false);
        return;
        }
        onPaid(response.data.order);
        setShowCancelConfirm(false);
        onClose();
    } catch (err) {
        setPayError(err.response?.data?.error || 'Failed to cancel order');
        setShowCancelConfirm(false);
    }
    }

  function openDiscountModal() {
    setDiscountModalType(order.discountType || 'percent');
    setDiscountModalValue(order.discountValue ? String(order.discountValue) : '');
    setShowDiscountModal(true);
  }

  function handleKeypadPress(key) {
    setDiscountModalValue((prev) => {
      if (key === '.' && prev.includes('.')) return prev;
      if (prev.length >= 7) return prev;
      return prev + key;
    });
  }

  function handleKeypadBackspace() {
    setDiscountModalValue((prev) => prev.slice(0, -1));
  }

  async function handleDiscountModalApply() {
    try {
      const response = await api.patch(
        `/orders/${order.id}/discount`,
        { discountType: discountModalType, discountValue: Number(discountModalValue || 0) },
        { headers: { 'X-Baseline-Updated-At': order.updatedAt } }
      );
      if (response.data.queued) {
        setPayError('Offline — discount will be applied once connection returns');
        setShowDiscountModal(false);
        return;
      }
      onPaid(response.data.order);
      setShowDiscountModal(false);
    } catch (err) {
      setPayError(err.response?.data?.error || 'Failed to apply discount');
      setShowDiscountModal(false);
    }
  }

    async function handleApplyTip() {
      try {
        const clientSentAt = Date.now();
        const response = await api.patch(`/orders/${order.id}/tip`, { tipAmount: Number(tipValue), clientSentAt });
        if (response.data.queued) {
        setPayError('Offline — tip will apply once connection returns');
        return;
        }
        onPaid(response.data.order);
        setApplyingTip(false);
    } catch (err) {
        setPayError(err.response?.data?.error || 'Failed to apply tip');
    }
    }

    async function handleCashPay() {
    setPayError('');
    try {
        const response = await api.post(`/payments/${order.id}/cash`, { amountReceived: Number(amountReceived) });
        if (response.data.queued) {
        setPayError('Payments require an internet connection. Please try again once reconnected.');
        return;
        }
        onPaid(response.data.order);
        setShowPaymentModal(false);
        setPayingCash(false);
        setAmountReceived('');
        onClose();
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
        if (response.data.queued) {
        setPayError('Payments require an internet connection. Please try again once reconnected.');
        return;
        }
        onPaid(response.data.order);
        setShowPaymentModal(false);
        setPayingCard(false);
        onClose();
    } catch (err) {
        setPayError(err.response?.data?.error || 'Payment failed');
    }
    }

  function closePaymentModal() {
  setShowPaymentModal(false);
  setPayingCash(false);
  setPayingCard(false);
  setPayError('');
  setChangeResult(null);
  setAmountReceived('');
  onClose();
}

  const categories = ['All', ...new Set(menuItems.map((m) => m.category).filter(Boolean))];
  const filteredMenuItems = activeCategory === 'All'
    ? menuItems
    : menuItems.filter((m) => (m.category || 'Other') === activeCategory);

  return (
    <div className="order-modal-overlay">
      <div className="order-modal-content">
        <button className="order-modal-close" onClick={onClose}>×</button>

        <div className="order-split">
          {/* LEFT: the "tab" */}
          <div className="order-tab">
            <div>
              <h2 style={{ marginBottom: 4 }}>Order #{order.orderNumber}</h2>
              {order.customerName && <p style={{ margin: 0, fontWeight: 600 }}>{order.customerName}</p>}
              {order.customerPhone && (
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: 13 }}>{order.customerPhone}</p>
              )}
              <p style={{ color: 'var(--color-text-muted)', margin: '4px 0 0' }}>
                {order.orderType === 'dineIn'
                  ? `Table ${order.tableNumber}`
                  : (order.orderType === 'delivery' ? 'Delivery' : 'Pickup')}
                {' · '}
                <span className={`badge status-${order.status === 'voided' ? 'voided' : order.status === 'paid' ? 'paid' : 'open'}`}>
                  {order.status}
                </span>
              </p>
            </div>

            <div className="order-items-box" ref={itemsBoxRef}>
              {order.items.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--color-border)' }}>
                  <span>{item.quantity}× {item.nameSnapshot}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>${Number(item.priceSnapshot).toFixed(2)}</span>
                    <button onClick={() => handleRemoveItem(item.id)} style={{ padding: '4px 8px', fontSize: 12 }}>Remove</button>
                  </div>
                </div>
              ))}
              {order.items.length === 0 && (
                <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>No items yet.</p>
              )}
            </div>

            <div className="card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span><span>${Number(order.subtotal).toFixed(2)}</span>
              </div>
              {Number(order.discountAmount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-danger)' }}>
                  <span>Discount</span><span>-${Number(order.discountAmount).toFixed(2)}</span>
                </div>
              )}
              <button onClick={openDiscountModal} style={{ fontSize: 12, padding: '4px 8px', marginTop: 4 }}>Edit discount</button>

              {Number(order.tipAmount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span>Tip</span><span>${Number(order.tipAmount).toFixed(2)}</span>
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
                <span>Tax</span><span>${Number(order.taxAmount).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 17, marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--color-border)' }}>
                <span>Total</span><span>${Number(order.total).toFixed(2)}</span>
              </div>
            </div>

            {payError && <div className="banner error">{payError}</div>}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {order.status === 'open' && (
                <button className="primary" onClick={handleSendToKitchen} style={{ flex: 1 }}>Send to Kitchen</button>
              )}
              {order.status === 'open' && (
                <button onClick={handleSaveAndClose} style={{ flex: 1 }}>Save</button>
              )}
              {(order.status === 'open' || order.status === 'sentToKitchen') && (
                <button className="danger" onClick={() => setShowCancelConfirm(true)} style={{ flex: 1 }}>Cancel Order</button>
              )}
            </div>

            <div className="field-group">
              <label>{order.customerPhone ? 'Customer notes (saved to this phone number)' : 'Internal notes (staff only, never printed)'}</label>
              <textarea value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} style={{ width: '100%', height: 50 }} />
              <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center' }}>
                <button onClick={handleSaveNotes}>Save Notes</button>
                {order.customerPhone && (
                  <button onClick={() => setShowCustomerModal(true)}>Customer Info</button>
                )}
                {notesSaved && <span style={{ color: 'var(--color-success)', fontSize: 12 }}>Saved</span>}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setPrintMode('kitchen')} style={{ flex: 1 }}>Print Kitchen Ticket</button>
              <button onClick={() => setPrintMode('receipt')} style={{ flex: 1 }}>Print Receipt</button>
            </div>

            {(order.status === 'open' || order.status === 'sentToKitchen') && (
            <button className="primary" onClick={() => setShowPaymentModal(true)} style={{ marginTop: 'auto', fontSize: 16, padding: '12px' }}>
                Pay ${Number(order.total).toFixed(2)}
            </button>
            )}
          </div>

          {/* RIGHT: menu grid */}
          <div className="order-menu-panel">
            <div className="menu-tabs">
              {categories.map((cat) => (
                <button key={cat} className={activeCategory === cat ? 'active' : ''} onClick={() => setActiveCategory(cat)}>
                  {cat}
                </button>
              ))}
            </div>

            <div className="menu-grid">
              {filteredMenuItems.map((item) => (
                <div key={item.id} className="menu-tile" onClick={() => handleTileClick(item.id)}>
                  <span>{item.name}</span>
                  <span className="tile-price">${Number(item.price).toFixed(2)}</span>
                </div>
              ))}
            </div>

            {addError && <p style={{ color: 'var(--color-danger)', fontSize: 13, marginTop: 6 }}>{addError}</p>}
          </div>
        </div>
      </div>

      {/* CANCEL CONFIRMATION */}
      {showCancelConfirm && (
        <div className="modal-overlay" style={{ zIndex: 70 }}>
          <div className="modal-card" style={{ maxWidth: 340 }}>
            <h2>Cancel this order?</h2>
            <p style={{ color: 'var(--color-text-muted)' }}>This can't be undone.</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="danger" onClick={handleConfirmCancel} style={{ flex: 1 }}>Yes, cancel</button>
              <button onClick={() => setShowCancelConfirm(false)} style={{ flex: 1 }}>No, go back</button>
            </div>
          </div>
        </div>
      )}

      {/* DISCOUNT MODAL */}
      {showDiscountModal && (
        <div className="modal-overlay" style={{ zIndex: 70 }}>
          <div className="modal-card" style={{ maxWidth: 340 }}>
            <h2>Edit Discount</h2>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button className={discountModalType === 'percent' ? 'primary' : ''} onClick={() => setDiscountModalType('percent')} style={{ flex: 1 }}>%</button>
              <button className={discountModalType === 'amount' ? 'primary' : ''} onClick={() => setDiscountModalType('amount')} style={{ flex: 1 }}>$</button>
            </div>
            <div style={{ textAlign: 'center', fontSize: 32, fontWeight: 700, padding: '12px 0', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', marginBottom: 12 }}>
              {discountModalType === 'amount' ? '$' : ''}{discountModalValue || '0'}{discountModalType === 'percent' ? '%' : ''}
            </div>
            <div className="keypad-grid">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((key) => (
                <button key={key} onClick={() => (key === '⌫' ? handleKeypadBackspace() : handleKeypadPress(key))}>
                  {key}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button onClick={() => setShowDiscountModal(false)} style={{ flex: 1 }}>Cancel</button>
              <button className="primary" onClick={handleDiscountModalApply} style={{ flex: 1 }}>Add</button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER INFO MODAL */}
      {showCustomerModal && (
        <div className="modal-overlay" style={{ zIndex: 70 }}>
          <div className="modal-card" style={{ maxWidth: 480 }}>
            <button onClick={() => setShowCustomerModal(false)} style={{ position: 'absolute', top: 16, right: 16, padding: '4px 10px' }}>×</button>
            <h2>Customer Info</h2>
            {!customerData ? (
              <p style={{ color: 'var(--color-text-muted)' }}>Loading...</p>
            ) : (
              <>
                <p style={{ margin: '4px 0' }}><strong>{customerData.customer?.name || order.customerName || 'Unknown'}</strong></p>
                <p style={{ margin: '4px 0', color: 'var(--color-text-muted)' }}>{order.customerPhone}</p>

                <div className="card" style={{ padding: 12, margin: '12px 0' }}>
                  <span className="stat-label">Total Spent</span>
                  <div className="stat-value">${customerData.totalSpent.toFixed(2)}</div>
                </div>

                <h3>Order History</h3>
                <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {customerData.orders.map((o) => (
                    <div key={o.id} className="card" style={{ padding: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                        <span>Order #{o.orderNumber}</span>
                        <span>${Number(o.total).toFixed(2)}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 6 }}>
                        {new Date(o.createdAt).toLocaleDateString()} · {o.payments?.[0]?.method || o.status}
                      </div>
                      {o.items.map((item) => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                          <span>{item.quantity}× {item.nameSnapshot}</span>
                          <span>${Number(item.priceSnapshot).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                  {customerData.orders.length === 0 && (
                    <p style={{ color: 'var(--color-text-muted)' }}>No past orders.</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* PAYMENT MODAL */}
      {showPaymentModal && (
        <div className="modal-overlay" style={{ zIndex: 70 }}>
          <div className="modal-card" style={{ maxWidth: 380 }}>
            <button onClick={closePaymentModal} style={{ position: 'absolute', top: 16, right: 16, padding: '4px 10px' }}>×</button>
            <h2>Pay ${Number(order.total).toFixed(2)}</h2>

            {!payingCash && !payingCard && (
              <div className="payment-method-grid">
                <div className="payment-method-option" onClick={() => setPayingCash(true)}>
                  <span className="payment-icon">💵</span>
                  <span>Cash</span>
                </div>
                <div className="payment-method-option" onClick={() => setPayingCard(true)}>
                  <span className="payment-icon">💳</span>
                  <span>Card</span>
                </div>
              </div>
            )}

{payingCash && !changeResult && (
  <div>
    <button
      onClick={() => { setPayingCash(false); setAmountReceived(''); setPayError(''); }}
      style={{ fontSize: 12, padding: '2px 0', marginBottom: 8, background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer' }}
    >
      ← Back
    </button>
    <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>Amount due: ${Number(order.total).toFixed(2)}</p>
    <div style={{ textAlign: 'center', fontSize: 32, fontWeight: 700, padding: '12px 0', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', marginBottom: 12 }}>
      ${amountReceived || '0'}
    </div>
    <div className="keypad-grid">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((key) => (
        <button
          key={key}
          onClick={() => {
            if (key === '⌫') {
              setAmountReceived((prev) => prev.slice(0, -1));
            } else if (key === '.' && amountReceived.includes('.')) {
              return;
            } else {
              setAmountReceived((prev) => prev + key);
            }
          }}
        >
          {key}
        </button>
      ))}
    </div>
    <button className="primary" onClick={handleCashPay} style={{ width: '100%', marginTop: 12 }}>Confirm Payment</button>
  </div>
)}

            {payingCash && changeResult && (
            <div style={{ textAlign: 'center' }}>
                <p style={{ color: 'var(--color-text-muted)', margin: '4px 0' }}>Amount Received</p>
                <p style={{ fontSize: 20, fontWeight: 700, margin: '0 0 12px' }}>${changeResult.received.toFixed(2)}</p>

                <p style={{ color: 'var(--color-text-muted)', margin: '4px 0' }}>Total Due</p>
                <p style={{ fontSize: 20, fontWeight: 700, margin: '0 0 12px' }}>${changeResult.total.toFixed(2)}</p>

                <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 12, marginTop: 12 }}>
                <p style={{ color: 'var(--color-text-muted)', margin: '4px 0' }}>Change Due</p>
                <p style={{ fontSize: 32, fontWeight: 700, color: 'var(--color-success)', margin: 0 }}>${changeResult.change.toFixed(2)}</p>
                </div>

                <button className="primary" onClick={closePaymentModal} style={{ width: '100%', marginTop: 20 }}>Done</button>
            </div>
            )}

            {payingCard && (
              <div>
                <button
                  onClick={() => { setPayingCard(false); setPayError(''); }}
                  style={{ fontSize: 12, padding: '2px 0', marginBottom: 8, background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer' }}
                >
                  ← Back
                </button>
                <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Charging test card (pm_card_visa)</p>
                <button className="primary" onClick={handleCardPay}>Confirm Card Payment</button>
              </div>
            )}

            {payError && <div className="banner error" style={{ marginTop: 12 }}>{payError}</div>}
          </div>
        </div>
      )}

      {printMode === 'kitchen' && (
        <PrintPortal><KitchenTicket order={order} restaurantName={restaurant?.name} /></PrintPortal>
      )}
      {printMode === 'receipt' && (
        <PrintPortal><CustomerReceipt order={order} restaurantName={restaurant?.name} /></PrintPortal>
      )}
    </div>
  );
}