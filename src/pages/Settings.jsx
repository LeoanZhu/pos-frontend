import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

export default function Settings() {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const response = await api.get('/restaurant');
        setName(response.data.restaurant.name);
        setAddress(response.data.restaurant.address || '');
        setTaxRate(response.data.restaurant.taxRate);
      } catch (err) {
        setError('Failed to load settings');
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  async function handleSave() {
    setError('');
    try {
      await api.patch('/restaurant', {
        name,
        address,
        taxRate: Number(taxRate),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save settings');
    }
  }

  if (loading) return <p style={{ padding: 24 }}>Loading...</p>;

  return (
    <div style={{ padding: 24 }}>
      <h1>Restaurant Settings</h1>
      <Link to="/register">Back to Register</Link>

      <div style={{ marginTop: 24, maxWidth: 300 }}>
        <label>Restaurant name</label><br />
        <input value={name} onChange={(e) => setName(e.target.value)} /><br />

        <label style={{ marginTop: 12, display: 'block' }}>Address</label>
        <input value={address} onChange={(e) => setAddress(e.target.value)} style={{ width: '100%' }} /><br />

        <label style={{ marginTop: 12, display: 'block' }}>Tax rate (e.g. 0.08 for 8%)</label>
        <input
          type="number"
          step="0.01"
          value={taxRate}
          onChange={(e) => setTaxRate(e.target.value)}
        /><br />

        <button onClick={handleSave} style={{ marginTop: 16 }}>Save Settings</button>
        {saved && <span style={{ marginLeft: 8, color: 'green' }}>Saved</span>}
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </div>
    </div>
  );
}