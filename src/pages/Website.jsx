import { useState, useEffect } from 'react';
import api from '../api/client';

export default function Website() {
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchRestaurant() {
      try {
        const response = await api.get('/restaurant');
        setRestaurant(response.data.restaurant);
      } catch (err) {
        setError('Failed to load restaurant info');
      } finally {
        setLoading(false);
      }
    }
    fetchRestaurant();
  }, []);

  if (loading) return <p style={{ padding: 24 }}>Loading...</p>;
  if (error || !restaurant?.slug) {
    return (
      <div className="page">
        <h1>Website</h1>
        <div className="banner error">{error || 'No online ordering slug set up for this restaurant yet.'}</div>
      </div>
    );
  }

  const orderUrl = `${window.location.origin}/order/${restaurant.slug}`;

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Website</h1>
        <a href={orderUrl} target="_blank" rel="noopener noreferrer">
          <button className="primary">Open in New Tab ↗</button>
        </a>
      </div>

      <p style={{ color: 'var(--color-text-muted)' }}>
        This is what customers see when they order online at <strong>{orderUrl}</strong>
      </p>

      <div className="website-preview-frame">
        <iframe
          src={orderUrl}
          title="Online ordering preview"
          className="website-preview-iframe"
        />
      </div>
    </div>
  );
}