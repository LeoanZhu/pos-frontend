import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api from '../api/client';

export default function Menu() {
  const restaurant = useAuthStore((state) => state.restaurant);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNameLocalized, setNewNameLocalized] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [addError, setAddError] = useState('');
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
    <div style={{ padding: 24 }}>
      <h1>Menu</h1>
      <p>Signed in as: {restaurant?.name}</p>
      <Link to="/register">Back to Register</Link>

      {!showAddForm ? (
        <button onClick={() => setShowAddForm(true)} style={{ marginTop: 16 }}>+ Add Item</button>
      ) : (
        <div style={{ marginTop: 16, maxWidth: 300 }}>
          <label>Name</label><br />
          <input value={newName} onChange={(e) => setNewName(e.target.value)} /><br />
          <label>Chinese name (optional)</label><br />
          <input value={newNameLocalized} onChange={(e) => setNewNameLocalized(e.target.value)} /><br />
          <label>Price</label><br />
          <input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} /><br />
          <label>Category (optional)</label><br />
          <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} /><br />
          <button onClick={handleAddMenuItem} style={{ marginTop: 8 }}>Save Item</button>
          {addError && <p style={{ color: 'red' }}>{addError}</p>}
        </div>
      )}

      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileSelected}
        style={{ display: 'none' }}
      />
      <button onClick={() => fileInputRef.current.click()} style={{ marginTop: 16, marginLeft: 8 }}>
        Upload Menu Photo
      </button>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {scanning && <p>Scanning...</p>}
      {scanError && <p style={{ color: 'red' }}>{scanError}</p>}

      {editedResults && (
        <div style={{ marginTop: 16, display: 'flex', gap: 24 }}>
          {previewUrl && (
            <img src={previewUrl} alt="Scanned menu" style={{ maxWidth: 250, maxHeight: 400, objectFit: 'contain' }} />
          )}

          <div style={{ maxWidth: 400 }}>
            <p>{editedResults.length} candidates found — review and confirm</p>
            {editedResults.map((item, index) => {
              const bgColor = item.confidence === 'high' ? '#e6ffe6'
                : item.confidence === 'medium' ? '#fff8e0'
                : '#ffe6e6';
              return (
                <div key={index} style={{ background: bgColor, padding: 8, marginBottom: 4, display: 'flex', gap: 6, alignItems: 'center' }}>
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
                    style={{ width: 60 }}
                  />
                </div>
              );
            })}
            <button onClick={handleConfirmScan} style={{ marginTop: 8 }}>Confirm Selected Items</button>
            <button onClick={handleCancelScan} style={{ marginLeft: 8 }}>Cancel</button>
          </div>
        </div>
      )}

      <ul style={{ marginTop: 24 }}>
        {menuItems.map((item) => (
          <li key={item.id}>
            {item.name} {item.nameLocalized && `(${item.nameLocalized})`} — ${item.price}
            {item.category && ` — ${item.category}`}
            {!item.isAvailable && ' — SOLD OUT'}
          </li>
        ))}
      </ul>
    </div>
  );
}