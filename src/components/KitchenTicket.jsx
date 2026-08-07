export default function KitchenTicket({ order, restaurantName }) {
  return (
    <div style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 13 }}>
      <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: 17 }}>{restaurantName}</div>
      <div style={{ textAlign: 'center', fontWeight: 'bold' }}>KITCHEN TICKET</div>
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
        <div key={item.id} style={{ marginTop: 6 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '22px 1fr', gap: 6 }}>
            <span style={{ fontWeight: 'bold' }}>{item.quantity}</span>
            <span style={{ fontWeight: 'bold' }}>{item.nameSnapshot}</span>
          </div>
          {item.nameLocalizedSnapshot && (
            <div style={{ marginLeft: 28, fontSize: 12 }}>{item.nameLocalizedSnapshot}</div>
          )}
          {item.notes && (
            <div style={{ marginLeft: 28, fontSize: 12, fontStyle: 'italic', color: '#444' }}>{item.notes}</div>
          )}
        </div>
      ))}

      {order.specialRequest && (
        <>
          <hr />
          <div style={{ fontWeight: 'bold' }}>Special request:</div>
          <div style={{ color: '#444' }}>{order.specialRequest}</div>
        </>
      )}
    </div>
  );
}