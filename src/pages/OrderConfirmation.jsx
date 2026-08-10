import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import publicApi from '../api/publicClient';

export default function OrderConfirmation() {
  const { slug, orderId } = useParams();
  const [status, setStatus] = useState('checking');
  const [orderNumber, setOrderNumber] = useState(null);

  useEffect(() => {
    let attempts = 0;

    const interval = setInterval(async () => {
      attempts++;
      try {
        const response = await publicApi.get(
          `/order/${slug}/orders/${orderId}/status`
        );
        setOrderNumber(response.data.orderNumber);

        if (response.data.status === 'paid') {
          setStatus('paid');
          clearInterval(interval);
        } else if (attempts >= 10) {
          setStatus('timeout');
          clearInterval(interval);
        }
      } catch (err) {
        setStatus('error');
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [slug, orderId]);

  return (
    <div style={{ padding: 24, textAlign: 'center' }}>
      {status === 'checking' && <p>Confirming your payment...</p>}
      {status === 'paid' && (
        <div>
          <h1>Order confirmed!</h1>
          <p>Order #{orderNumber} — we'll have it ready for pickup soon.</p>
        </div>
      )}
      {status === 'timeout' && (
        <p>Still confirming — if this takes too long, please contact the restaurant with your order details.</p>
      )}
      {status === 'error' && <p>Something went wrong checking your order status.</p>}
    </div>
  );
}