import { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import api from '../api/client';

function CategoryPicker({ value, onChange, categories }) {
  const [open, setOpen] = useState(false);

  const filtered = value
    ? categories.filter((c) => c.toLowerCase().includes(value.toLowerCase()))
    : categories;

  return (
    <div style={{ position: 'relative' }}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="e.g. Mains"
      />
      {open && categories.length > 0 && (
        <div className="category-dropdown">
          {(filtered.length > 0 ? filtered : categories).map((cat) => (
            <div
              key={cat}
              className="category-dropdown-item"
              onMouseDown={() => { onChange(cat); setOpen(false); }}
            >
              {cat}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Menu() {
  const restaurant = useAuthStore((state) => state.restaurant);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNameLocalized, setNewNameLocalized] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [addError, setAddError] = useState('');

  const [editingItem, setEditingItem] = useState(null);
  const [editName, setEditName] = useState('');
  const [editNameLocalized, setEditNameLocalized] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAvailable, setEditAvailable] = useState(true);
  const [editError, setEditError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [scanResults, setScanResults] = useState(null);
  const [scanError, setScanError] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [editedResults, setEditedResults] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    async function fetchMenuItems() {
      try {
        const response = await api.get('/menu-items');
        setMenuItems(response.data.menuItems);
      } catch (err) {
        setError('Failed to load menu items');
      } finally {
        setLoading(false);
      }
    }
    fetchMenuItems();
  }, []);

  const categories = ['All', ...new Set(menuItems.map((m) => m.category).filter(Boolean))];
  const filteredItems = activeCategory === 'All'
    ? menuItems
    : menuItems.filter((m) => (m.category || 'Other') === activeCategory);

  async function handleAddMenuItem() {
    setAddError('');
    try {
      const response = await api.post('/menu-items', {
        name: newName,
        nameLocalized: newNameLocalized || undefined,
        price: Number(newPrice),
        category: newCategory || undefined,
      });
      setMenuItems((prev) => [...prev, response.data.menuItem]);
      setNewName('');
      setNewNameLocalized('');
      setNewPrice('');
      setNewCategory('');
      setShowAddForm(false);
    } catch (err) {
      setAddError(err.response?.data?.error || 'Failed to add item');
    }
  }

  function openEditModal(item) {
    setEditingItem(item);
    setEditName(item.name);
    setEditNameLocalized(item.nameLocalized || '');
    setEditPrice(String(item.price));
    setEditCategory(item.category || '');
    setEditAvailable(item.isAvailable);
    setEditError('');
  }

  async function handleSaveEdit() {
    setEditError('');
    try {
      const response = await api.patch(`/menu-items/${editingItem.id}`, {
        name: editName,
        nameLocalized: editNameLocalized || null,
        price: Number(editPrice),
        category: editCategory || null,
        isAvailable: editAvailable,
      });
      setMenuItems((prev) => prev.map((m) => (m.id === editingItem.id ? response.data.menuItem : m)));
      setEditingItem(null);
    } catch (err) {
      setEditError(err.response?.data?.error || 'Failed to save changes');
    }
  }

  async function handleDeleteItem() {
    try {
      await api.delete(`/menu-items/${editingItem.id}`);
      setMenuItems((prev) => prev.filter((m) => m.id !== editingItem.id));
      setShowDeleteConfirm(false);
      setEditingItem(null);
    } catch (err) {
      setEditError(err.response?.data?.error || 'Failed to delete item');
      setShowDeleteConfirm(false);
    }
  }

  async function handleFileSelected(e) {
    const file = e.target.files[0];
    if (!file) return;

    setScanError('');
    setScanning(true);
    setPreviewUrl(URL.createObjectURL(file));

    const formData = new FormData();
    formData.append('menuPhoto', file);

    try {
      const response = await api.post('/menu-scan', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setScanResults(response.data.items);
      setEditedResults(
        response.data.items.map((item) => ({ ...item, include: item.confidence !== 'low' }))
      );
    } catch (err) {
      setScanError(err.response?.data?.error || 'Scan failed');
    } finally {
      setScanning(false);
    }
  }

  function updateResultField(index, field, value) {
    setEditedResults((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  }

  async function handleConfirmScan() {
    const itemsToCreate = editedResults
      .filter((item) => item.include && item.name && item.price)
      .map((item) => ({ name: item.name, price: Number(item.price) }));

    try {
      const response = await api.post('/menu-items/bulk', { items: itemsToCreate });
      setMenuItems((prev) => [...prev, ...response.data.created]);
      setScanResults(null);
      setEditedResults(null);
      setPreviewUrl(null);
    } catch (err) {
      setScanError(err.response?.data?.error || 'Failed to save items');
    }
  }

  function handleCancelScan() {
    setScanResults(null);
    setEditedResults(null);
    setPreviewUrl(null);
  }

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Menu</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => fileInputRef.current.click()}>Upload Menu Photo</button>
          <button className="primary" onClick={() => setShowAddForm(true)}>+ Add Item</button>
        </div>
      </div>

      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileSelected}
        style={{ display: 'none' }}
      />

      {showAddForm && (
        <div className="card" style={{ padding: 16, marginTop: 16, maxWidth: 360 }}>
          <div className="field-group">
            <label>Name</label>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <div className="field-group">
            <label>Localized name (optional)</label>
            <input value={newNameLocalized} onChange={(e) => setNewNameLocalized(e.target.value)} />
          </div>
          <div className="field-group">
            <label>Price</label>
            <input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
          </div>
          <div className="field-group">
            <label>Category (type new or pick existing)</label>
            <CategoryPicker
              value={newCategory}
              onChange={setNewCategory}
              categories={[...new Set(menuItems.map((m) => m.category).filter(Boolean))]}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="primary" onClick={handleAddMenuItem}>Save Item</button>
            <button onClick={() => setShowAddForm(false)}>Cancel</button>
          </div>
          {addError && <p style={{ color: 'var(--color-danger)', fontSize: 13 }}>{addError}</p>}
        </div>
      )}

      {loading && <p>Loading...</p>}
      {error && <div className="banner error">{error}</div>}
      {scanning && <div className="banner">Scanning...</div>}
      {scanError && <div className="banner error">{scanError}</div>}

      {editedResults && (
        <div className="card" style={{ padding: 16, marginTop: 16, display: 'flex', gap: 24 }}>
          {previewUrl && (
            <img src={previewUrl} alt="Scanned menu" style={{ maxWidth: 250, maxHeight: 400, objectFit: 'contain', borderRadius: 8 }} />
          )}
          <div style={{ maxWidth: 420, flex: 1 }}>
            <p style={{ color: 'var(--color-text-muted)' }}>{editedResults.length} candidates found — review and confirm</p>
            {editedResults.map((item, index) => {
              const borderColor = item.confidence === 'high' ? 'var(--color-success)'
                : item.confidence === 'medium' ? '#e0b400'
                : 'var(--color-danger)';
              return (
                <div key={index} style={{ border: `1px solid ${borderColor}`, borderRadius: 8, padding: 8, marginBottom: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={item.include}
                    onChange={(e) => updateResultField(index, 'include', e.target.checked)}
                  />
                  <input
                    value={item.name || ''}
                    onChange={(e) => updateResultField(index, 'name', e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <input
                    value={item.price || ''}
                    onChange={(e) => updateResultField(index, 'price', e.target.value)}
                    style={{ width: 70 }}
                  />
                </div>
              );
            })}
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="primary" onClick={handleConfirmScan}>Confirm Selected Items</button>
              <button onClick={handleCancelScan}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="menu-tabs" style={{ marginTop: 20 }}>
        {categories.map((cat) => (
          <button key={cat} className={activeCategory === cat ? 'active' : ''} onClick={() => setActiveCategory(cat)}>
            {cat}
          </button>
        ))}
      </div>

      <div className="menu-item-list">
        {filteredItems.map((item) => (
          <div key={item.id} className="menu-item-row" onClick={() => openEditModal(item)} style={{ cursor: 'pointer' }}>
            <div>
              <strong>{item.name}</strong>
              {item.nameLocalized && <span style={{ color: 'var(--color-text-muted)', marginLeft: 6 }}>({item.nameLocalized})</span>}
              {item.category && <span className="badge" style={{ marginLeft: 8 }}>{item.category}</span>}
              {!item.isAvailable && <span className="badge status-voided" style={{ marginLeft: 8 }}>SOLD OUT</span>}
            </div>
            <strong>${Number(item.price).toFixed(2)}</strong>
          </div>
        ))}
        {filteredItems.length === 0 && (
          <p style={{ color: 'var(--color-text-muted)' }}>No items in this category.</p>
        )}
      </div>

      {editingItem && (
        <div className="modal-overlay">
          <div className="modal-card" style={{ maxWidth: 380 }}>
            <button onClick={() => setEditingItem(null)} style={{ position: 'absolute', top: 16, right: 16, padding: '4px 10px' }}>×</button>
            <h2>Edit Item</h2>

            <div className="field-group">
              <label>Name</label>
              <input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="field-group">
              <label>Localized name (optional)</label>
              <input value={editNameLocalized} onChange={(e) => setEditNameLocalized(e.target.value)} />
            </div>
            <div className="field-group">
              <label>Price</label>
              <input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
            </div>
            <div className="field-group">
              <label>Category (type new or pick existing)</label>
              <CategoryPicker
                value={editCategory}
                onChange={setEditCategory}
                categories={[...new Set(menuItems.map((m) => m.category).filter(Boolean))]}
              />
            </div>
            <div className="field-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={editAvailable}
                  onChange={(e) => setEditAvailable(e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
              <span>{editAvailable ? 'Available' : 'Sold Out'}</span>
            </div>

            {editError && <p style={{ color: 'var(--color-danger)', fontSize: 13 }}>{editError}</p>}

            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="primary" onClick={handleSaveEdit} style={{ flex: 1 }}>Save Changes</button>
              <button onClick={() => setEditingItem(null)} style={{ flex: 1 }}>Cancel</button>
            </div>
            <button className="danger" onClick={() => setShowDeleteConfirm(true)} style={{ width: '100%', marginTop: 8 }}>
              Delete Item
            </button>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="modal-overlay" style={{ zIndex: 70 }}>
          <div className="modal-card" style={{ maxWidth: 340 }}>
            <h2>Delete this item?</h2>
            <p style={{ color: 'var(--color-text-muted)' }}>
              "{editingItem?.name}" will be permanently removed from the menu. This can't be undone.
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="danger" onClick={handleDeleteItem} style={{ flex: 1 }}>Yes, delete</button>
              <button onClick={() => setShowDeleteConfirm(false)} style={{ flex: 1 }}>No, go back</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}