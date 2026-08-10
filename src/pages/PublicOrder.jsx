import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import publicApi from '../api/publicClient';

export default function PublicOrder() {
  const { slug } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  useEffect(() => {
    async function fetchMenu() {
      try {
        const response = await publicApi.get(`/order/${slug}/menu`);
        setRestaurant(response.data.restaurant);
        setMenuItems(response.data.menuItems);
      } catch (err) {
        if (err.response?.status === 429) {
          setError('Too many requests right now — please wait a few minutes and refresh.');
        } else if (err.response?.status === 404) {
          setError('Restaurant not found');
        } else {
          setError('Something went wrong loading the menu. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    }
    fetchMenu();
  }, [slug]);

  function addOne(menuItemId) {
    setCart((prev) => ({ ...prev, [menuItemId]: (prev[menuItemId] || 0) + 1 }));
  }

  function removeOne(menuItemId) {
    setCart((prev) => {
      const next = { ...prev, [menuItemId]: Math.max(0, (prev[menuItemId] || 0) - 1) };
      if (next[menuItemId] === 0) delete next[menuItemId];
      return next;
    });
  }

  const categories = ['All', ...new Set(menuItems.map((m) => m.category).filter(Boolean))];
  const [activeCategory, setActiveCategory] = useState('All');
  const filteredItems = activeCategory === 'All'
    ? menuItems
    : menuItems.filter((m) => (m.category || 'Other') === activeCategory);

  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([menuItemId, quantity]) => {
      const menuItem = menuItems.find((m) => m.id === menuItemId);
      return { menuItemId, quantity, menuItem };
    });

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce(
    (sum, item) => sum + Number(item.menuItem.price) * item.quantity,
    0
  );

  async function handleCheckout() {
    setError('');
    if (cartItems.length === 0) {
      setError('Your cart is empty');
      return;
    }
    if (!customerName) {
      setError('Please enter your name');
      return;
    }

    setSubmitting(true);
    try {
      const response = await publicApi.post(`/order/${slug}/orders`, {
        customerName,
        customerPhone,
        items: cartItems.map((item) => ({ menuItemId: item.menuItemId, quantity: item.quantity })),
      });
      window.location.href = response.data.checkoutUrl;
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to start checkout');
      setSubmitting(false);
    }
  }

  if (loading) return <div className="public-order-page"><p style={{ padding: 24 }}>Loading menu...</p></div>;
  if (error && !restaurant) return <div className="public-order-page"><p style={{ padding: 24, color: 'var(--color-danger)' }}>{error}</p></div>;

  return (
    <div className="public-order-page">
      <div className="public-order-header">
        <h1>{restaurant.name}</h1>
        <p>Order for pickup</p>
      </div>

      <div className="public-order-tabs">
        {categories.map((cat) => (
          <button key={cat} className={activeCategory === cat ? 'active' : ''} onClick={() => setActiveCategory(cat)}>
            {cat}
          </button>
        ))}
      </div>

      <div className="public-order-grid">
        {filteredItems.map((item) => {
          const qty = cart[item.id] || 0;
          return (
            <div key={item.id} className="public-item-card">
                <div className="public-item-info">
                <span className="public-item-name">{item.name}</span>
                <span className="public-item-price">${Number(item.price).toFixed(2)}</span>
                </div>
              {qty === 0 ? (
                <button className="public-item-add" onClick={() => addOne(item.id)}>+</button>
              ) : (
                <div className="public-item-stepper">
                  <button onClick={() => removeOne(item.id)}>−</button>
                  <span>{qty}</span>
                  <button onClick={() => addOne(item.id)}>+</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {cartCount > 0 && (
        <button className="public-cart-bar" onClick={() => setShowCheckout(true)}>
          <span>{cartCount} item{cartCount > 1 ? 's' : ''} in cart</span>
          <span>${cartTotal.toFixed(2)} · View Cart</span>
        </button>
      )}

      {showCheckout && (
        <div className="modal-overlay">
          <div className="modal-card" style={{ maxWidth: 420 }}>
            <button onClick={() => setShowCheckout(false)} style={{ position: 'absolute', top: 16, right: 16 }}>×</button>
            <h2>Your Order</h2>

            {cartItems.map((item) => (
              <div key={item.menuItemId} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--color-border)' }}>
                <span>{item.quantity}× {item.menuItem.name}</span>
                <span>${(Number(item.menuItem.price) * item.quantity).toFixed(2)}</span>
              </div>
            ))}

            <p style={{ fontWeight: 700, marginTop: 12 }}>
              Total: ${cartTotal.toFixed(2)} <span style={{ fontWeight: 400, fontSize: 13, color: 'var(--color-text-muted)' }}>(+ tax and $1 convenience fee)</span>
            </p>

            <div className="field-group">
              <label>Your name</label>
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div className="field-group">
              <label>Phone (optional)</label>
              <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
            </div>

            {error && <div className="banner error">{error}</div>}

            <button className="primary" onClick={handleCheckout} disabled={submitting} style={{ width: '100%', padding: 12, fontSize: 16 }}>
              {submitting ? 'Starting checkout...' : 'Checkout'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}