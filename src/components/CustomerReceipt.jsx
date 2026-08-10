export default function CustomerReceipt({ order, restaurantName }) {
  return (
    <div style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 13 }}>
      <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: 17 }}>{restaurantName}</div>
      <div style={{ textAlign: 'center', color: '#555' }}>Order #{order.orderNumber}</div>
      {order.customerName && <div style={{ textAlign: 'center', color: '#555' }}>{order.customerName}</div>}
      {order.customerPhone && <div style={{ textAlign: 'center', color: '#555' }}>{order.customerPhone}</div>}

      <hr />

      {order.items.map((item) => (
        <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '22px 1fr auto', gap: 6, marginTop: 6 }}>
          <span style={{ fontWeight: 'bold' }}>{item.quantity}</span>
          <span style={{ fontWeight: 'bold' }}>{item.nameSnapshot}</span>
          <span>${(Number(item.priceSnapshot) * item.quantity).toFixed(2)}</span>
        </div>
      ))}

      <hr />

      <div style={{ display: 'flex', justifyContent: 'flex-end', fontWeight: 'bold', fontSize: 15 }}>
        Total: ${Number(order.total).toFixed(2)}
      </div>
    </div>
  );
}