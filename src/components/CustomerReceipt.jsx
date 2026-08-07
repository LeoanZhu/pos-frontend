export default function CustomerReceipt({ order, restaurantName }) {
  const isPaid = order.status === 'paid' || order.status === 'closed' || order.status === 'refunded';

  return (
    <div style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 13 }}>
      <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: 17 }}>{restaurantName}</div>
      <div style={{ textAlign: 'center', color: '#555' }}>Order #{order.orderNumber}</div>

      {order.orderType === 'dineIn' ? (
        <>
            <div style={{ textAlign: 'center', fontWeight: 'bold' }}>DINE-IN</div>
            <div style={{ textAlign: 'center', color: '#555' }}>Table {order.tableNumber}</div>
        </>
        ) : (
        <>
            <div style={{ textAlign: 'center', fontWeight: 'bold' }}>
            {order.orderType === 'delivery' ? 'DELIVERY' : 'PICKUP'}
            </div>
            <div style={{ textAlign: 'center', color: '#555' }}>{order.customerName}</div>
            <div style={{ textAlign: 'center', color: '#555' }}>{order.customerPhone}</div>
        </>
        )}

      <hr />

      {order.items.map((item) => (
        <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '22px 1fr auto', gap: 6, marginTop: 6 }}>
          <span style={{ fontWeight: 'bold' }}>{item.quantity}</span>
          <span style={{ fontWeight: 'bold' }}>{item.nameSnapshot}</span>
          <span>${(Number(item.priceSnapshot) * item.quantity).toFixed(2)}</span>
        </div>
      ))}

      <hr />

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
        <div>Subtotal: ${order.subtotal}</div>
        {Number(order.discountAmount) > 0 && <div>Discount: -${order.discountAmount}</div>}
        <div>Tax: ${order.taxAmount}</div>
        {order.origin === 'online' && Number(order.convenienceFee) > 0 && isPaid && (
          <div>Convenience fee: ${order.convenienceFee}</div>
        )}
        {Number(order.tipAmount) > 0 && <div>Tip: ${order.tipAmount}</div>}
        <div style={{ fontWeight: 'bold', fontSize: 15 }}>Total: ${order.total}</div>
      </div>

      <hr />

      {isPaid ? (
        <div style={{ textAlign: 'center', fontWeight: 'bold' }}>
          PAID — {order.paymentMethod?.toUpperCase()}
        </div>
      ) : (
        <div style={{ textAlign: 'center', fontWeight: 'bold', border: '2px solid black', padding: 4 }}>
          UNPAID — PLEASE PAY AT COUNTER
        </div>
      )}
    </div>
  );
}
