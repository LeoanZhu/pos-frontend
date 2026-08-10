import { useState, useEffect } from 'react';
import api from '../api/client';

function money(n) {
  return '$' + Number(n).toFixed(2);
}

export default function Reports() {
  const today = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [ordersDate, setOrdersDate] = useState(today);
  const [dayOrders, setDayOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  async function fetchReport() {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/reports', {
        params: { startDate, endDate },
      });
      setData(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }

  async function fetchDayOrders() {
    setOrdersLoading(true);
    setExpandedOrderId(null);
    try {
        const response = await api.get('/reports/orders', {
        params: { date: ordersDate, status: 'paid' },
        });
      setDayOrders(response.data.orders);
    } catch (err) {
      setDayOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }

  async function handleCloseDay() {
    try {
      const response = await api.post('/reports/close-day');
      setError('');
      const { closing, voidedArchived, openOrdersDeleted } = response.data;
      const closingSummary = closing
        ? `${closing.orderCount} orders, cash $${closing.cashTotal}, card $${closing.cardTotal}, online $${closing.onlineTotal}`
        : 'No paid orders to close';
      alert(`Day closed: ${closingSummary}. Archived ${voidedArchived} voided order(s), deleted ${openOrdersDeleted} abandoned open order(s).`);
      fetchDayOrders();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to close day');
    }
  }

  async function handleDownloadCsv() {
    try {
      const response = await api.get('/reports/export', {
        params: { startDate, endDate },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `sales-${startDate}-to-${endDate}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setError('Failed to download CSV');
    }
  }

  useEffect(() => {
    fetchReport();
  }, []);

useEffect(() => {
  fetchDayOrders();
}, [ordersDate]);

  return (
    <div className="page">
      <h1>Reports</h1>

      <div className="card" style={{ padding: 12, display: 'flex', gap: 8, alignItems: 'center', marginTop: 16, flexWrap: 'wrap' }}>
        <label>From</label>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <label>To</label>
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <button className="primary" onClick={fetchReport}>Apply</button>
        <button onClick={handleDownloadCsv}>Download CSV</button>
        <button className="danger" onClick={handleCloseDay} style={{ marginLeft: 'auto' }}>Close Day</button>
      </div>

      {loading && <p style={{ marginTop: 16 }}>Loading...</p>}
      {error && <div className="banner error" style={{ marginTop: 16 }}>{error}</div>}

      {data && (
        <div style={{ marginTop: 24 }}>
          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-label">Total Sales</span>
              <span className="stat-value">{money(data.totalSales)}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Orders</span>
              <span className="stat-value">{data.orderCount}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Avg Order Value</span>
              <span className="stat-value">{money(data.avgOrderValue)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 16, marginTop: 24, flexWrap: 'wrap' }}>
            <div className="card" style={{ padding: 16, flex: 1, minWidth: 240 }}>
              <h3 style={{ marginTop: 0 }}>Revenue by Day</h3>
              {data.revenueByDay.length === 0 && <p style={{ color: 'var(--color-text-muted)' }}>No sales in this range.</p>}
              {data.revenueByDay.map((d) => (
                <div key={d.date} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--color-border)' }}>
                  <span>{d.date}</span><span>{money(d.revenue)}</span>
                </div>
              ))}
            </div>

            <div className="card" style={{ padding: 16, flex: 1, minWidth: 240 }}>
              <h3 style={{ marginTop: 0 }}>Top 5 Items</h3>
              {data.topItems.map((item, i) => (
                <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--color-border)' }}>
                  <span>{i + 1}. {item.name} ({item.quantity} sold)</span><span>{money(item.revenue)}</span>
                </div>
              ))}
            </div>

            <div className="card" style={{ padding: 16, flex: 1, minWidth: 240 }}>
              <h3 style={{ marginTop: 0 }}>By Payment Method</h3>
              {Object.entries(data.revenueByPaymentMethod).map(([method, amount]) => (
                <div key={method} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--color-border)', textTransform: 'capitalize' }}>
                  <span>{method}</span><span>{money(amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ORDER DETAILS BY DAY */}
      <div style={{ marginTop: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h2>Order Details</h2>
          <div className="field-group" style={{ margin: 0 }}>
            <input type="date" value={ordersDate} onChange={(e) => setOrdersDate(e.target.value)} />
          </div>
        </div>


        {ordersLoading && <p>Loading orders...</p>}

        {!ordersLoading && dayOrders.length === 0 && (
        <p style={{ color: 'var(--color-text-muted)' }}>No paid orders on this date.</p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {dayOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            return (
              <div key={order.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, cursor: 'pointer' }}
                  onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                >
                <div>
                <strong>Order #{order.orderNumber}</strong>
                {order.customerName && <span style={{ color: 'var(--color-text-muted)', marginLeft: 8 }}>{order.customerName}</span>}
                {order.customerPhone && <span style={{ color: 'var(--color-text-muted)', marginLeft: 8, fontSize: 13 }}>· {order.customerPhone}</span>}
                </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
                      {new Date(order.paidAt || order.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <strong>{money(order.total)}</strong>
                    <span>{isExpanded ? '▲' : '▼'}</span>
                  </div>
                </div>

                {isExpanded && (
                  <div style={{ padding: 14, borderTop: '1px solid var(--color-border)', background: 'var(--color-bg)' }}>
                    {order.items.map((item) => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '4px 0' }}>
                        <span>{item.quantity}× {item.nameSnapshot}</span>
                        <span>{money(item.priceSnapshot)}</span>
                      </div>
                    ))}
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--color-border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                        <span>Subtotal</span><span>{money(order.subtotal)}</span>
                      </div>
                      {Number(order.discountAmount) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'var(--color-danger)' }}>
                          <span>Discount</span><span>-{money(order.discountAmount)}</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                        <span>Tax</span><span>{money(order.taxAmount)}</span>
                      </div>
                      {Number(order.tipAmount) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                          <span>Tip</span><span>{money(order.tipAmount)}</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginTop: 4 }}>
                        <span>Total</span><span>{money(order.total)}</span>
                      </div>
                      {order.paymentMethod && (
                        <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 8, textTransform: 'capitalize' }}>
                          Paid via {order.paymentMethod}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}