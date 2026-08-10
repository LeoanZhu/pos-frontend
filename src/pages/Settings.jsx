import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export default function Settings() {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [hours, setHours] = useState(
    DAYS.reduce((acc, day) => ({ ...acc, [day]: { open: '11:00', close: '21:00', closed: false } }), {})
  );

  useEffect(() => {
    async function fetchSettings() {
      try {
        const response = await api.get('/restaurant');
        setName(response.data.restaurant.name);
        setAddress(response.data.restaurant.address || '');
        setTaxRate(response.data.restaurant.taxRate);

        if (response.data.restaurant.openingHours) {
          const loaded = {};
          for (const day of DAYS) {
            const dayHours = response.data.restaurant.openingHours[day];
            loaded[day] = dayHours
              ? { ...dayHours, closed: false }
              : { open: '11:00', close: '21:00', closed: true };
          }
          setHours(loaded);
        }
      } catch (err) {
        setError('Failed to load settings');
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  function updateDayHours(day, field, value) {
    setHours((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  }

  async function handleSave() {
    setError('');
    try {
      const openingHoursPayload = {};
      for (const day of DAYS) {
        openingHoursPayload[day] = hours[day].closed
          ? null
          : { open: hours[day].open, close: hours[day].close };
      }

      await api.patch('/restaurant', {
        name,
        address,
        taxRate: Number(taxRate),
        openingHours: openingHoursPayload,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save settings');
    }
  }

  if (loading) return <p style={{ padding: 24 }}>Loading...</p>;

return (
    <div className="page">
      <h1>Restaurant Settings</h1>

      <div className="card" style={{ padding: 20, marginTop: 16, maxWidth: 480 }}>
        <div className="field-group">
          <label>Restaurant name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="field-group">
          <label>Address</label>
          <input value={address} onChange={(e) => setAddress(e.target.value)} style={{ width: '100%' }} />
        </div>

        <div className="field-group">
          <label>Tax rate (e.g. 0.08 for 8%)</label>
          <input type="number" step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
        </div>

        <h3 style={{ marginTop: 20 }}>Opening Hours</h3>
        {DAYS.map((day) => (
          <div key={day} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <label style={{ width: 90, textTransform: 'capitalize' }}>{day}</label>
            <input
              type="checkbox"
              checked={!hours[day].closed}
              onChange={(e) => updateDayHours(day, 'closed', !e.target.checked)}
            />
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Open</span>
            {!hours[day].closed && (
              <>
                <input type="time" value={hours[day].open} onChange={(e) => updateDayHours(day, 'open', e.target.value)} />
                <span>to</span>
                <input type="time" value={hours[day].close} onChange={(e) => updateDayHours(day, 'close', e.target.value)} />
              </>
            )}
          </div>
        ))}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16 }}>
          <button className="primary" onClick={handleSave}>Save Settings</button>
          {saved && <span style={{ color: 'var(--color-success)', fontSize: 13 }}>Saved</span>}
        </div>
        {error && <div className="banner error" style={{ marginTop: 12 }}>{error}</div>}
      </div>
    </div>
  );
}